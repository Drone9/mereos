import { attachVideoSkeleton } from '../utils/skeleton';
import {
	addSectionSessionRecord,
	checkForceClosureViolation,
	cleanupZendeskWidget,
	convertDataIntoParse,
	detectBackButton,
	detectBackButtonCallback,
	detectPageRefresh,
	detectPageRefreshCallback,
	enableCopyPasteCut,
	enableTextHighlighting,
	findConfigs,
	forceClosure,
	getDateTime,
	getSecureFeatures,
	getTimeInSeconds,
	getTrackDeviceId,
	initializeI18next,
	isDevicePresent,
	loadZendeskWidget,
	lockBrowserFromContent,
	logger,
	probeExactDevice,
	registerAIEvent,
	registerEvent,
	releaseAllMediaStreams,
	registerAcquiredMediaStream,
	registerManagedLocalTrack,
	registerTwilioRoom,
	restoreRightClick,
	sentryExceptioMessage,
	showToast,
	stopMediaStreamTracks,
	stopRoomMediaAndDisconnect,
	stopUnusedMediaStreamTracks,
	unlockBrowserFromContent,
	updatePersistData,
	updateThemeColor
} from '../utils/functions';
import * as TwilioVideo from 'twilio-video';
import i18next from 'i18next';
import { v4 } from 'uuid';
import { loadAiModel } from '../utils/aiModel';
import { getPreferredCameraId, getPreferredMicrophoneId } from '../utils/camera';
import { getCreateRoom } from '../services/twilio.services';
import { aiEventsFeatures, ASSET_URL, LockDownOptions, recordingEvents } from '../utils/constant';
import { changeCandidateAssessmentStatus } from '../services/candidate-assessment.services';
import { createScreenFrameSource, sampleCanvasPixels, sampleSourcePixels, SCREEN_CAPTURE_NOT_READY, startFrameTicker } from '../utils/screenCapture';
import { initializeLiveChat, initShadowDOM, openModal } from '../ExamsPrechecks';
import { cleanupForceFullscreen, initializeForceFullscreen } from '../utils/fullscreen';
import { permissionModalStyle } from '../utils/styles';

let aiEvents = [];
const trackStoppedListeners = new WeakMap();
const deviceChangeHandlers = new WeakMap();
let isMediaError = false;
let isSignalingError = false;
let isPauseResumeBusy = false;
let isReconnectingDevice = false;
// Kept out of window.mereos so the pause slate can't be switched on from the console.
let isRecordingPaused = false;
const CANVAS_CAPTURE_FPS = 15;
const AI_MAX_DETECTIONS = 10;
const AI_MIN_SCORE = 0.5;
const AI_VIDEO_LOAD_TIMEOUT_MS = 10000;

const resolvePermissionType = (trackType, kind) => {
	if (trackType === 'microphone' || kind === 'audio') return 'microphone';
	return 'camera';
};

// Split out so the screen canvas can draw the pause slate without a video element.
const drawPausedSlate = (ctx, width, height, label) => {
	const iconSize = Math.round(height * 0.14);
	const textSize = Math.round(height * 0.07);

	ctx.fillStyle = '#1a1a1a';
	ctx.fillRect(0, 0, width, height);
	ctx.fillStyle = '#ffffff';
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.font = `bold ${iconSize}px sans-serif`;
	ctx.fillText('❚❚', width / 2, height / 2 - iconSize * 0.7);
	ctx.font = `${textSize}px sans-serif`;
	ctx.fillText(label, width / 2, height / 2 + textSize);
};

const drawPausedFrame = (ctx, videoEl, width, height, isPaused, label) => {
	if (isPaused) {
		drawPausedSlate(ctx, width, height, label);
	} else {
		ctx.drawImage(videoEl, 0, 0, width, height);
	}
};

// A missing (or empty / "null") saved device falls back to `true`: the browser's default device.
const buildDeviceConstraint = (deviceId) => (deviceId ? { deviceId: { exact: deviceId } } : true);

const buildIndependentMediaConstraints = (kind) => {
	if (kind === 'video') {
		return {
			video: buildDeviceConstraint(getPreferredCameraId()),
			audio: false,
		};
	}

	return {
		audio: buildDeviceConstraint(getPreferredMicrophoneId()),
		video: false,
	};
};

const acquireIndependentMediaStream = async (kind) => {
	const constraints = buildIndependentMediaConstraints(kind);

	try {
		const stream = await navigator.mediaDevices.getUserMedia(constraints);
		registerAcquiredMediaStream(stream);
		return stream;
	} catch (error) {
		if (error.name === 'OverconstrainedError') {
			const fallback = kind === 'video'
				? { video: true, audio: false }
				: { audio: true, video: false };
			const stream = await navigator.mediaDevices.getUserMedia(fallback);
			registerAcquiredMediaStream(stream);
			return stream;
		}
		throw error;
	}
};

const invokeStartSessionCallback = (payload) => {
	if (payload?.type === 'success' && payload?.message === 'recording_started_successfully') {
		window.mereos.sessionActive = true;
	}
	if (typeof window.mereos?.startRecordingCallBack === 'function') {
		window.mereos.startRecordingCallBack(payload);
	}
};

const abortFailedSessionStart = async (error) => {
	logger.error('Aborting session start after candidate_session API failure:', error);

	await teardownFailedSessionStart();

	showToast('error', 'something_went_wrong_please_contact_support');
	invokeStartSessionCallback({
		type: 'error',
		message: 'error_saving_session_info',
		code: 40018,
		details: error,
	});
};

// Undoes a half-finished start: disconnects the room (so nothing keeps recording),
// releases devices and lockdown, and marks the session as not running.
const teardownFailedSessionStart = async ({ keepScreenShare = false } = {}) => {
	window.mereos.isStoppingSession = true;
	window.mereos.isReleasingMedia = true;

	cleanupSessionMediaMonitoring();
	cleanupLocalVideo();

	const room = window.mereos?.roomInstance;
	if (room) {
		try {
			await stopRoomMediaAndDisconnect(room);
		} catch (disconnectError) {
			logger.error('Failed to disconnect room after session start failure:', disconnectError);
		}
		window.mereos.roomInstance = null;
	}

	const secureFeatures = getSecureFeatures();
	if (secureFeatures?.entities?.filter((entity) => LockDownOptions.includes(entity.key))?.length) {
		unlockBrowserFromContent();
	}
	cleanupForceFullscreen();

	await releaseAllMediaStreams({ force: true, keepScreenShare });

	window.mereos.recordingStart = false;
	window.mereos.sessionActive = false;
	window.mereos.pendingSessionStart = false;

	updatePersistData('session', { sessionStatus: 'Terminated' });

	window.mereos.isReleasingMedia = false;
	window.mereos.isStoppingSession = false;
};

const finalizeSuccessfulSessionStart = async (session) => {
	registerEvent({
		eventType: 'success',
		notify: false,
		eventName: 'recording_started_successfully',
	});

	const dateTime = new Date();
	if (!session?.browserEvents?.filter((item) => item.name === 'session_started')?.length) {
		registerEvent({ eventType: 'success', notify: false, eventName: 'session_started', startAt: dateTime });
	}

	window.mereos.recordingStart = true;
	invokeStartSessionCallback({
		type: 'success',
		message: 'recording_started_successfully',
		code: 50000,
	});
};

const resolveStartPermissionType = async (error = null, hint = null) => {
	const secureFeatures = getSecureFeatures();
	const hasVideo = findConfigs(['record_video'], secureFeatures?.entities).length > 0;
	const hasAudio = findConfigs(['record_audio'], secureFeatures?.entities).length > 0;
	const errorText = `${error?.message || ''} ${error?.name || ''} ${error?.constraint || ''}`.toLowerCase();

	if (/audio|microphone/.test(errorText)) return 'microphone';
	if (/video|camera/.test(errorText)) return 'camera';

	const isMediaPermissionDenied = async (kind) => {
		const permissionName = kind === 'audio' ? 'microphone' : 'camera';

		try {
			const status = await navigator.permissions.query({ name: permissionName });
			if (status.state === 'denied') return true;
			if (status.state === 'granted') return false;
		} catch { /* Permissions API may be unavailable */ }

		try {
			const constraints = buildIndependentMediaConstraints(kind === 'audio' ? 'audio' : 'video');
			const stream = await navigator.mediaDevices.getUserMedia(constraints);
			stream.getTracks().forEach((track) => track.stop());
			return false;
		} catch (probeError) {
			return probeError?.name === 'NotAllowedError' || probeError?.name === 'PermissionDeniedError';
		}
	};

	if (hasAudio && await isMediaPermissionDenied('audio')) return 'microphone';
	if (hasVideo && await isMediaPermissionDenied('video')) return 'camera';

	if (hint === 'microphone' || hint === 'camera') return hint;
	if (hasAudio && !hasVideo) return 'microphone';
	if (hasVideo && !hasAudio) return 'camera';
	return 'camera';
};

const unpublishDisturbedTracks = async (permissionType) => {
	const room = window.mereos?.roomInstance;
	if (!room) return;
	await cleanupCameraTracks(room, permissionType === 'microphone' ? 'audio' : 'video');
};

const showMediaPermissionError = async (permissionType, duringSession = false) => {
	if (!i18next.isInitialized) {
		initializeI18next();
	}
	if (!document.getElementById('mereos-library') && !window.mereos?.shadowRoot) {
		initShadowDOM();
		updateThemeColor();
	}

	if (duringSession) {
		await unpublishDisturbedTracks(permissionType);
		if (permissionType === 'camera') {
			cleanupLocalVideo();
		}
		updatePersistData('session', { sessionStatus: 'Attending' });
		window.mereos.recordingStart = true;
	} else {
		detachAllTrackStoppedListeners();
		await unpublishDisturbedTracks(permissionType);

		const room = window.mereos?.roomInstance;
		const hasPublishedVideo = Array.from(room?.localParticipant?.videoTracks?.values() || [])
			.some(({ track }) => track && !track.name?.includes('screen-share'));
		const micOnlyFailureWithVideo = permissionType === 'microphone' && hasPublishedVideo;

		if (permissionType === 'camera') {
			cleanupLocalVideo();
		}
		hidePermissionModal();

		if (!micOnlyFailureWithVideo) {
			if (room) {
				await stopRoomMediaAndDisconnect(room);
				window.mereos.roomInstance = null;
			}
			// Keep the shared screen: Reconnect restarts the session with it once permission is granted.
			await releaseAllMediaStreams({ keepScreenShare: true });
			window.mereos.pendingSessionStart = false;
		} else {
			window.mereos.pendingSessionStart = true;
		}

		window.mereos.recordingStart = false;
		window.mereos.sessionActive = false;
	}

	showToast('error', permissionType === 'camera' ? 'enable_camera_permissions' : 'enable_microphone_permissions');
	showPermissionModal(permissionType);
	invokeStartSessionCallback({
		type: 'error',
		message: permissionType === 'camera' ? 'camera_permission_denied' : 'microphone_permission_denied',
		code: 40019,
	});
};

export const initMobileConnection = () => {
	const session = convertDataIntoParse('session');

	if (window.mereos.mobileRoomInstance) {
		window.mereos.mobileRoomInstance.disconnect();
		window.mereos.mobileRoomInstance = null;
	}

	getCreateRoom({
		room_name: session?.mobileRoomSessionId,
		auto_record: false
	}).then(async (twilioTokens) => {
		const twilioRoom = await TwilioVideo.connect(twilioTokens?.data?.token, {
			audio: false,
			video: false
		});
		window.mereos.mobileRoomInstance = twilioRoom;
		if (twilioRoom) {
			VideoChat(twilioRoom);
		}
	}).catch((error) => {
		logger.error('Mobile reconnection failed:', error);
		registerEvent({ eventType: 'success', notify: false, eventName: 'mobile_connection_failed', eventValue: error });
		sentryExceptioMessage(error, { type: 'error', message: 'Mobile connection failed' });
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'mobile_connection_failed',
				code: 40016
			});
		}
	});
};

export const connectSocketConnection = () => {
	if (!window.mereos?.socket) {
		updatePersistData('preChecksSteps', {
			mobileConnection: false,
			screenSharing: false
		});
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'mobile_connection_disconnected',
				code: 40008
			});
		}
		logger.error('Socket not initialized');
		return;
	}

	window.mereos.socket.onmessage = (event) => {
		const eventData = JSON.parse(event?.data);
		switch (eventData?.message?.event || eventData?.event) {
			case 'MobileRecordingStarted': {
				initMobileConnection();

				break;
			}

			case 'violation':
				if (eventData?.message?.message === 'Violation') {
					updatePersistData('preChecksSteps', {
						mobileConnection: false,
						screenSharing: false
					});
					showToast('error', 'mobile_phone_disconnected');
					const moileElement = (window.mereos?.shadowRoot || document).getElementById('remote-video');
					if (moileElement) {
						moileElement.remove();
					}
					if (window.mereos.mobileRoomInstance) {
						window.mereos.mobileRoomInstance.removeAllListeners();
						window.mereos.mobileRoomInstance.disconnect();
						window.mereos.mobileRoomInstance = null;
					}
					window.mereos.mobileProctoring = true;
					if (window.mereos.startRecordingCallBack) {
						window.mereos.startRecordingCallBack({
							type: 'error',
							message: 'mobile_phone_disconnected',
							code: 40010
						});
					}
					openModal();
				}
				registerEvent({ eventType: 'error', notify: false, eventName: 'mobile_phone_disconnected', eventValue: getDateTime() });
				break;

			default:
				logger.success('Unknown event:', eventData?.message);
				break;
		}
	};

	window.mereos.socket.onerror = (error) => {
		logger.error('WebSocket error:', error);
	};
};

const cleanupCameraTracks = async (room, trackKind) => {
	const existingTracks = Array.from(
		trackKind === 'video'
			? room.localParticipant.videoTracks.values()
			: room.localParticipant.audioTracks.values()
	);

	for (const trackPublication of existingTracks) {
		if (trackPublication.track && trackPublication.track.kind === trackKind) {
			if (trackKind === 'video' && (
				trackPublication.track.name?.includes('screen') ||
				trackPublication === window.mereos?.screenTrackPublished
			)) {
				continue;
			}

			if (typeof trackStoppedListeners !== 'undefined' && trackStoppedListeners.has(trackPublication.track)) {
				removeStoppedListener(trackPublication.track);
			}

			try {
				await room.localParticipant.unpublishTrack(trackPublication.track);
				trackPublication.track.stop();
				const mediaStreamTrack = trackPublication.track.mediaStreamTrack;
				if (trackKind === 'audio' && mediaStreamTrack === window.mereos?.sessionAudioMediaTrack) {
					window.mereos.sessionAudioMediaTrack = null;
					window.mereos.sessionTwilioAudioTrack = null;
					window.mereos.sessionAudioStream = null;
				}
				if (trackKind === 'video' && mediaStreamTrack === window.mereos?.sessionVideoMediaTrack) {
					window.mereos.sessionVideoMediaTrack = null;
					window.mereos.sessionTwilioVideoTrack = null;
					window.mereos.sessionVideoStream = null;
				}
			} catch (error) {
				console.error('Error cleaning up camera track:', error);
			}
		}
	}
};

const setCameraBadgeVisibility = (visible) => {
	const badge = window.mereos?.shadowRoot?.getElementById('webcam-container');
	if (badge) {
		badge.style.display = visible ? '' : 'none';
	}
};

export const showPermissionModal = (permissionType = 'camera') => {
	let container, existingModal;

	if (window.mereos?.shadowRoot) {
		container = window.mereos.shadowRoot;
		existingModal = container.getElementById('permissionModal');
	} else {
		container = document.body;
		existingModal = document.getElementById('permissionModal');
	}

	if (existingModal) {
		existingModal.remove();
	}

	const modalDiv = document.createElement('div');
	modalDiv.id = 'permissionModal';
	modalDiv.className = 'permission-modal-overlay';
	modalDiv.setAttribute('data-permission-type', permissionType);

	const modalTitle = permissionType === 'camera'
		? i18next.t('camera_access_lost')
		: i18next.t('microphone_access_lost');

	const modalDescription = permissionType === 'camera'
		? i18next.t('your_camera_access_has_been_disabled_during_the_session')
		: i18next.t('your_microphone_access_has_been_disabled_during_the_session');

	const step1Text = permissionType === 'camera'
		? i18next.t('click_the_camera_icon')
		: i18next.t('click_the_microphone_icon');

	const step2Text = permissionType === 'camera'
		? i18next.t('select_allow_for_camera_access')
		: i18next.t('select_allow_for_microphone_access');

	const buttonText = permissionType === 'camera'
		? i18next.t('reconnect_camera')
		: i18next.t('reconnect_microphone');

	const alternativeMethodTitle = permissionType === 'camera'
		? i18next.t('alternative_method')
		: i18next.t('alternative_method_microphone');

	// Browser instructions based on permission type
	const chromeInstructions = permissionType === 'camera'
		? i18next.t('settings_camera_steps')
		: i18next.t('settings_microphone_steps');

	const firefoxInstructions = permissionType === 'camera'
		? i18next.t('firefox_camera_steps')
		: i18next.t('firefox_microphone_steps');

	const safariInstructions = permissionType === 'camera'
		? i18next.t('safari_camera_step')
		: i18next.t('safari_microphone_step');

	modalDiv.innerHTML = `
        <div class="permission-modal">
            <div class="permission-modal-header">
                <h3>${modalTitle}</h3>
            </div>
            <div class="permission-modal-body">
                <div class="permission-instructions">
                    <p>${modalDescription}</p>
                    <ol>
                        <li>${step1Text}</li>
                        <li>${step2Text}</li>
                        <li>${permissionType === 'camera' ? i18next.t('click_reconnect_camera') : i18next.t('click_reconnect_microphone')}</li>
                    </ol>
                    
                    <div class="browser-instructions">
                        <h4>${alternativeMethodTitle}</h4>
                        <ul>
                            <li><strong>${i18next.t('chrome_edge')}</strong> ${chromeInstructions}</li>
                            <li><strong>${i18next.t('firefox')}</strong> ${firefoxInstructions}</li>
                            <li><strong>${i18next.t('safari')}</strong> ${safariInstructions}</li>
                        </ul>
                    </div>
                    
                    <div class="permission-modal-buttons">
                        <button class="orange-filled-btn" type="button" id="reconnectBtn">
                            ${buttonText}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;

	try {
		container.appendChild(modalDiv);
	} catch (error) {
		document.body.appendChild(modalDiv);
	}

	document.body.style.overflow = 'hidden';
	window.mereos.activePermissionModalType = permissionType;
	setCameraBadgeVisibility(false);

	addModalEventListeners();
};

const hidePermissionModal = () => {
	let modal;

	if (window.mereos?.shadowRoot) {
		modal = window.mereos.shadowRoot.getElementById('permissionModal');
	} else {
		modal = document.getElementById('permissionModal');
	}

	if (modal) {
		modal.remove();
	}
	document.body.style.overflow = 'auto';
	window.mereos.activePermissionModalType = null;
};

const addModalEventListeners = () => {
	let modal;

	if (window.mereos?.shadowRoot) {
		modal = window.mereos.shadowRoot.getElementById('permissionModal');
	} else {
		modal = document.getElementById('permissionModal');
	}

	if (!modal) return;

	const reconnectBtn = modal.querySelector('#reconnectBtn');

	if (reconnectBtn) {
		reconnectBtn.addEventListener('click', () => {
			reconnectBtn.disabled = true;
			reconnectBtn.textContent = i18next.t('reconnecting_signaling_connection');
			reconnectCamera();
		});
	}

};

const refreshSessionAudioPins = () => {
	const room = window.mereos?.roomInstance;
	if (!room?.localParticipant) return;

	for (const { track } of room.localParticipant.audioTracks.values()) {
		if (!track || track.name?.includes('screen-share')) continue;

		window.mereos.sessionTwilioAudioTrack = track;
		if (track.mediaStreamTrack) {
			window.mereos.sessionAudioMediaTrack = track.mediaStreamTrack;
			window.mereos.sessionAudioStream = new MediaStream([track.mediaStreamTrack]);
			registerAcquiredMediaStream(window.mereos.sessionAudioStream);
		}
		return;
	}
};

// ============= DEVICE HANDLING FUNCTIONS =============

const handleDeviceLost = async (kind, isUserDisabled = false, track, trackType) => {
	if (track?.name?.includes('screen-share')) return;
	if (window.mereos?.isReleasingMedia) return;

	const permissionType = resolvePermissionType(trackType, kind);
	if (!window.mereos.lostPermissionTypes) {
		window.mereos.lostPermissionTypes = new Set();
	}
	if (window.mereos.lostPermissionTypes.has(permissionType)) {
		return;
	}
	window.mereos.lostPermissionTypes.add(permissionType);

	const isVideo = permissionType === 'camera';
	const container = window.mereos?.shadowRoot || document;
	const session = convertDataIntoParse('session');

	try {
		await unpublishDisturbedTracks(permissionType);

		if (isVideo) {
			if (window.mereos.aiProcessingInterval) {
				clearInterval(window.mereos.aiProcessingInterval);
				window.mereos.aiProcessingInterval = null;
			}
			if (window.mereos.aiProcessingVideo) {
				window.mereos.aiProcessingVideo.pause?.();
				stopMediaStreamTracks(window.mereos.aiProcessingVideo.srcObject?.getTracks?.() || []);
				window.mereos.aiProcessingVideo.srcObject = null;
				window.mereos.aiProcessingVideo = null;
			}
			window.mereos.sessionVideoMediaTrack = null;
			window.mereos.sessionTwilioVideoTrack = null;
			window.mereos.sessionVideoStream = null;

			if (window.mereos.pauseCanvasState) {
				window.mereos.pauseCanvasState.cleanup?.();
				window.mereos.pauseCanvasState = null;
			}

			const userRemoteVideo = container.querySelector('#webcam-container');
			if (userRemoteVideo) {
				userRemoteVideo.style.display = 'none';
				userRemoteVideo.cleanupDrag?.();
				userRemoteVideo.remove();
			}

			refreshSessionAudioPins();
		}

		if (session?.sessionStatus === 'Attending') {
			showToast('error', isVideo ? 'enable_camera_permissions' : 'enable_microphone_permissions');
			showPermissionModal(permissionType);
		}

		if (window.mereos?.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: isVideo ? 'camera_is_stopped' : 'microphone_is_stopped',
				code: 40019,
			});
		}

		if (typeof registerEvent === 'function' && session.sessionStatus === 'Attending') {
			const eventName = isUserDisabled
				? (isVideo ? 'camera_permission_denied_hardware' : 'microphone_permission_denied_hardware')
				: (isVideo ? 'camera_permission_disabled' : 'microphone_permission_denied');

			registerEvent({
				eventType: 'error',
				notify: false,
				eventName: eventName,
				eventValue: new Date(),
			});
		}

		if (!isVideo) {
			await restoreIndependentVideoTrackIfNeeded();
		}
	} catch (error) {
		window.mereos.lostPermissionTypes.delete(permissionType);
		logger.error(`Failed to handle ${permissionType} device loss:`, error);
	}
};

const handlePermissionDeniedDuringSession = async (permissionType) => {
	if (window.mereos?.isReleasingMedia) return;

	const session = convertDataIntoParse('session');
	if (session?.sessionStatus !== 'Attending') return;

	const trackKind = permissionType === 'camera' ? 'video' : 'audio';
	const room = window.mereos?.roomInstance;
	let localTrack;

	room?.localParticipant?.[trackKind === 'video' ? 'videoTracks' : 'audioTracks']?.forEach?.(({ track }) => {
		if (track && !track.name?.includes('screen-share') && !localTrack) {
			localTrack = track;
		}
	});

	await handleDeviceLost(
		trackKind,
		false,
		localTrack || { name: '', kind: trackKind },
		permissionType
	);
};

const detachDeviceChangeWatcher = (track) => {
	const handler = deviceChangeHandlers.get(track);
	if (handler) {
		navigator.mediaDevices.removeEventListener('devicechange', handler);
		deviceChangeHandlers.delete(track);
	}
};

const clearSessionPermissionWatchers = () => {
	window.mereos?.permissionWatchers?.forEach(({ status, onChange }) => {
		try {
			status.removeEventListener('change', onChange);
		} catch { }
	});
	if (window.mereos) {
		window.mereos.permissionWatchers = [];
	}
};

const watchSessionMediaPermissions = () => {
	if (window.mereos?.permissionWatchers?.length) return;

	const secureFeatures = getSecureFeatures();
	const watchers = [];

	const watchPermission = async (permissionName) => {
		const needsMic = permissionName === 'microphone'
			&& findConfigs(['record_audio'], secureFeatures?.entities).length;
		const needsCam = permissionName === 'camera'
			&& findConfigs(['record_video'], secureFeatures?.entities).length;
		if (!needsMic && !needsCam) return;

		try {
			const status = await navigator.permissions.query({ name: permissionName });
			const onChange = async () => {
				if (status.state !== 'denied') return;
				await handlePermissionDeniedDuringSession(permissionName);
			};

			status.addEventListener('change', onChange);
			watchers.push({ status, onChange });
		} catch (error) {
			logger?.error?.(`Permission watcher unavailable for ${permissionName}`, error);
		}
	};

	watchPermission('microphone');
	watchPermission('camera');
	window.mereos.permissionWatchers = watchers;
};

const runDeviceLostCheck = async (track, trackType) => {
	const session = convertDataIntoParse('session');
	if (session?.sessionStatus !== 'Attending' || window.mereos?.isReleasingMedia) return;

	const kind = track.kind;
	const permissionType = resolvePermissionType(trackType, kind);

	try {
		const permissionName = permissionType === 'camera' ? 'camera' : 'microphone';
		const status = await navigator.permissions.query({ name: permissionName });
		if (status.state === 'denied') {
			await handlePermissionDeniedDuringSession(permissionType);
			return;
		}
	} catch { }

	// With pause/resume the published camera track is a canvas copy that never ends and has
	// no device id, so check the real camera track behind it.
	const deviceMst = getDeviceMediaTrack(track, permissionType);
	const deviceId = deviceMst?.getSettings?.()?.deviceId || getTrackDeviceId(track);

	if (deviceMst && deviceMst.readyState === 'ended') {
		if (permissionType === 'camera') {
			try {
				await probeExactDevice(kind, deviceId);
				// Shows the "camera lost" modal itself if the restore fails.
				await restoreIndependentVideoTrack(track);
			} catch (probeError) {
				if (probeError?.name === 'NotAllowedError' || probeError?.name === 'PermissionDeniedError') {
					await handlePermissionDeniedDuringSession('camera');
				} else {
					await handleDeviceLost(kind, false, track, trackType);
				}
			}
			return;
		}

		// A dead microphone track never comes back on its own: the candidate reconnects it from the modal.
		const present = await isDevicePresent(kind, deviceId);
		await handleDeviceLost(kind, present, track, trackType);
		return;
	}

	try {
		await probeExactDevice(kind, deviceId);
		return;
	} catch (probeError) {
		logger?.error?.(`Exact-device probe failed for ${kind}`, probeError);
		if (probeError.name === 'NotAllowedError' || probeError.name === 'PermissionDeniedError') {
			await handlePermissionDeniedDuringSession(permissionType);
		} else if (probeError.name === 'NotReadableError' || probeError.message === 'DeviceUnavailable') {
			await handleDeviceLost(kind, true, track, trackType);
		} else if (probeError.name === 'NotFoundError' || probeError.name === 'OverconstrainedError') {
			await handleDeviceLost(kind, false, track, trackType);
		}
		sentryExceptioMessage(probeError, { type: 'error', message: probeError.name });
	}
};

const getDeviceMediaTrack = (track, permissionType) => {
	if (permissionType === 'camera'
		&& track === window.mereos?.sessionTwilioVideoTrack
		&& window.mereos?.sessionVideoMediaTrack) {
		return window.mereos.sessionVideoMediaTrack;
	}
	return track.mediaStreamTrack;
};

const setupTrackStoppedListeners = (track, trackType) => {
	if (track.name?.includes('screen-share') || trackStoppedListeners.has(track)) return;

	registerManagedLocalTrack(track);

	const onDeviceIssue = () => {
		void runDeviceLostCheck(track, trackType);
	};

	// Pause disables the microphone on purpose; probing it then can fail on exclusive-mode
	// devices and wrongly show "microphone lost".
	const onDisabled = () => {
		if (!isRecordingPaused) onDeviceIssue();
	};

	track.on('stopped', onDeviceIssue);
	track.on('disabled', onDisabled);

	const mst = track.mediaStreamTrack;
	let onMstEnded;
	if (mst) {
		onMstEnded = () => onDeviceIssue();
		mst.addEventListener('ended', onMstEnded);
	}

	trackStoppedListeners.set(track, { onDeviceIssue, onDisabled, onMstEnded });
};

const removeStoppedListener = (track) => {
	const handlers = trackStoppedListeners.get(track);
	if (handlers) {
		if (typeof handlers === 'function') {
			try { track.off('stopped', handlers); } catch { }
		} else {
			try { track.off('stopped', handlers.onDeviceIssue); } catch { }
			try { track.off('disabled', handlers.onDisabled || handlers.onDeviceIssue); } catch { }
			if (handlers.onMstEnded && track.mediaStreamTrack) {
				try {
					track.mediaStreamTrack.removeEventListener('ended', handlers.onMstEnded);
				} catch { }
			}
		}
		trackStoppedListeners.delete(track);
	}
	detachDeviceChangeWatcher(track);
};

const attachTrackMonitoring = (room) => {
	watchSessionMediaPermissions();

	const localParticipant = room.localParticipant;
	const onTrackPublished = (publication) => {
		const track = publication.track;
		if (!track || track.name?.includes('screen-share')) return;
		const publishedTrackType = track.kind === 'video' ? 'camera' : 'microphone';
		setupTrackStoppedListeners(track, publishedTrackType);
	};

	if (window.mereos?.onTrackPublishedMonitor) {
		try {
			localParticipant.off('trackPublished', window.mereos.onTrackPublishedMonitor);
		} catch { }
	}

	localParticipant.on('trackPublished', onTrackPublished);
	window.mereos.onTrackPublishedMonitor = onTrackPublished;

	localParticipant.videoTracks.forEach(({ track }) => {
		if (track && track.kind === 'video') {
			setupTrackStoppedListeners(track, 'camera');
		}
	});

	localParticipant.audioTracks.forEach(({ track }) => {
		if (track && track.kind === 'audio') {
			setupTrackStoppedListeners(track, 'microphone');
		}
	});
};

const publishIndependentVideoTrack = async (room, preAcquiredStream = null) => {
	const videoStream = preAcquiredStream || await acquireIndependentMediaStream('video');
	const rawVideoTrack = videoStream.getVideoTracks()[0];
	if (!rawVideoTrack) {
		throw new Error('No video track available');
	}

	const twilioVideoTrack = new TwilioVideo.LocalVideoTrack(rawVideoTrack);
	registerManagedLocalTrack(twilioVideoTrack);
	const publication = await room.localParticipant.publishTrack(twilioVideoTrack);
	const localVideoTrack = publication.track || twilioVideoTrack;
	registerManagedLocalTrack(localVideoTrack);
	setupTrackStoppedListeners(localVideoTrack, 'camera');
	window.mereos.sessionVideoMediaTrack = rawVideoTrack;
	window.mereos.sessionTwilioVideoTrack = localVideoTrack;
	window.mereos.sessionVideoStream = videoStream;
	if (!window.mereos.allSessionMediaStreamTracks) {
		window.mereos.allSessionMediaStreamTracks = new Set();
	}
	window.mereos.allSessionMediaStreamTracks.add(rawVideoTrack);

	return { publication, localVideoTrack, videoStream, rawVideoTrack };
};

const publishCanvasVideoTrack = async (room, preAcquiredStream = null) => {
	const videoStream = preAcquiredStream || await acquireIndependentMediaStream('video');
	const rawVideoTrack = videoStream.getVideoTracks()[0];
	if (!rawVideoTrack) {
		throw new Error('No video track available');
	}

	if (window.mereos.pauseCanvasState) {
		window.mereos.pauseCanvasState.cleanup?.();
		window.mereos.pauseCanvasState = null;
	}

	const videoEl = document.createElement('video');
	videoEl.autoplay = true;
	videoEl.muted = true;
	videoEl.playsInline = true;
	videoEl.srcObject = videoStream;
	videoEl.style.display = 'none';
	document.body.appendChild(videoEl);
	videoEl.play().catch((error) => logger.error('publishCanvasVideoTrack: video.play() failed', error));

	const settings = rawVideoTrack.getSettings?.() || {};
	const width = settings.width || 640;
	const height = settings.height || 480;

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d');

	const pauseState = { canvasStream: null, cleanup: null };
	window.mereos.pauseCanvasState = pauseState;

	const renderFrame = () => {
		drawPausedFrame(ctx, videoEl, width, height, isRecordingPaused, i18next.t('recording_paused'));
	};
	renderFrame();
	const stopTicker = startFrameTicker(renderFrame, CANVAS_CAPTURE_FPS);

	const canvasStream = canvas.captureStream(CANVAS_CAPTURE_FPS);
	const canvasVideoTrack = canvasStream.getVideoTracks()[0];
	const twilioVideoTrack = new TwilioVideo.LocalVideoTrack(canvasVideoTrack, {
		name: `camera-${v4()}`,
	});
	registerManagedLocalTrack(twilioVideoTrack);
	const publication = await room.localParticipant.publishTrack(twilioVideoTrack);
	const localVideoTrack = publication.track || twilioVideoTrack;
	registerManagedLocalTrack(localVideoTrack);
	setupTrackStoppedListeners(localVideoTrack, 'camera');

	const onRawTrackEnded = () => {
		const publishedTrack = window.mereos.sessionTwilioVideoTrack;
		if (publishedTrack) void runDeviceLostCheck(publishedTrack, 'camera');
	};
	rawVideoTrack.addEventListener('ended', onRawTrackEnded);

	window.mereos.sessionVideoMediaTrack = rawVideoTrack;
	window.mereos.sessionTwilioVideoTrack = localVideoTrack;
	window.mereos.sessionVideoStream = videoStream;
	if (!window.mereos.allSessionMediaStreamTracks) {
		window.mereos.allSessionMediaStreamTracks = new Set();
	}
	window.mereos.allSessionMediaStreamTracks.add(rawVideoTrack);

	pauseState.canvasStream = canvasStream;
	pauseState.cleanup = () => {
		stopTicker();
		rawVideoTrack.removeEventListener('ended', onRawTrackEnded);
		videoEl.pause();
		videoEl.srcObject = null;
		videoEl.remove();
	};

	return { publication, localVideoTrack, videoStream, rawVideoTrack, canvasStream };
};

let screenCanvasSetupInFlight = null;

// A second setup (e.g. reshare while the first is still starting) must wait, or its cleanup
// tears down the capture the first one is building.
export const publishCanvasScreenTrack = async (room, screenStream) => {
	if (screenCanvasSetupInFlight) {
		await screenCanvasSetupInFlight.catch(() => {});
	}

	const run = runCanvasScreenTrackSetup(room, screenStream);
	screenCanvasSetupInFlight = run;
	try {
		return await run;
	} finally {
		if (screenCanvasSetupInFlight === run) {
			screenCanvasSetupInFlight = null;
		}
	}
};

const SCREEN_WATCHDOG_INITIAL_CHECKS_MS = [1500, 5000];
const SCREEN_WATCHDOG_INTERVAL_MS = 15000;
const SCREEN_WATCHDOG_MAX_REBUILDS = 3;

const runCanvasScreenTrackSetup = async (room, screenStream) => {
	const rawScreenTrack = screenStream.getVideoTracks()[0];
	if (!rawScreenTrack) {
		throw new Error('No screen track available');
	}

	if (window.mereos.pauseScreenCanvasState) {
		window.mereos.pauseScreenCanvasState.cleanup?.();
		window.mereos.pauseScreenCanvasState = null;
	}

	// Chrome/Edge read frames straight from the share track; other browsers use a rendered video.
	const initialFrameSource = await createScreenFrameSource(rawScreenTrack, screenStream);
	if (!initialFrameSource) {
		registerEvent({ eventType: 'error', notify: false, eventName: SCREEN_CAPTURE_NOT_READY });
		sentryExceptioMessage(new Error(SCREEN_CAPTURE_NOT_READY), { type: 'error', message: 'Screen capture produced no frames' });
		throw new Error(SCREEN_CAPTURE_NOT_READY);
	}

	registerEvent({ eventType: 'success', notify: false, eventName: 'screen_capture_source_started' });

	const settings = rawScreenTrack.getSettings?.() || {};
	const width = settings.width || 1280;
	const height = settings.height || 720;

	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext('2d', { willReadFrequently: true });

	const pauseState = { canvasStream: null, cleanup: null, frameSource: initialFrameSource, rebuildCount: 0 };
	window.mereos.pauseScreenCanvasState = pauseState;

	const renderFrame = () => {
		try {
			if (isRecordingPaused) {
				drawPausedSlate(ctx, width, height, i18next.t('recording_paused'));
			} else {
				pauseState.frameSource?.draw(ctx, width, height);
			}
		} catch (error) {
			logger.error('Screen capture draw failed:', error);
		}
	};
	renderFrame();
	const stopTicker = startFrameTicker(renderFrame, CANVAS_CAPTURE_FPS);

	const canvasStream = canvas.captureStream(CANVAS_CAPTURE_FPS);
	const canvasScreenTrack = canvasStream.getVideoTracks()[0];

	const watchdogTimeouts = [];
	let watchdogInterval = null;
	let watchdogInFlight = false;
	let captureCleanedUp = false;
	let blackReported = false;

	const stopWatchdog = () => {
		watchdogTimeouts.forEach((timerId) => clearTimeout(timerId));
		watchdogTimeouts.length = 0;
		if (watchdogInterval) {
			clearInterval(watchdogInterval);
			watchdogInterval = null;
		}
	};

	const rebuildFrameSource = async () => {
		pauseState.frameSource?.dispose();
		pauseState.frameSource = null;

		const nextSource = await createScreenFrameSource(rawScreenTrack, screenStream);
		if (!nextSource) return false;

		if (captureCleanedUp) {
			nextSource.dispose();
			return false;
		}
		pauseState.frameSource = nextSource;
		return true;
	};

	const checkBlackFrames = async () => {
		if (captureCleanedUp || watchdogInFlight || isRecordingPaused) return;

		watchdogInFlight = true;
		try {
			// A failed rebuild leaves no frame source; retry instead of going quiet with a frozen screen.
			if (!pauseState.frameSource) {
				if (pauseState.rebuildCount < SCREEN_WATCHDOG_MAX_REBUILDS) {
					pauseState.rebuildCount += 1;
					if (await rebuildFrameSource()) return;
				}
				if (pauseState.rebuildCount >= SCREEN_WATCHDOG_MAX_REBUILDS && !pauseState.gaveUpReported) {
					pauseState.gaveUpReported = true;
					registerEvent({ eventType: 'error', notify: false, eventName: 'screen_recording_frame_source_lost' });
					sentryExceptioMessage(new Error('screen_recording_frame_source_lost'), { type: 'error', message: 'Screen capture could not be rebuilt' });
				}
				return;
			}

			if (!sampleCanvasPixels(ctx, width, height).canvasBlack) {
				blackReported = false;
				return;
			}

			const sourceSample = await sampleSourcePixels(rawScreenTrack);
			if (captureCleanedUp) return;

			if (!blackReported) {
				blackReported = true;
				registerEvent({
					eventType: 'error',
					notify: false,
					eventName: 'screen_recording_black_frames_detected',
					eventValue: JSON.stringify({
						sourceBlack: sourceSample.sourceBlack,
						frameSource: pauseState.frameSource?.kind,
						rebuildCount: pauseState.rebuildCount,
						visibility: document.visibilityState,
						...(sourceSample.sourceSampleError ? { sourceSampleError: sourceSample.sourceSampleError } : {})
					})
				});
			}

			if (sourceSample.sourceBlack !== false) return;
			if (pauseState.rebuildCount >= SCREEN_WATCHDOG_MAX_REBUILDS) return;

			logger.warn('Screen canvas is black while the share has a picture; rebuilding frame source');
			pauseState.rebuildCount += 1;
			await rebuildFrameSource();
		} finally {
			watchdogInFlight = false;
		}
	};

	const startWatchdog = () => {
		SCREEN_WATCHDOG_INITIAL_CHECKS_MS.forEach((delayMs) => {
			watchdogTimeouts.push(setTimeout(checkBlackFrames, delayMs));
		});
		watchdogInterval = setInterval(checkBlackFrames, SCREEN_WATCHDOG_INTERVAL_MS);
	};

	pauseState.canvasStream = canvasStream;
	pauseState.cleanup = () => {
		captureCleanedUp = true;
		stopWatchdog();
		stopTicker();
		pauseState.frameSource?.dispose();
		pauseState.frameSource = null;
	};

	try {
		const twilioScreenTrack = new TwilioVideo.LocalVideoTrack(canvasScreenTrack, {
			name: `screen-share-${v4()}`,
		});
		registerManagedLocalTrack(twilioScreenTrack);
		const publication = await room.localParticipant.publishTrack(twilioScreenTrack);
		registerManagedLocalTrack(publication.track || twilioScreenTrack);
		startWatchdog();

		setupStandalonePauseResumeButton();

		return { publication, canvasStream };
	} catch (error) {
		pauseState.cleanup();
		canvasScreenTrack.stop();
		if (window.mereos.pauseScreenCanvasState === pauseState) {
			window.mereos.pauseScreenCanvasState = null;
		}
		throw error;
	}
};

const republishScreenTrackIfMissing = async (room, pauseAndResumeEnabled) => {
	if (room.state !== 'connected') return;

	const stillPublished = Array.from(room.localParticipant.videoTracks.values())
		.some(({ track }) => track?.name?.includes('screen-share'));
	if (stillPublished) return;

	const screenStream = window.mereos?.newStream;
	const screenTrack = screenStream?.getVideoTracks()[0];
	if (screenTrack?.readyState !== 'live') {
		registerEvent({ eventType: 'error', notify: false, eventName: 'screen_recording_lost_after_reconnect' });
		return;
	}

	try {
		let publication;
		if (pauseAndResumeEnabled) {
			({ publication } = await publishCanvasScreenTrack(room, screenStream));
		} else {
			const twilioScreenTrack = new TwilioVideo.LocalVideoTrack(screenTrack, { name: `screen-share-${v4()}` });
			publication = await room.localParticipant.publishTrack(twilioScreenTrack);
		}
		window.mereos.screenTrackPublished = publication;

		const session = convertDataIntoParse('session');
		updatePersistData('session', {
			screen_sharing_video_name: [...(session?.screen_sharing_video_name || []), publication.trackSid]
		});
		registerEvent({ eventType: 'success', notify: false, eventName: 'screen_recording_republished_after_reconnect' });
	} catch (error) {
		logger.error('Failed to republish screen track after reconnect:', error);
		sentryExceptioMessage(error, { type: 'error', message: 'Screen track republish after reconnect failed' });
		registerEvent({ eventType: 'error', notify: false, eventName: 'screen_recording_republish_failed' });
	}
};

const publishIndependentAudioTrack = async (room, preAcquiredStream = null) => {
	const audioStream = preAcquiredStream || await acquireIndependentMediaStream('audio');
	const rawAudioTrack = audioStream.getAudioTracks()[0];
	if (!rawAudioTrack) {
		throw new Error('No audio track available');
	}

	const twilioAudioTrack = new TwilioVideo.LocalAudioTrack(rawAudioTrack);
	registerManagedLocalTrack(twilioAudioTrack);
	const publication = await room.localParticipant.publishTrack(twilioAudioTrack);
	const localAudioTrack = publication.track || twilioAudioTrack;
	registerManagedLocalTrack(localAudioTrack);
	setupTrackStoppedListeners(localAudioTrack, 'microphone');
	window.mereos.sessionAudioMediaTrack = rawAudioTrack;
	window.mereos.sessionTwilioAudioTrack = localAudioTrack;
	window.mereos.sessionAudioStream = audioStream;
	if (!window.mereos.allSessionMediaStreamTracks) {
		window.mereos.allSessionMediaStreamTracks = new Set();
	}
	window.mereos.allSessionMediaStreamTracks.add(rawAudioTrack);

	return { publication, localAudioTrack, audioStream, rawAudioTrack };
};

const restoreIndependentVideoTrack = async (deadTrack = null) => {
	if (window.mereos?.isRestoringVideoTrack || window.mereos?.isReleasingMedia) return;

	const session = convertDataIntoParse('session');
	if (session?.sessionStatus !== 'Attending') return;

	const room = window.mereos?.roomInstance;
	if (!room) return;

	const secureFeatures = getSecureFeatures();
	if (!findConfigs(['record_video'], secureFeatures?.entities).length) return;

	try {
		const camStatus = await navigator.permissions.query({ name: 'camera' });
		if (camStatus.state === 'denied') return;
	} catch {
		return;
	}

	window.mereos.isRestoringVideoTrack = true;
	let restoreFailure = null;

	try {
		if (deadTrack) {
			removeStoppedListener(deadTrack);
			try {
				await room.localParticipant.unpublishTrack(deadTrack);
				deadTrack.stop?.();
			} catch { }
		} else {
			await cleanupCameraTracks(room, 'video');
		}

		const pauseAndResumeEnabled = findConfigs(['pause_and_resume'], secureFeatures?.entities).length > 0;
		const { publication, localVideoTrack, videoStream, rawVideoTrack, canvasStream } = pauseAndResumeEnabled
			? await publishCanvasVideoTrack(room)
			: await publishIndependentVideoTrack(room);
		const twilioStream = canvasStream || new MediaStream([localVideoTrack.mediaStreamTrack]);
		await showCameraView(room, twilioStream, secureFeatures);

		stopUnusedMediaStreamTracks(videoStream, [rawVideoTrack]);

		const cameraRecordings = [
			...(convertDataIntoParse('session')?.user_video_name || []),
			publication.trackSid,
		];
		updatePersistData('session', { user_video_name: cameraRecordings });
	} catch (error) {
		logger.error('Failed to restore independent video track:', error);
		registerEvent({ eventType: 'error', notify: false, eventName: 'camera_restore_failed', errorMessage: error?.message });
		restoreFailure = error;
	} finally {
		window.mereos.isRestoringVideoTrack = false;
	}

	// Without this the camera stays missing with no modal, event or callback.
	if (restoreFailure) {
		const isPermissionError = restoreFailure.name === 'NotAllowedError' || restoreFailure.name === 'PermissionDeniedError';
		if (isPermissionError) {
			await handlePermissionDeniedDuringSession('camera');
		} else {
			await handleDeviceLost('video', restoreFailure.name === 'NotReadableError', deadTrack || { name: '', kind: 'video' }, 'camera');
		}
	}
};

// Shows the camera preview, with AI detection when enabled. If AI can't start, the preview
// is still shown so the candidate sees their camera.
const showCameraView = async (room, twilioStream, secureFeatures) => {
	if (secureFeatures?.entities?.filter((entity) => aiEventsFeatures.includes(entity.key))?.length) {
		const aiResult = await startAIWebcam(room, twilioStream);
		if (aiResult?.success !== false) return aiResult;
		await setupWebcam(twilioStream);
		return aiResult;
	}
	await setupWebcam(twilioStream);
	return { success: true };
};

const restoreIndependentVideoTrackIfNeeded = async () => {
	const session = convertDataIntoParse('session');
	if (session?.sessionStatus !== 'Attending' || window.mereos?.isReleasingMedia) return;

	const room = window.mereos?.roomInstance;
	if (!room) return;

	const secureFeatures = getSecureFeatures();
	if (!findConfigs(['record_video'], secureFeatures?.entities).length) return;

	if (window.mereos?.lostPermissionTypes?.has('camera')) return;

	try {
		const camStatus = await navigator.permissions.query({ name: 'camera' });
		if (camStatus.state === 'denied') return;
	} catch {
		return;
	}

	const videoPublication = Array.from(room.localParticipant.videoTracks.values())
		.find(({ track }) => track && !track.name?.includes('screen-share'));
	const videoMst = videoPublication?.track?.mediaStreamTrack;

	if (videoMst?.readyState === 'live') {
		await restoreCameraViewFromRoom(room, secureFeatures);
		return;
	}

	await restoreIndependentVideoTrack(videoPublication?.track || null);
};

const detachAllTrackStoppedListeners = () => {
	clearSessionPermissionWatchers();
	window.mereos?.lostPermissionTypes?.clear();

	[window.mereos?.roomInstance, window.mereos?.mobileRoomInstance]
		.filter(Boolean)
		.forEach((room) => {
			if (window.mereos?.onTrackPublishedMonitor && room?.localParticipant) {
				try {
					room.localParticipant.off('trackPublished', window.mereos.onTrackPublishedMonitor);
				} catch { }
			}
			room?.localParticipant?.videoTracks.forEach(({ track }) => {
				if (track) removeStoppedListener(track);
			});
			room?.localParticipant?.audioTracks.forEach(({ track }) => {
				if (track) removeStoppedListener(track);
			});
		});

	window.mereos.onTrackPublishedMonitor = null;
};

export const cleanupSessionMediaMonitoring = () => {
	hidePermissionModal();
	detachAllTrackStoppedListeners();
};

// ============= RECONNECT FUNCTION =============

const buildReconnectMediaConstraints = (reconnectType, secureFeatures) => {
	let needsVideo = false;
	let needsAudio = false;
	const mediaConstraints = {};

	if (reconnectType === 'camera' && findConfigs(['record_video'], secureFeatures?.entities).length) {
		Object.assign(mediaConstraints, buildIndependentMediaConstraints('video'));
		needsVideo = true;
	}

	if (reconnectType === 'microphone' && findConfigs(['record_audio'], secureFeatures?.entities).length) {
		Object.assign(mediaConstraints, buildIndependentMediaConstraints('audio'));
		needsAudio = true;
	}

	return { mediaConstraints, needsVideo, needsAudio };
};

// Network-quality, reconnect and disconnect handling for the session room. Also used for a
// room created by Reconnect, which would otherwise never detect a later disconnect.
const attachRoomLifecycleHandlers = (room, secureFeatures, pauseAndResumeEnabled) => {
	const localParticipant = room?.localParticipant;

	// Report only when the connection drops into "poor", not on every 1↔2 flicker, which
	// otherwise sends hundreds of events on a flaky connection.
	let isNetworkPoor = false;
	localParticipant.on('networkQualityLevelChanged', (level) => {
		const poor = level <= 2;
		const becamePoor = poor && !isNetworkPoor;
		isNetworkPoor = poor;
		if (becamePoor) {
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'slow_internet_detected',
					code: 40013
				});
			}

			registerEvent({ eventType: 'error', notify: false, eventName: 'slow_internet_detected' });

			// showToast('error','your_internet_is_very_slow_please_make_sure_you_have_stable_network_quality');
		}
	});

	attachTrackMonitoring(room);

	const handleReconnecting = async (error) => {
		if (
			error?.message?.includes('Media connection failed') ||
			error?.message?.includes('Media activity')
		) {
			registerEvent({
				notify: false,
				eventName: 'media_connection_failed',
			});
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'media_connection_failed',
					code: 40056
				});
			}
			showToast('error', 'internet_connection_lost');
			isMediaError = true;
		} else if (
			error?.message?.includes('Signaling connection disconnected')
		) {
			registerEvent({
				notify: false,
				eventName: 'signaling_connection_disconnected',
			});
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'signaling_connection_disconnected',
					code: 40057
				});
			}
			showToast('error', 'reconnecting_signaling_connection');
			isSignalingError = true;
		} else {
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'success',
					message: 'video_recording_reconnecting',
					code: 50019
				});
			}
			registerEvent({
				notify: false,
				eventName: 'video_recording_reconnecting',
			});
		}
	};

	const handleDisconnected = async () => {
		if (window.mereos?.isReleasingMedia || window.mereos?.isStoppingSession) {
			return;
		}

		if (window.mereos?.lostPermissionTypes?.size > 0) {
			logger.warn('Twilio room disconnected during recoverable permission loss');
			return;
		}

		cleanupLocalVideo();
		registerEvent({
			notify: false,
			eventName: 'video_recording_disconnected',
		});

		updatePersistData('session', {
			sessionStatus: 'Terminated'
		});

		if (findConfigs(['mobile_proctoring'], secureFeatures?.entities).length > 0) {
			updatePersistData('preChecksSteps', {
				mobileConnection: false,
				screenSharing: false
			});
			showToast('error', 'mobile_phone_disconnected');
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'mobile_phone_disconnected_during_assessment',
					code: 40058
				});
			}
		} else {
			updatePersistData('preChecksSteps', {
				screenSharing: false,
			});
		}
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'web_internet_connection_disconnected',
				code: 40014
			});
			window.mereos.recordingStart = false;
		}
		forceClosure();
	};

	const handleReconnected = async () => {
		if (room.state === 'connected' && isMediaError) {
			showToast('success', 'internet_connection_recovered');
			isMediaError = false;
		}
		if (room.state === 'connected' && isSignalingError) {
			showToast('success', 'signaling_connection_reconnected');
			isSignalingError = false;
		}
		registerEvent({
			notify: false,
			eventName: 'video_recording_reconnected',
		});
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'success',
				message: 'video_recording_reconnected',
				code: 50020
			});
		}
		if (findConfigs(['record_screen'], secureFeatures?.entities).length) {
			await republishScreenTrackIfMissing(room, pauseAndResumeEnabled);
		}
	};

	room.on('reconnected', handleReconnected);
	room.on('disconnected', handleDisconnected);
	room.on('reconnecting', handleReconnecting);
};

const ROOM_RECONNECT_WAIT_MS = 30000;

// Twilio retries a dropped connection by itself; give it time instead of tearing the room
// (and the screen recording on it) down.
const waitForRoomReconnect = (room) => new Promise((resolve) => {
	if (room.state !== 'reconnecting') {
		resolve();
		return;
	}
	const done = () => {
		clearTimeout(timer);
		room.off('reconnected', done);
		room.off('disconnected', done);
		resolve();
	};
	const timer = setTimeout(done, ROOM_RECONNECT_WAIT_MS);
	room.on('reconnected', done);
	room.on('disconnected', done);
});

const ensureActiveRoom = async (session) => {
	const existing = window.mereos?.roomInstance;
	if (existing?.state === 'reconnecting') {
		await waitForRoomReconnect(existing);
	}
	if (existing?.state === 'connected') {
		return existing;
	}

	if (existing) {
		// Disconnecting stops every published track; without pause/resume the screen track is the
		// candidate's real share, so take it off the old room first and republish it below.
		for (const { track } of Array.from(existing.localParticipant?.videoTracks?.values() || [])) {
			if (!track?.name?.includes('screen-share')) continue;
			try {
				await existing.localParticipant.unpublishTrack(track);
			} catch { /* room already gone */ }
		}
		await stopRoomMediaAndDisconnect(existing);
		window.mereos.roomInstance = null;
		window.mereos.sessionTwilioAudioTrack = null;
		window.mereos.sessionAudioMediaTrack = null;
		window.mereos.sessionAudioStream = null;
	}

	if (!session?.twilioToken) return null;

	const room = await TwilioVideo.connect(session.twilioToken, {
		preferredVideoCodecs: 'auto',
		networkQuality: { local: 3, remote: 3 },
		audio: false,
		video: false,
	});

	window.mereos.roomInstance = room;
	registerTwilioRoom(room);
	window.mereos.recordingStart = true;
	updatePersistData('session', {
		room_id: room?.sid,
		sessionStatus: 'Attending',
	});

	const secureFeatures = getSecureFeatures();
	const pauseAndResumeEnabled = findConfigs(['pause_and_resume'], secureFeatures?.entities).length > 0;
	attachRoomLifecycleHandlers(room, secureFeatures, pauseAndResumeEnabled);
	registerEvent({ eventType: 'error', notify: false, eventName: 'session_room_recreated' });

	// The old room's screen track went with it.
	if (findConfigs(['record_screen'], secureFeatures?.entities).length) {
		await republishScreenTrackIfMissing(room, pauseAndResumeEnabled);
	}
	return room;
};

const hasActiveVideoTrack = (room) => Array.from(room?.localParticipant?.videoTracks?.values() || [])
	.some(({ track }) => track && !track.name?.includes('screen-share'));

const isPermissionStateDenied = async (permissionName) => {
	try {
		const status = await navigator.permissions.query({ name: permissionName });
		return status.state === 'denied';
	} catch {
		return false;
	}
};

const hasLiveDeviceTrack = (publications) => Array.from(publications?.values() || [])
	.some(({ track }) => track
		&& !track.name?.includes('screen-share')
		&& track.mediaStreamTrack?.readyState === 'live');

const findDeviceLostDuringStart = async (room, secureFeatures) => {
	if (!room?.localParticipant) return null;

	if (findConfigs(['record_audio'], secureFeatures?.entities).length
		&& (!hasLiveDeviceTrack(room.localParticipant.audioTracks) || await isPermissionStateDenied('microphone'))) {
		return 'microphone';
	}
	if (findConfigs(['record_video'], secureFeatures?.entities).length
		&& (!hasLiveDeviceTrack(room.localParticipant.videoTracks) || await isPermissionStateDenied('camera'))) {
		return 'camera';
	}
	return null;
};

const handleDeviceLostDuringStart = async (room, permissionType) => {
	registerEvent({ eventType: 'error', notify: false, eventName: `${permissionType}_lost_during_session_start` });
	if (permissionType === 'microphone' && hasActiveVideoTrack(room)) {
		window.mereos.pendingSessionStart = true;
	}
	await showMediaPermissionError(permissionType);
};

const restoreCameraViewFromRoom = async (room, secureFeatures) => {
	if (!room || !findConfigs(['record_video'], secureFeatures?.entities).length) return;

	const container = window.mereos?.shadowRoot;
	if (container?.querySelector('#webcam-container video, #webcam-container canvas')) {
		return;
	}

	const localVideoTrack = Array.from(room.localParticipant.videoTracks.values())
		.find(({ track }) => track && !track.name?.includes('screen-share'))?.track;

	if (!localVideoTrack) return;

	const twilioStream = new MediaStream([localVideoTrack.mediaStreamTrack]);
	await showCameraView(room, twilioStream, secureFeatures);
};

const completePendingSessionStart = async (room, secureFeatures) => {
	if (!window.mereos?.pendingSessionStart) return;

	const needsAudio = findConfigs(['record_audio'], secureFeatures?.entities).length > 0;
	const needsVideo = findConfigs(['record_video'], secureFeatures?.entities).length > 0;

	if (needsAudio && room.localParticipant.audioTracks.size === 0) return;
	if (needsVideo && !hasActiveVideoTrack(room)) return;

	const lostDuringReconnect = await findDeviceLostDuringStart(room, secureFeatures);
	if (lostDuringReconnect) {
		await handleDeviceLostDuringStart(room, lostDuringReconnect);
		return;
	}

	window.mereos.pendingSessionStart = false;
	attachTrackMonitoring(room);
	updatePersistData('session', { sessionStatus: 'Attending', room_id: room?.sid });

	try {
		const updatedSession = convertDataIntoParse('session');
		const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');
		const resp = await addSectionSessionRecord(updatedSession, candidateInviteAssessmentSection);
		if (!resp) {
			throw new Error('Failed to save session information');
		}
		await finalizeSuccessfulSessionStart(updatedSession);
	} catch (error) {
		logger.error('Error saving candidate session after reconnect:', error);
		await abortFailedSessionStart(error);
	}
};

const reconnectCamera = async () => {
	if (isReconnectingDevice) return;
	isReconnectingDevice = true;

	let reconnectType = 'camera';

	try {
		const modal = window.mereos?.shadowRoot?.getElementById('permissionModal')
			|| document.getElementById('permissionModal');
		reconnectType = modal?.getAttribute('data-permission-type') || 'camera';

		await waitForActiveRecordingStart();

		if (!window.mereos.sessionActive && !window.mereos.pendingSessionStart) {
			const probeStream = await acquireIndependentMediaStream(reconnectType === 'microphone' ? 'audio' : 'video');
			stopMediaStreamTracks(probeStream?.getTracks() || []);
			hidePermissionModal();
			window.mereos.lostPermissionTypes = null;
			await startRecording();
			return;
		}

		const secureFeatures = getSecureFeatures();
		const session = convertDataIntoParse('session');
		const { needsVideo, needsAudio } = buildReconnectMediaConstraints(
			reconnectType,
			secureFeatures
		);

		if (!needsVideo && !needsAudio) {
			// This device isn't recorded in this session; don't leave the button stuck on "reconnecting".
			window.mereos.lostPermissionTypes?.delete?.(reconnectType);
			hidePermissionModal();
			return;
		}

		let preAcquiredVideoStream = null;
		let preAcquiredAudioStream = null;

		if (needsVideo) {
			preAcquiredVideoStream = await acquireIndependentMediaStream('video');
		}
		if (needsAudio) {
			preAcquiredAudioStream = await acquireIndependentMediaStream('audio');
		}

		const room = await ensureActiveRoom(session);
		if (!room) {
			stopMediaStreamTracks(preAcquiredVideoStream?.getVideoTracks() || []);
			stopMediaStreamTracks(preAcquiredAudioStream?.getAudioTracks() || []);
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'no_active_session_found',
					code: 40021
				});
			}
			showPermissionModal(reconnectType);
			return;
		}

		let newVideoTrackPublication;
		let newAudioTrackPublication;
		let cameraRecordings = [...(session.user_video_name || [])];
		let audioRecordings = [...(session.user_audio_name || [])];

		if (needsVideo) {
			await cleanupCameraTracks(room, 'video');

			const pauseAndResumeEnabled = findConfigs(['pause_and_resume'], secureFeatures?.entities).length > 0;
			const { publication, localVideoTrack, videoStream, rawVideoTrack, canvasStream } = pauseAndResumeEnabled
				? await publishCanvasVideoTrack(room, preAcquiredVideoStream)
				: await publishIndependentVideoTrack(room, preAcquiredVideoStream);
			newVideoTrackPublication = publication;
			cameraRecordings.push(publication.trackSid);

			const twilioStream = canvasStream || new MediaStream([localVideoTrack.mediaStreamTrack]);
			await showCameraView(room, twilioStream, secureFeatures);
			stopUnusedMediaStreamTracks(videoStream, [rawVideoTrack]);
		}

		if (needsAudio) {
			await cleanupCameraTracks(room, 'audio');
			const { publication } = await publishIndependentAudioTrack(room, preAcquiredAudioStream);
			newAudioTrackPublication = publication;
			audioRecordings.push(publication.trackSid);
		}

		const updateData = {};
		if (newVideoTrackPublication) {
			updateData.user_video_name = cameraRecordings;
		}
		if (newAudioTrackPublication) {
			updateData.user_audio_name = audioRecordings;
		}

		if (Object.keys(updateData).length > 0) {
			updatePersistData('session', updateData);
		}

		if (reconnectType === 'microphone') {
			await restoreIndependentVideoTrackIfNeeded();
		}

		await completePendingSessionStart(room, secureFeatures);

		if (typeof registerEvent === 'function') {
			registerEvent({
				eventType: 'success',
				notify: false,
				eventName: 'permission_restored',
				eventValue: new Date()
			});
		}

		const stillDeniedTypes = [];
		try {
			const camStatus = await navigator.permissions.query({ name: 'camera' });
			if (camStatus.state === 'denied') stillDeniedTypes.push('camera');
		} catch { /* Permissions API camera query unsupported -- fall back to bookkeeping below */ }
		try {
			const micStatus = await navigator.permissions.query({ name: 'microphone' });
			if (micStatus.state === 'denied') stillDeniedTypes.push('microphone');
		} catch { /* Permissions API microphone query unsupported -- fall back to bookkeeping below */ }

		window.mereos.lostPermissionTypes = new Set(stillDeniedTypes.length
			? stillDeniedTypes
			: [...(window.mereos.lostPermissionTypes || [])].filter((type) => type !== reconnectType));

		if (window.mereos.lostPermissionTypes.size > 0) {
			showPermissionModal([...window.mereos.lostPermissionTypes][0]);
		} else {
			hidePermissionModal();
			if (!isRecordingPaused) {
				setCameraBadgeVisibility(true);
			}
		}

		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'success',
				message: 'device_reconnected_successfully',
				code: 50000
			});
		}

	} catch (error) {
		logger.error('Device reconnect failed:', error);

		if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
			const permissionType = await resolveStartPermissionType(error, reconnectType);
			showToast('error', permissionType === 'camera' ? 'enable_camera_permissions' : 'enable_microphone_permissions');
			showPermissionModal(permissionType);

			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: permissionType === 'camera' ? 'camera_permission_denied' : 'microphone_permission_denied',
					code: 40019
				});
			}
			sentryExceptioMessage(error, { type: 'error', message: `${permissionType} permission denied` });
			return;
		}

		showToast('error', reconnectType === 'camera' ? 'enable_camera_permissions' : 'enable_microphone_permissions');
		showPermissionModal(reconnectType);

		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'device_reconnection_failed',
				code: 40022
			});
		}

		if (typeof registerEvent === 'function') {
			registerEvent({
				eventType: 'error',
				notify: false,
				eventName: reconnectType === 'camera' ? 'camera_reconnection_failed' : 'microphone_reconnection_failed',
				eventValue: new Date(),
				errorMessage: error.message
			});
		}
	} finally {
		isReconnectingDevice = false;
	}
};

// Inject styles if needed
if (typeof document !== 'undefined') {
	const styleElement = document.createElement('style');
	styleElement.textContent = permissionModalStyle;
	document.head.appendChild(styleElement);
}

const startRecordingInternal = async () => {
	let screenTrack = null;
	let cameraRecordings = [];
	let audioRecordings = [];
	let screenRecordings = [];
	const secureFeatures = getSecureFeatures();
	const session = convertDataIntoParse('session');
	const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');

	detectPageRefresh();
	detectBackButton();

	let libraryDOM = document.getElementById('mereos-library');
	if (!libraryDOM) {
		initShadowDOM();
		updateThemeColor();
	}
	const existingChatIcon = document.getElementById('chat-icon-wrapper');
	if (!existingChatIcon) {
		initializeLiveChat();
	}

	loadZendeskWidget();
	if (findConfigs(['mobile_proctoring'], secureFeatures?.entities).length && window?.mereos?.mobileStream) {
		connectSocketConnection();
	}

	if (
		(!window.mereos?.newStream || window?.mereos?.newStream?.getTracks()?.length === 0) &&
		findConfigs(['record_screen'], secureFeatures?.entities)?.length > 0
	) {
		await registerEvent({
			eventType: 'error',
			notify: false,
			eventName: 'screen_recording_not_started',
		});
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'please_share_your_screen',
				code: 40011
			});
		}
		window.mereos.recordingStart = false;
		window.mereos.precheckCompleted = false;
		return;
	}

	try {
		const fullscreenRequired = secureFeatures?.entities?.some(entity => entity.key === 'force_full_screen');

		if (secureFeatures?.entities?.filter(entity => LockDownOptions.includes(entity.key))?.length) {
			await lockBrowserFromContent(secureFeatures?.entities || []);
		}

		if (fullscreenRequired) {
			// A retried start (e.g. Reconnect after a denied camera) must not stack monitors.
			window.mereos.cleanupForceFullscreen?.();
			const cleanupForceFullscreen = initializeForceFullscreen();

			window.mereos.cleanupForceFullscreen = cleanupForceFullscreen;
		}

		if (secureFeatures?.entities.filter(entity => recordingEvents.includes(entity.key))?.length > 0) {

			let twilioOptions = {
				preferredVideoCodecs: 'auto',
				bandwidthProfile: {
					video: {
						contentPreferencesMode: 'auto',
						clientTrackSwitchOffControl: 'auto'
					}
				},
				networkQuality: {
					local: 3,
					remote: 3
				},
				audio: findConfigs(['record_audio'], secureFeatures?.entities).length
					? buildDeviceConstraint(getPreferredMicrophoneId())
					: false,
				video: findConfigs(['record_video'], secureFeatures?.entities).length
					? buildDeviceConstraint(getPreferredCameraId())
					: false
			};

			[window.mereos.globalStream, window.mereos.audioStream].forEach((stream) => {
				stream?.getTracks?.().forEach((track) => {
					try {
						track.stop();
					} catch (error) {
						logger.error('Failed to stop precheck media track:', error);
					}
				});
			});
			window.mereos.globalStream = null;
			window.mereos.audioStream = null;

			const persistedSession = convertDataIntoParse('session');
			if (!persistedSession?.twilioToken) {
				window.mereos.recordingStart = false;
				registerEvent({ eventType: 'success', notify: false, eventName: 'room_is_not_creating' });
				invokeStartSessionCallback({
					type: 'error',
					message: 'room_is_not_creating',
					code: 40065,
					details: 'Twilio token is missing',
				});
				return;
			}

			try {
				const newRoomSessionId = v4();
				const newSessionId = session?.sessionId ? session?.sessionId : v4();

				updatePersistData('session', {
					roomSessionId: newRoomSessionId,
					sessionId: newSessionId,
					sessionStatus: 'Attending'
				});
				let room;
				try {
					if (window.mereos?.roomInstance) {
						try {
							detachAllTrackStoppedListeners();
							await stopRoomMediaAndDisconnect(window.mereos.roomInstance);
						} catch (disconnectError) {
							logger.error('Failed to disconnect stale room before new session:', disconnectError);
						}
						window.mereos.roomInstance = null;
					}
					window.mereos.pendingSessionStart = false;

					room = await TwilioVideo.connect(persistedSession.twilioToken, twilioOptions);
					registerTwilioRoom(room);
					window.mereos.roomInstance = room;
				} catch (error) {
					const isPermissionError = error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError';
					if (isPermissionError) {
						const permissionType = await resolveStartPermissionType(error);
						await showMediaPermissionError(permissionType);
						return;
					}

					await releaseAllMediaStreams();
					if (error.code) {
						logger.error('Twilio error code:', error.code);
					}
					if (error.message) {
						logger.error('Twilio error message:', error.message);
					}
					registerEvent({ eventType: 'success', notify: false, eventName: 'room_is_not_creating' });
					sentryExceptioMessage(error, { type: 'error', message: 'Twilio room is not creating' });
					window.mereos.recordingStart = false;
					invokeStartSessionCallback({
						type: 'error',
						message: 'room_is_not_creating',
						code: 40065,
					});
					// Must return here — previously execution continued with room === undefined.
					return;
				}
				updatePersistData('session', {
					room_id: room?.sid
				});

				const needsVideo = findConfigs(['record_video'], secureFeatures?.entities).length > 0;
				const needsAudio = findConfigs(['record_audio'], secureFeatures?.entities).length > 0;
				const pauseAndResumeEnabled = findConfigs(['pause_and_resume'], secureFeatures?.entities).length > 0;

				if (needsVideo) {
					try {
						const { publication, localVideoTrack, canvasStream } = pauseAndResumeEnabled
							? await publishCanvasVideoTrack(room)
							: await publishIndependentVideoTrack(room);
						const twilioStream = canvasStream || new MediaStream([localVideoTrack.mediaStreamTrack]);

						if (secureFeatures?.entities?.filter(entity => aiEventsFeatures.includes(entity.key))?.length) {
							const aiResult = await startAIWebcam(room, twilioStream);
							if (aiResult?.success === false) {
								// startAIWebcam already sent 40061. Disconnect so Twilio doesn't keep
								// recording a session the backend never hears about.
								await teardownFailedSessionStart({ keepScreenShare: true });
								// Without this the candidate saw nothing and didn't know to retry.
								showToast('error', aiResult.isAiModelLoadError ? 'ai_model_failed_to_load' : 'failed_to_start_ai_webcam');
								return;
							}
						} else {
							await setupWebcam(twilioStream);
						}

						cameraRecordings = [
							...(session?.user_video_name || []),
							publication.trackSid,
						];

						updatePersistData('session', {
							user_video_name: cameraRecordings || [],
						});
					} catch (error) {
						const permissionType = await resolveStartPermissionType(error, 'camera');
						await showMediaPermissionError(permissionType);
						return;
					}
				}

				if (needsAudio) {
					try {
						const { publication } = await publishIndependentAudioTrack(room);
						audioRecordings = [
							...(session?.user_audio_name || []),
							publication.trackSid,
						];
						updatePersistData('session', { user_audio_name: audioRecordings, room_id: room?.sid });
					} catch (error) {
						if (hasActiveVideoTrack(room)) {
							window.mereos.pendingSessionStart = true;
							await showMediaPermissionError('microphone');
						} else {
							const permissionType = await resolveStartPermissionType(error, 'microphone');
							await showMediaPermissionError(permissionType);
						}
						return;
					}
				}

				if (session?.screenRecordingStream && findConfigs(['record_screen'], secureFeatures?.entities).length) {
					if (window.mereos?.newStream?.getTracks()[0]) {
						if (pauseAndResumeEnabled) {
							let publication;
							try {
								({ publication } = await publishCanvasScreenTrack(room, window.mereos.newStream));
							} catch (screenError) {
								if (screenError?.message !== SCREEN_CAPTURE_NOT_READY) throw screenError;
								invokeStartSessionCallback({
									type: 'error',
									message: 'please_share_your_screen',
									code: 40011
								});
								window.mereos.precheckCompleted = false;
								window.mereos.recordingStart = false;
								return;
							}
							window.mereos.screenTrackPublished = publication;
						} else {
							screenTrack = new TwilioVideo.LocalVideoTrack(window?.mereos?.newStream?.getTracks()[0], {
								name: `screen-share-${v4()}`
							});
							window.mereos.screenTrackPublished = await room.localParticipant.publishTrack(screenTrack);
						}
						screenRecordings = [...(session?.screen_sharing_video_name || []), window.mereos.screenTrackPublished.trackSid];
						updatePersistData('session', { screen_sharing_video_name: screenRecordings });
					} else {
						await registerEvent({
							eventType: 'error',
							notify: false,
							eventName: 'screen_recording_not_started',
						});
						if (window.mereos.startRecordingCallBack) {
							invokeStartSessionCallback({
								type: 'error',
								message: 'please_share_your_screen',
								code: 40011
							});
						}
						window.mereos.precheckCompleted = false;
						window.mereos.recordingStart = false;
						return;
					}
				}

				if (window.mereos.socket && window.mereos.socket.readyState === WebSocket.OPEN) {
					window.mereos.socket.send(JSON.stringify({ event: 'startRecording', data: 'Web video recording started' }));
				}

				attachRoomLifecycleHandlers(room, secureFeatures, pauseAndResumeEnabled);

			} catch (error) {
				logger.error('error in startRecording', error);
				const isPermissionError = error?.name === 'NotAllowedError' || error?.name === 'PermissionDeniedError';
				if (isPermissionError) {
					const permissionType = await resolveStartPermissionType(error);
					await showMediaPermissionError(permissionType);
					return;
				}

				await releaseAllMediaStreams();
				updatePersistData('session', {
					sessionStatus: 'Terminated'
				});
				registerEvent({ eventType: 'success', notify: false, eventName: 'camera_or_microphone_permission_is_denied' });
				sentryExceptioMessage(error, { type: 'error', message: 'Camera or microphone permission is denied' });
				window.mereos.recordingStart = false;
				invokeStartSessionCallback({
					type: 'error',
					message: 'error_in_starting_the_session',
					code: 40004,
					details: error,
				});
				return;
			}
		} else {
			updatePersistData('session', {
				sessionStatus: 'Attending'
			});
		}

		const lostDuringStart = await findDeviceLostDuringStart(window.mereos.roomInstance, secureFeatures);
		if (lostDuringStart) {
			await handleDeviceLostDuringStart(window.mereos.roomInstance, lostDuringStart);
			return;
		}

		try {
			const updatedSession = convertDataIntoParse('session');
			const resp = await addSectionSessionRecord(updatedSession, candidateInviteAssessmentSection);
			if (!resp) {
				throw new Error('Failed to save session information');
			}
			await finalizeSuccessfulSessionStart(updatedSession);
		} catch (error) {
			logger.error('Error saving candidate session on start:', error);
			await abortFailedSessionStart(error);
			return;
		}
	} catch (error) {
		logger.error('Unhandled error in startRecording:', error);
		await releaseAllMediaStreams();
		window.mereos.recordingStart = false;
		sentryExceptioMessage(error, { type: 'error', message: 'Unhandled error in startRecording' });
		invokeStartSessionCallback({
			type: 'error',
			message: 'error_in_starting_the_session',
			code: 40004,
			details: error,
		});
	}
};

let recordingStartInFlight = null;

export const startRecording = async () => {
	if (recordingStartInFlight) {
		return recordingStartInFlight;
	}

	recordingStartInFlight = startRecordingInternal().finally(() => {
		recordingStartInFlight = null;
	});

	return recordingStartInFlight;
};

export const waitForActiveRecordingStart = async () => {
	if (recordingStartInFlight) {
		await recordingStartInFlight.catch(() => {});
	}
};

const PREDICTION = ['cell phone', 'book', 'laptop'];

const updatePauseResumeUI = (isPaused) => {
	const container = window.mereos?.shadowRoot;
	if (!container) return;

	const badge = container.querySelector('#user-video-header .recording-badge-container-header');
	const badgeText = badge?.querySelector('.recording-text');
	if (badge && badgeText) {
		badge.classList.toggle('recording-badge-container-header--paused', isPaused);
		badgeText.textContent = i18next.t(isPaused ? 'recording_paused' : 'recording');
	}

	const button = container.querySelector('#pause-resume-btn');
	if (button) {
		const isStandalone = button.classList.contains('pause-resume-btn--standalone');
		button.textContent = isStandalone
			? i18next.t(isPaused ? 'resume_recording' : 'pause_recording')
			: i18next.t(isPaused ? 'resume' : 'pause');
	}
};

const setupStandalonePauseResumeButton = () => {
	const container = window.mereos?.shadowRoot;
	if (!container || container.getElementById('pause-resume-btn')) return;

	const button = document.createElement('button');
	button.id = 'pause-resume-btn';
	button.className = 'pause-resume-btn pause-resume-btn--standalone';
	button.textContent = i18next.t(isRecordingPaused ? 'resume_recording' : 'pause_recording');

	button.addEventListener('click', (e) => {
		e.stopPropagation();
		if (isRecordingPaused) {
			resumeRecording();
		} else {
			pauseRecording();
		}
	});

	container.appendChild(button);
};

const removeStandalonePauseResumeButton = () => {
	const button = window.mereos?.shadowRoot?.querySelector('#pause-resume-btn.pause-resume-btn--standalone');
	if (button) button.remove();
};

const showPauseModal = () => {
	const container = window.mereos?.shadowRoot || document.body;
	if (container.querySelector?.('#pauseRecordingModal') || document.getElementById('pauseRecordingModal')) {
		return;
	}

	const modalDiv = document.createElement('div');
	modalDiv.id = 'pauseRecordingModal';
	modalDiv.className = 'pause-modal-overlay';
	modalDiv.innerHTML = `
		<div class="pause-modal">
			<div class="pause-modal-icon">⏸</div>
			<h3 class="pause-modal-title">${i18next.t('recording_paused')}</h3>
			<p class="pause-modal-message">${i18next.t('recording_paused_modal_message')}</p>
			<button class="orange-filled-btn pause-modal-button" type="button" id="resumeRecordingBtn">
				${i18next.t('resume_recording')}
			</button>
		</div>
	`;

	try {
		container.appendChild(modalDiv);
	} catch (error) {
		document.body.appendChild(modalDiv);
	}

	const resumeBtn = modalDiv.querySelector('#resumeRecordingBtn');
	if (resumeBtn) {
		resumeBtn.addEventListener('click', () => {
			resumeBtn.disabled = true;
			resumeRecording();
		});
	}
};

const hidePauseModal = () => {
	const modal = window.mereos?.shadowRoot?.getElementById('pauseRecordingModal')
		|| document.getElementById('pauseRecordingModal');
	if (modal) modal.remove();
};

const pauseRecording = async () => {
	if (isPauseResumeBusy) return;
	const room = window.mereos?.roomInstance;
	const canPause = window.mereos?.pauseCanvasState || window.mereos?.pauseScreenCanvasState;
	if (!room || !canPause || isRecordingPaused) return;

	isPauseResumeBusy = true;
	try {
		isRecordingPaused = true;
		room.localParticipant.audioTracks.forEach(({ track }) => {
			if (!track || track.name?.includes('screen-share')) return;
			track.disable();
		});
		updatePauseResumeUI(true);
		showPauseModal();
		setCameraBadgeVisibility(false);
		registerEvent({ eventType: 'success', notify: false, eventName: 'recording_paused' });
	} catch (error) {
		isRecordingPaused = false;
		hidePauseModal();
		setCameraBadgeVisibility(true);
		sentryExceptioMessage(error, { type: 'error', message: 'Failed to pause recording' });
		registerEvent({ eventType: 'error', notify: false, eventName: 'recording_pause_failed', sentryError: true });
		showToast('error', 'recording_pause_failed');
	} finally {
		isPauseResumeBusy = false;
	}
};

const resumeRecording = async () => {
	if (isPauseResumeBusy) return;
	const room = window.mereos?.roomInstance;
	const canPause = window.mereos?.pauseCanvasState || window.mereos?.pauseScreenCanvasState;
	if (!room || !canPause || !isRecordingPaused) return;

	isPauseResumeBusy = true;
	try {
		isRecordingPaused = false;
		room.localParticipant.audioTracks.forEach(({ track }) => {
			if (!track || track.name?.includes('screen-share')) return;
			track.enable();
		});
		updatePauseResumeUI(false);
		hidePauseModal();
		setCameraBadgeVisibility(true);
		registerEvent({ eventType: 'success', notify: false, eventName: 'recording_resumed' });
	} catch (error) {
		isRecordingPaused = true;
		setCameraBadgeVisibility(false);
		sentryExceptioMessage(error, { type: 'error', message: 'Failed to resume recording' });
		registerEvent({ eventType: 'error', notify: false, eventName: 'recording_resume_failed', sentryError: true });
		showToast('error', 'recording_resume_failed');
	} finally {
		isPauseResumeBusy = false;
	}
};

const setupWebcam = async (mediaStream) => {
	return new Promise((resolve, reject) => {
		try {
			const secureFeatures = getSecureFeatures();
			if (!i18next.isInitialized) {
				initializeI18next();
			}

			const cameraViewEnabled = findConfigs(['camera_view'], secureFeatures?.entities)?.length > 0;
			const pauseAndResumeEnabled = findConfigs(['pause_and_resume'], secureFeatures?.entities)?.length > 0;

			if (!cameraViewEnabled && pauseAndResumeEnabled) {
				setupStandalonePauseResumeButton();
			} else {
				removeStandalonePauseResumeButton();
			}

			let webcamContainer = window.mereos.shadowRoot.querySelector('#webcam-container');
			if (!webcamContainer) {
				webcamContainer = document.createElement('div');
				webcamContainer.id = 'webcam-container';
				webcamContainer.className = 'user-videos-remote';
				Object.assign(webcamContainer.style, {
					position: 'fixed',
					top: '20px',
					left: '20px'
				});
				if (cameraViewEnabled) {
					window.mereos.shadowRoot.appendChild(webcamContainer);
				}
			}

			const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');

			let videoHeaderContainer = webcamContainer.querySelector('#user-video-header');
			if (!videoHeaderContainer) {
				videoHeaderContainer = document.createElement('div');
				videoHeaderContainer.className = 'user-video-header';
				videoHeaderContainer.id = 'user-video-header';

				const videoHeading = document.createElement('p');
				videoHeading.className = 'recording-heading';
				videoHeading.textContent = candidateInviteAssessmentSection?.candidate?.name || '';

				const recordingIcon = document.createElement('div');
				recordingIcon.className = 'recording-badge-container-header';
				recordingIcon.innerHTML = `
					<img
						class='ivsf-recording-dot'
						src="${ASSET_URL}/white-dot.svg"
						alt='white-dot'
					/>
					<p class='recording-text'>${i18next.t('recording')}</p>
				`;

				videoHeaderContainer.appendChild(videoHeading);
				videoHeaderContainer.appendChild(recordingIcon);
				webcamContainer.appendChild(videoHeaderContainer);
			}

			const remoteVideoRef = document.createElement('div');
			remoteVideoRef.classList.add('remote-video');
			remoteVideoRef.id = 'remote-video';

			let currentWidth = 200;
			const MIN_WIDTH = 200;
			const MAX_WIDTH = 600;
			const ZOOM_STEP = 64;

			let mediaWrapper = webcamContainer.querySelector('#user-video-element');
			if (!mediaWrapper) {
				mediaWrapper = document.createElement('div');
				mediaWrapper.id = 'user-video-element';
				Object.assign(mediaWrapper.style, {
					position: 'relative',
					width: '100%',
					height: 'auto',
					overflow: 'hidden'
				});
				webcamContainer.appendChild(mediaWrapper);
			} else {
				mediaWrapper.innerHTML = '';
				mediaWrapper.style.display = 'block';
			}

			const videoElement = document.createElement('video');
			videoElement.autoplay = true;
			videoElement.muted = true;
			videoElement.playsInline = true;
			videoElement.srcObject = mediaStream;
			Object.assign(videoElement.style, {
				display: 'block',
				width: '100%',
				height: 'auto',
				maxWidth: '100%'
			});

			const canvas = document.createElement('canvas');
			canvas.id = 'canvas';
			Object.assign(canvas.style, {
				position: 'absolute',
				top: '0',
				left: '0',
				width: '100%',
				height: '100%'
			});

			mediaWrapper.appendChild(videoElement);
			attachVideoSkeleton(videoElement);

			videoElement.play().catch((error) => logger.error('setupWebcam: video.play() failed', error));
			if (secureFeatures?.entities?.filter(entity => aiEventsFeatures.includes(entity.key))?.length) {
				mediaWrapper.appendChild(canvas);
			}

			let videoFooterContainer = webcamContainer.querySelector('#user-video-footer');
			if (!videoFooterContainer && cameraViewEnabled) {
				videoFooterContainer = document.createElement('div');
				videoFooterContainer.className = 'user-view-footer';
				videoFooterContainer.id = 'user-video-footer';

				const zoomOutBtn = document.createElement('button');
				zoomOutBtn.className = 'zoom-btns';
				zoomOutBtn.textContent = '−';

				const zoomInBtn = document.createElement('button');
				zoomInBtn.className = 'zoom-btns';
				zoomInBtn.textContent = '+';

				const setCameraBoxWidth = (width) => {
					currentWidth = Math.min(Math.max(width, MIN_WIDTH), MAX_WIDTH);
					webcamContainer.style.width = `${currentWidth}px`;
				};

				zoomInBtn.addEventListener('click', (e) => {
					e.stopPropagation();
					setCameraBoxWidth(currentWidth + ZOOM_STEP);
				});

				zoomOutBtn.addEventListener('click', (e) => {
					e.stopPropagation();
					setCameraBoxWidth(currentWidth - ZOOM_STEP);
				});

				videoFooterContainer.appendChild(zoomOutBtn);

				if (pauseAndResumeEnabled) {
					const pauseResumeBtn = document.createElement('button');
					pauseResumeBtn.id = 'pause-resume-btn';
					pauseResumeBtn.className = 'pause-resume-btn';
					pauseResumeBtn.textContent = i18next.t(isRecordingPaused ? 'resume' : 'pause');

					pauseResumeBtn.addEventListener('click', (e) => {
						e.stopPropagation();
						if (isRecordingPaused) {
							resumeRecording();
						} else {
							pauseRecording();
						}
					});

					videoFooterContainer.appendChild(pauseResumeBtn);
				}

				videoFooterContainer.appendChild(zoomInBtn);
				webcamContainer.appendChild(videoFooterContainer);
			}

			videoElement.addEventListener('loadedmetadata', () => {
				canvas.width = videoElement.videoWidth;
				canvas.height = videoElement.videoHeight;
			});

			let isDragging = false;
			let startX, startY;
			let initialX, initialY;

			Object.assign(webcamContainer.style, {
				position: 'fixed',
				top: '20px',
				left: '20px',
				zIndex: '9999',
				cursor: 'move',
				transition: 'width 0.3s ease, height 0.3s ease',
				width: `${currentWidth}px`,
				height: 'auto'
			});

			const handleMouseDown = (e) => {
				if (e.target.classList.contains('zoom-btns') || e.target.classList.contains('pause-resume-btn')) {
					return;
				}

				isDragging = true;
				webcamContainer.style.cursor = 'grabbing';

				startX = e.clientX;
				startY = e.clientY;

				const rect = webcamContainer.getBoundingClientRect();
				initialX = rect.left;
				initialY = rect.top;

				e.preventDefault();
				e.stopPropagation();
			};

			const handleMouseMove = (e) => {
				if (!isDragging) return;

				const dx = e.clientX - startX;
				const dy = e.clientY - startY;

				const newX = initialX + dx;
				const newY = initialY + dy;

				webcamContainer.style.left = `${newX}px`;
				webcamContainer.style.top = `${newY}px`;
				webcamContainer.style.right = 'auto';

				e.preventDefault();
				e.stopPropagation();
			};

			const handleMouseUp = () => {
				isDragging = false;
				webcamContainer.style.cursor = 'move';
			};

			// The container is reused on every camera restore; drop the previous drag listeners
			// so they don't pile up on document.
			webcamContainer.cleanupDrag?.();
			webcamContainer.addEventListener('mousedown', handleMouseDown);
			document.addEventListener('mousemove', handleMouseMove);
			document.addEventListener('mouseup', handleMouseUp);

			const cleanupDrag = () => {
				webcamContainer.removeEventListener('mousedown', handleMouseDown);
				document.removeEventListener('mousemove', handleMouseMove);
				document.removeEventListener('mouseup', handleMouseUp);
				webcamContainer.cleanupDrag = null;
			};
			webcamContainer.cleanupDrag = cleanupDrag;

			resolve({
				videoElement,
				canvas,
				cleanupDrag
			});
		} catch (e) {
			reject(e);
		}
	});
};

const handleVideoResize = (predictions, context) => {
	predictions.forEach(prediction => {
		if (PREDICTION.includes(prediction.class) || prediction.class === 'person') {
			const [x, y, width, height] = prediction.bbox;
			context.beginPath();
			context.rect(x, y, width, height);
			context.lineWidth = 2;
			context.strokeStyle = 'red';
			context.fillStyle = 'red';
			context.stroke();
			context.font = '16px Arial';
			context.fillText(`${prediction.class}`, x, y > 10 ? y - 5 : 10);
		}
	});
};

const stopAiProcessingLoop = () => {
	if (window.mereos.aiProcessingInterval) {
		clearInterval(window.mereos.aiProcessingInterval);
		window.mereos.aiProcessingInterval = null;
	}
	if (window.mereos.aiProcessingVideo) {
		window.mereos.aiProcessingVideo.pause?.();
		window.mereos.aiProcessingVideo.srcObject = null;
		window.mereos.aiProcessingVideo = null;
	}
};

const findAiCameraTrack = (room, mediaStream) => {
	const isLive = (track) => track?.readyState === 'live';
	const givenTrack = mediaStream?.getVideoTracks?.()[0];
	if (isLive(givenTrack)) return givenTrack;

	return Array.from(room?.localParticipant?.videoTracks?.values() || [])
		.map(({ track }) => track)
		.filter((track) => track && !track.name?.includes('screen-share') && isLive(track.mediaStreamTrack))
		.pop()?.mediaStreamTrack || null;
};

const startAIWebcam = async (room, mediaStream) => {
	try {
		const secureFeatures = getSecureFeatures();
		const multiplePeopleFeature = findConfigs(['multiple_people_detection'], secureFeatures?.entities).length > 0;
		const personMissingFeature = findConfigs(['person_missing'], secureFeatures?.entities).length > 0;
		const objectDetectionFeature = findConfigs(['object_detection'], secureFeatures?.entities).length > 0;

		// One retry, like Pre-validation: a dropped download of the model files is usually transient.
		let net;
		try {
			net = await loadAiModel().catch(() => loadAiModel());
		} catch (modelError) {
			modelError.isAiModelLoadError = true;
			throw modelError;
		}

		const cameraTrack = findAiCameraTrack(room, mediaStream);
		if (!cameraTrack) {
			throw new Error('No live camera track available for AI detection');
		}

		stopAiProcessingLoop();

		const { canvas } = await setupWebcam(mediaStream, window.mereos.shadowRoot);
		const context = canvas.getContext('2d');

		const processingVideo = document.createElement('video');
		processingVideo.style.display = 'none';
		processingVideo.srcObject = new MediaStream([cameraTrack]);
		processingVideo.autoplay = true;
		processingVideo.playsInline = true;
		window.mereos.aiProcessingVideo = processingVideo;

		processingVideo.play().catch((error) => logger.error('startAIWebcam: video.play() failed', error));

		// If the camera dies before its first frame, metadata never loads; without a timeout the
		// whole start (and every Reconnect click waiting on it) hangs forever.
		await new Promise((resolve, reject) => {
			const applySize = () => {
				clearTimeout(timer);
				processingVideo.width = processingVideo.videoWidth;
				processingVideo.height = processingVideo.videoHeight;
				resolve();
			};
			const timer = setTimeout(() => {
				processingVideo.onloadedmetadata = null;
				reject(new Error('AI camera video did not load'));
			}, AI_VIDEO_LOAD_TIMEOUT_MS);
			if (processingVideo.readyState >= 1) {
				applySize();
			} else {
				processingVideo.onloadedmetadata = applySize;
			}
		});

		const session = convertDataIntoParse('session');
		// Counted from the clock, not interval ticks: timers slow down in background tabs, which
		// made violation start/end times drift.
		const baseSeconds = (session?.quizStartTime ? parseInt((getTimeInSeconds({ isUTC: true }) - session?.quizStartTime) / 1000) : 0) + 1;
		const loopStartedAt = Date.now();
		let seconds = baseSeconds;
		const activeViolations = {
			multiple_people: null,
			person_missing: null,
			object_detected: null
		};

		let isDetecting = false;
		window.mereos.aiProcessingInterval = setInterval(async () => {
			seconds = baseSeconds + 1 + Math.floor((Date.now() - loopStartedAt) / 1000);
			if (isDetecting) return;
			isDetecting = true;
			try {
				if (processingVideo.readyState !== 4) return;
				if (isRecordingPaused) return;

				const predictions = await net.detect(processingVideo, AI_MAX_DETECTIONS, AI_MIN_SCORE);

				context.clearRect(0, 0, canvas.width, canvas.height);

				if (multiplePeopleFeature || personMissingFeature || objectDetectionFeature) {
					handleVideoResize(predictions, context, canvas);
				}

				let log = {}, person = {}, multiplePersonFound = false;
				let detectedObjects = new Set();

				predictions.forEach(prediction => {
					if (prediction.class === 'person' && (personMissingFeature || multiplePeopleFeature)) {
						if (person?.class && multiplePeopleFeature) {
							if (!multiplePersonFound) {
								log = { ...log, 'multiple_people': (log['multiple_people'] || 0) + 1 };
								multiplePersonFound = true;
							}
						} else {
							person = prediction;
						}
					}
					else if (objectDetectionFeature && PREDICTION.includes(prediction.class)) {
						log = { ...log, ['object_detected']: (log['object_detected'] || 0) + 1 };
						detectedObjects.add(prediction.class);
					}
				});

				if (personMissingFeature && !person.class) {
					log = { ...log, 'person_missing': (log['person_missing'] || 0) + 1 };
				}

				const featuresToCheck = [];
				if (personMissingFeature) featuresToCheck.push('person_missing');
				if (objectDetectionFeature) featuresToCheck.push('object_detected');
				if (multiplePeopleFeature) featuresToCheck.push('multiple_people');

				featuresToCheck.forEach(key => {
					if (log[key]) {
						if (!activeViolations[key]) {
							activeViolations[key] = {
								start_time: seconds,
								time_span: 1,
								...(key === 'object_detected' && detectedObjects.size > 0 ? { detected_objects: Array.from(detectedObjects) } : {})
							};
							aiEvents.push({ ...activeViolations[key], [key]: log[key] });
						}
						else {
							activeViolations[key].time_span = seconds - activeViolations[key].start_time + 1;
							if (key === 'object_detected' && detectedObjects.size > 0) {
								const existingObjects = new Set(activeViolations[key].detected_objects || []);
								detectedObjects.forEach(obj => existingObjects.add(obj));
								activeViolations[key].detected_objects = Array.from(existingObjects);
							}
						}

						// >= rather than ===: with clock-based spans a slow tick can skip past 10.
						if (activeViolations[key].time_span >= 10 && !activeViolations[key].longNotified) {
							activeViolations[key].longNotified = true;
							let message = '';
							if (key === 'person_missing') {
								message = 'no_person_detected_for_more_than_10_seconds';
							} else if (key === 'object_detected') {
								message = 'unauthorized_object_detected_for_more_than_10_seconds';
							} else if (key === 'multiple_people') {
								message = 'multiple_people_detected_for_more_than_10_seconds';
							}
							showToast('error', message);
							if (window.mereos.startRecordingCallBack) {
								window.mereos.startRecordingCallBack({
									type: 'error',
									message: message,
									code: 40059,
									detail: activeViolations[key].time_span
								});
							}
						}
					}
					else if (activeViolations[key]) {
						const violation = activeViolations[key];

						if (violation.time_span >= 2) {
							const data = {
								eventType: 'success',
								notify: true,
								eventName: key,
								eventValue: violation?.detected_objects?.length > 0 ? violation?.detected_objects[0]?.replace(/\s+/g, '_') : key,
								startTime: violation.start_time,
								endTime: violation.start_time + violation.time_span
							};
							registerAIEvent(data);
							if (window.mereos.startRecordingCallBack) {
								window.mereos.startRecordingCallBack({
									type: 'error',
									message: key,
									code: 40060,
									detail: violation.start_time + violation.time_span
								});
							}
							checkForceClosureViolation();
						}

						activeViolations[key] = null;
					}
				});
			} catch (error) {
				sentryExceptioMessage(error, { type: 'error', message: 'Error in AI processing' });
				logger.error('Error in AI processing:', error);
			} finally {
				isDetecting = false;
			}
		}, 1000);

		return { success: true, message: 'AI webcam started successfully' };
	} catch (error) {
		sentryExceptioMessage(error, { type: 'error', message: 'Failed to start AI webcam' });
		logger.error('Failed to start AI webcam:', error);
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'failed_to_start_ai_webcam',
				code: 40061,
			});
		}
		stopAiProcessingLoop();

		return {
			success: false,
			message: 'Failed to start AI webcam',
			error: error.message,
			isAiModelLoadError: Boolean(error?.isAiModelLoadError),
		};
	}
};

export const cleanupLocalVideo = () => {
	if (window.mereos.shadowRoot) {
		const webcamContainer = window.mereos.shadowRoot.querySelector('#webcam-container');
		const webVideoContainer = window.mereos.shadowRoot.querySelector('#user-video-header');
		const imgContainer = document.querySelector('#chat-icon-wrapper');

		if (imgContainer) {
			imgContainer.remove();
		}
		if (webVideoContainer) {
			webVideoContainer.remove();
		}

		if (webcamContainer) {
			const videoElement = webcamContainer.querySelector('video');
			if (videoElement) {
				videoElement.pause();
				if (videoElement.srcObject?.getTracks) {
					videoElement.srcObject.getTracks().forEach(track => track.stop());
				}
				videoElement.srcObject = null;
			}

			const canvas = webcamContainer.querySelector('canvas');
			if (canvas) {
				canvas.remove();
			}

			webcamContainer.cleanupDrag?.();
			webcamContainer.remove();
		}

		removeStandalonePauseResumeButton();
	}
};

export function VideoChat(room) {
	const secureFeatures = getSecureFeatures();

	// A mobile reconnect calls VideoChat again; drop the previous connection's boxes first.
	window.mereos.shadowRoot?.querySelectorAll('#local-video, #remote-video').forEach((element) => element.remove());

	let currentWidth = 200;
	const aspectRatio = 142 / 180;
	const initialHeight = Math.round(currentWidth * aspectRatio);

	let webcamContainer = window.mereos.shadowRoot.querySelector('#webcam-container');
	let videoHeaderContainer = window.mereos.shadowRoot.querySelector('#user-video-header');

	if (!webcamContainer) {
		webcamContainer = document.createElement('div');
		webcamContainer.id = 'webcam-container';
		webcamContainer.className = 'user-videos-remote';

		if (findConfigs(['camera_view'], secureFeatures?.entities)?.length) {
			window.mereos.shadowRoot.appendChild(webcamContainer);
		}

		Object.assign(webcamContainer.style, {
			position: 'fixed',
			top: '20px',
			left: '20px',
			zIndex: '9999',
			cursor: 'move',
			transition: 'width 0.3s ease, height 0.3s ease',
			width: `${currentWidth}px`,
			height: 'auto'
		});

		let isDragging = false;
		let startX, startY;
		let initialX, initialY;

		const handleMouseDown = (e) => {
			if (e.target.classList.contains('zoom-btns')) {
				return;
			}

			isDragging = true;
			webcamContainer.style.cursor = 'grabbing';

			startX = e.clientX;
			startY = e.clientY;

			const rect = webcamContainer.getBoundingClientRect();
			initialX = rect.left;
			initialY = rect.top;

			e.preventDefault();
			e.stopPropagation();
		};

		const handleMouseMove = (e) => {
			if (!isDragging) return;

			const dx = e.clientX - startX;
			const dy = e.clientY - startY;

			const newX = initialX + dx;
			const newY = initialY + dy;

			webcamContainer.style.left = `${newX}px`;
			webcamContainer.style.top = `${newY}px`;
			webcamContainer.style.right = 'auto';

			e.preventDefault();
			e.stopPropagation();
		};

		const handleMouseUp = () => {
			isDragging = false;
			webcamContainer.style.cursor = 'move';
		};

		webcamContainer.addEventListener('mousedown', handleMouseDown);
		document.addEventListener('mousemove', handleMouseMove);
		document.addEventListener('mouseup', handleMouseUp);

		webcamContainer.cleanupDrag = () => {
			webcamContainer.removeEventListener('mousedown', handleMouseDown);
			document.removeEventListener('mousemove', handleMouseMove);
			document.removeEventListener('mouseup', handleMouseUp);
		};
	}

	if (!videoHeaderContainer) {
		const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');

		videoHeaderContainer = document.createElement('div');
		videoHeaderContainer.className = 'user-video-header';
		videoHeaderContainer.id = 'user-video-header';

		const videoHeading = document.createElement('p');
		videoHeading.className = 'recording-heading';
		videoHeading.textContent = candidateInviteAssessmentSection?.candidate?.name || '';

		const recordingIcon = document.createElement('div');
		recordingIcon.className = 'recording-badge-container-header';
		recordingIcon.innerHTML = `
            <img
                    class='ivsf-recording-dot'
                    src="${ASSET_URL}/white-dot.svg"
                    alt='white-dot'
            ></img>
            <p class='recording-text'>${i18next.t('recording')}</p>
        `;

		videoHeaderContainer.appendChild(videoHeading);
		videoHeaderContainer.appendChild(recordingIcon);
		webcamContainer.appendChild(videoHeaderContainer);
	}

	let userVideoElement = window.mereos.shadowRoot.querySelector('#user-video-element');
	if (!userVideoElement) {
		userVideoElement = document.createElement('div');
		userVideoElement.id = 'user-video-element';
		Object.assign(userVideoElement.style, {
			position: 'relative',
			marginLeft: 'auto',
			marginRight: 'auto',
			width: `${currentWidth}px`,
			height: `${initialHeight}px`,
			objectFit: 'cover',
			transition: 'width 0.3s ease, height 0.3s ease'
		});
		webcamContainer.appendChild(userVideoElement);
	}

	const localVideoRef = document.createElement('div');
	localVideoRef.classList.add('local-video');
	localVideoRef.id = 'local-video';
	Object.assign(localVideoRef.style, {
		width: '100%',
		height: '100%'
	});
	userVideoElement.appendChild(localVideoRef);

	let videoFooterContainer = window.mereos.shadowRoot.querySelector('#user-video-footer');

	const remoteVideoRef = document.createElement('div');
	remoteVideoRef.classList.add('remote-video');
	remoteVideoRef.id = 'remote-video';
	Object.assign(remoteVideoRef.style, {
		position: 'relative',
		marginLeft: 'auto',
		marginRight: 'auto',
		width: `${currentWidth}px`,
		height: `${initialHeight}px`,
		marginTop: '8px',
		overflow: 'hidden',
		transition: 'width 0.3s ease, height 0.3s ease',
		background: '#000'
	});

	if (videoFooterContainer) {
		webcamContainer.insertBefore(remoteVideoRef, videoFooterContainer);
	} else {
		webcamContainer.appendChild(remoteVideoRef);
	}

	function attachTrack(track, container) {
		if (container && track && track.kind === 'video') {
			try {
				const attachedElement = track?.attach();
				if (attachedElement) {
					attachedElement.classList.add('video-attached');

					const isRemoteVideo = container.id === 'remote-video';

					if (isRemoteVideo) {
						Object.assign(attachedElement.style, {
							width: '100%',
							height: '100%',
							objectFit: 'cover',
							display: 'block'
						});
					} else {
						Object.assign(attachedElement.style, {
							position: 'absolute',
							top: '0',
							left: '0',
							width: '100%',
							height: '100%',
							objectFit: 'cover'
						});
					}

					container.appendChild(attachedElement);
				}
			} catch (error) {
				sentryExceptioMessage(error, { type: 'error', message: 'Error attaching video track' });
				if (window.mereos.startRecordingCallBack) {
					window.mereos.startRecordingCallBack({
						type: 'error',
						message: 'error_attaching_video_track',
						code: 40062,
					});
				}
				logger.error('Error attaching video track:', error);
			}
		} else {
			logger.error('Track is not a video track or container is missing', { track, container });
		}
	}

	function detachTrack(track) {
		if (track && track.detach) {
			track.detach().forEach(element => element.remove());
		}
	}

	function handleParticipant(participant) {
		participant.tracks.forEach(publication => {
			if (publication.isSubscribed && publication.track.kind === 'video') {
				attachTrack(publication.track, remoteVideoRef);
			}
		});

		participant.on('trackSubscribed', (track) => {
			// Read storage now, not the copy from when VideoChat ran, or a second track overwrites the first id.
			const latestSession = convertDataIntoParse('session');
			if (track.kind === 'video') {
				attachTrack(track, remoteVideoRef);
				updatePersistData('session', {
					mobileRecordings: [
						...(latestSession?.mobileRecordings || []),
						track.sid
					],
				});
			}

			if (track.kind === 'audio') {
				updatePersistData('session', {
					mobileAudios: [
						...(latestSession?.mobileAudios || []),
						track.sid
					],
				});
			}
		});

		participant.on('trackUnsubscribed', (track) => {
			detachTrack(track);
		});
	}

	function connectToRoom() {
		try {
			room.localParticipant.videoTracks.forEach(publication => {
				if (publication.track && publication.track.kind === 'video') {
					attachTrack(publication.track, localVideoRef);
				}
			});

			room.participants.forEach(participant => {
				handleParticipant(participant);
			});

			// The phone's connection is retrying. Only warn: releasing media here used to disconnect
			// the laptop's room too and end the whole recording over a short phone blip. A phone that
			// is really gone is handled by the socket 'violation' message.
			room.on('participantReconnecting', () => {
				showToast('error', findConfigs(['mobile_proctoring'], secureFeatures?.entities).length > 0
					? 'mobile_phone_disconnected'
					: 'internet_connection_not_working');
				registerEvent({ eventType: 'error', notify: false, eventName: 'mobile_participant_reconnecting', eventValue: getDateTime() });
				if (window.mereos.startRecordingCallBack) {
					window.mereos.startRecordingCallBack({
						type: 'error',
						code: 40015,
						message: 'mobile_internet_connection_disconnected'
					});
				}
			});

			room.on('participantReconnected', () => {
				registerEvent({ eventType: 'success', notify: false, eventName: 'mobile_participant_reconnected', eventValue: getDateTime() });
			});

			room.on('participantConnected', (participant) => {
				handleParticipant(participant);
			});

			room.on('participantDisconnected', participant => {
				participant.tracks.forEach(publication => {
					if (publication.track) {
						detachTrack(publication.track);
					}
				});
			});
		} catch (error) {
			void releaseAllMediaStreams();
			sentryExceptioMessage(error, { type: 'error', message: 'Error connecting to Twilio room' });
			if (window.mereos.startRecordingCallBack) {
				window.mereos.startRecordingCallBack({
					type: 'error',
					message: 'error_on_starting_recording',
					code: 40063,
				});
			}
			logger.error('Error connecting to Twilio room:', error);
		}
	}

	connectToRoom();

	return {
		cleanup: () => {
			if (webcamContainer.cleanupDrag) {
				webcamContainer.cleanupDrag();
			}
		}
	};
}

export const stopAllRecordings = async () => {
	if (window.mereos.aiProcessingInterval) {
		clearInterval(window.mereos.aiProcessingInterval);
		window.mereos.aiProcessingInterval = null;
	}

	if (window.mereos.pauseCanvasState) {
		window.mereos.pauseCanvasState.cleanup?.();
		window.mereos.pauseCanvasState = null;
	}

	if (window.mereos.pauseScreenCanvasState) {
		window.mereos.pauseScreenCanvasState.cleanup?.();
		window.mereos.pauseScreenCanvasState = null;
	}

	isRecordingPaused = false;
	hidePauseModal();

	cleanupLocalVideo();
	detachAllTrackStoppedListeners();

	try {
		const secureFeatures = getSecureFeatures();
		const session = convertDataIntoParse('session');
		// stopRecording always sets isStoppingSession, so it can't be used here: a session that was
		// already terminated (disconnect, force closure, failed start) must stay Terminated.
		const finalSessionStatus = session?.sessionStatus === 'Terminated' ? 'Terminated' : 'Completed';

		// The visibility/blur listeners are removed by unlockBrowserFromContent below.
		window.removeEventListener('beforeunload', detectPageRefreshCallback);
		window.removeEventListener('popstate', detectBackButtonCallback);
		enableCopyPasteCut();
		enableTextHighlighting();
		restoreRightClick();
		cleanupForceFullscreen();

		window.mereos.forceClosureTriggered = false;
		if (window.mereos.socket && window.mereos.socket.readyState === WebSocket.OPEN) {
			window.mereos.socket.send(JSON.stringify({ event: 'stopRecording', data: 'Web video recording stopped' }));
		}

		const chatIcons = document.querySelectorAll('[id="chat-icon"]');
		const chatContainer = document.getElementById('talkjs-container');
		const notificationBagde = document.getElementById('notification-badge');

		if (notificationBagde) {
			notificationBagde.style.display = 'none';
			notificationBagde.remove();
		}

		if (chatIcons.length > 0) {
			chatIcons.forEach(icon => {
				icon.style.display = 'none';
				icon.remove();
			});
		}

		if (chatContainer) {
			chatContainer.style.display = 'none';
			chatContainer.remove();
		}

		updatePersistData('session', {
			recordingEnded: true,
			sessionStatus: finalSessionStatus,
		});

		cleanupZendeskWidget();

		window.mereos.recordingStart = false;
		window.mereos.sessionActive = false;
		window.mereos.pendingSessionStart = false;

		if (secureFeatures?.entities.filter(entity => recordingEvents.includes(entity.key))?.length > 0) {
			registerEvent({ eventType: 'success', notify: false, eventName: 'recording_stopped_successfully' });
		}

		if (secureFeatures?.entities?.filter(entity => LockDownOptions.includes(entity.key))?.length) {
			unlockBrowserFromContent();
		}

		await changeCandidateAssessmentStatus({
			status: finalSessionStatus,
			id: session?.candidate_assessment
		});

		registerEvent({
			eventType: 'success',
			notify: false,
			eventName: finalSessionStatus === 'Terminated' ? 'session_is_terminated' : 'session_completed',
		});

		showToast(
			finalSessionStatus === 'Terminated' ? 'error' : 'success',
			finalSessionStatus === 'Terminated' ? 'session_is_terminated' : 'session_completed'
		);

		return 'stop_recording';
	} catch (e) {
		if (window.mereos.startRecordingCallBack) {
			window.mereos.startRecordingCallBack({
				type: 'error',
				message: 'error_on_stop_recording',
				code: 40064,
			});
		}
		sentryExceptioMessage(e, { type: 'error', message: 'Error in stop recording' });
		logger.error('Error in stop recording:', e);
	} finally {
		window.mereos.isStoppingSession = false;
		await releaseAllMediaStreams({ force: true });
	}
};
