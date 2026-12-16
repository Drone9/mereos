/** @license mereos v1.0.0
 * mereos.min.js
 *
 * Copyright (c) DT Education and its affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
*/
window.mereos = window.mereos || {};
import { addSectionSessionRecord, convertDataIntoParse, detectBrowser, detectBrowserActions, findConfigs, getIncompletePrecheckSteps, getSecureFeatures, isSecureProfileLoaded, getTimeInSeconds, handleBackendError, hideZendeskWidget, isMobileDevice, registerEvent, releaseAllMediaStreams, resetSessionAttemptFlags, sentryExceptioMessage, showToast, updatePersistData } from './src/utils/functions';
import { destroyPrechecksUi, initShadowDOM, openModal, startSession } from './src/ExamsPrechecks';
import { getRoomToken } from './src/services/twilio.services';
import { createCandidate } from './src/services/candidate.services';
import { startRecording, stopAllRecordings, cleanupSessionMediaMonitoring } from './src/StartRecording';
import { browserMinVersions, initialSessionData, MEREOS_STORAGE_KEYS, prechecksIncompleteError, preChecksSteps, secureProfileMissingError, tokenExpiredError } from './src/utils/constant';
import { createCandidateAssessment } from './src/services/assessment.services';
import { v4 } from 'uuid';
import { customCandidateAssessmentStatus } from './src/services/candidate-assessment.services';
import i18next from 'i18next';
import { initSentry } from './src/utils/sentry';
import { acquireAssessmentTabLock, assessmentTabBlockedError, ensureAssessmentTabLock, releaseAssessmentTabLock } from './src/utils/tabLock';
import * as Sentry from '@sentry/browser';
import { disposeAiModel } from './src/utils/aiModel';
import { exitSessionFullscreen, isFullscreenActive, requestSessionFullscreen } from './src/utils/fullscreen';

initSentry('production');

window.mereos.stopPrechecks = stop_prechecks;

function safeInvokeCallback(callback, payload) {
	try {
		if (typeof callback === 'function') callback(payload);
	} catch (callbackError) {
		try {
			sentryExceptioMessage(callbackError, {
				type: 'error',
				message: 'Integrator callback threw',
				details: callbackError,
			});
		} catch {
			// Reporting must never stop the callback flow.
		}
	}
}

async function init(token, candidateData, profileId, assessmentData, schoolTheme, callback) {
	let callbackFired = false;
	const respond = (payload) => {
		callbackFired = true;
		safeInvokeCallback(callback, payload);
	};

	try {
		if (!acquireAssessmentTabLock()) {
			return respond(assessmentTabBlockedError);
		}

		resetSessionAttemptFlags();
		destroyPrechecksUi();
		MEREOS_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));

		const checkMobile = isMobileDevice();
		if (checkMobile === 'mobile') {
			return respond({
				type: 'error',
				message: 'mobile_devices_are_not_supported_use_desktop',
				code: 40024,
			});
		}
		const info = detectBrowser();
		let detectedBrowser = { ...info };

		if (detectedBrowser?.browser.toLowerCase() === 'chrome' || detectedBrowser?.browser.toLowerCase() === 'edge' || detectedBrowser?.browser.toLowerCase() === 'firefox') {
			if (detectedBrowser.version && browserMinVersions[detectedBrowser.browser] && detectedBrowser.version < browserMinVersions[detectedBrowser.browser]) {
				return respond({
					type: 'error',
					message: 'your_browser_version_is_not_compatible',
					code: 40025,
					details: detectedBrowser
				});
			}
		}

		if (!token || typeof token !== 'string') {
			return respond({
				type: 'error',
				message: 'invalid_or_missing_token',
				code: 40020,
			});
		}

		localStorage.setItem('mereosToken', JSON.stringify({ token }));

		let resp;
		try {
			resp = await createCandidate(candidateData);
		} catch (error) {
			const message = handleBackendError(i18next.t, error?.response?.data?.message);
			sentryExceptioMessage(error, {
				type: 'error',
				message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
				code: 40021,
			});
			localStorage.removeItem('mereosToken');
			return respond({
				type: 'error',
				message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
				code: 40021,
				details: error,
			});
		}

		const updateData = {
			school: resp?.data?.school,
			candidate: resp?.data,
		};

		localStorage.setItem('candidateAssessment', JSON.stringify(updateData));
		localStorage.setItem('session', JSON.stringify(initialSessionData));
		localStorage.setItem('preChecksSteps', JSON.stringify(preChecksSteps));
		localStorage.setItem('socketGroupId', JSON.stringify({ groupName: v4() }));
		localStorage.setItem('schoolTheme', schoolTheme ? JSON.stringify(schoolTheme) : '{}');
		localStorage.setItem('conversationId', v4());

		const data = {
			name: assessmentData?.name,
			description: assessmentData?.description,
			external_id: assessmentData?.external_id,
			course_id: assessmentData?.course_id,
			others: { test: 'value' },
			branch: assessmentData?.branch
		};

		let assessmentResp;
		try {
			assessmentResp = await createCandidateAssessment(data);
		} catch (error) {
			const message = handleBackendError(i18next.t, error?.response?.data?.message);
			localStorage.removeItem('mereosToken');
			sentryExceptioMessage(error, {
				type: 'error',
				message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
				code: 40021,
				details: error,
			});
			return respond({
				type: 'error',
				message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
				code: 40021,
				details: error,
			});
		}

		if (assessmentResp?.data) {
			const candidateAssessmentData = {
				status: 'Initiated',
				candidate: resp?.data?.id,
				assessment: assessmentResp?.data?.id,
				profile: profileId,
			};

			let candidateAssessmentResp;
			try {
				candidateAssessmentResp = await customCandidateAssessmentStatus(candidateAssessmentData);
			} catch (error) {
				const message = handleBackendError(i18next.t, error?.response?.data?.message);
				localStorage.removeItem('mereosToken');
				sentryExceptioMessage(error, {
					type: 'error',
					message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
					code: 40021,
					details: error,
				});
				return respond({
					type: 'error',
					message: error?.response?.data?.key === 'serialization_error' ? 'some_fields_are_wrong_or_data_is_incorrect' : message,
					code: 40021,
					details: error,
				});
			}

			Sentry.setUser({ id: resp?.data?.id, email: resp?.data?.email, name: resp?.data?.name });

			updatePersistData('session', {
				candidate_assessment: candidateAssessmentResp?.data?.id,
				assessment: assessmentResp?.data,
				candidate: resp?.data?.id,
			});

			localStorage.setItem('secureFeatures', JSON.stringify(candidateAssessmentResp?.data?.profile));
		}

		// Without a profile nothing can be checked or recorded, so init must not report success
		// (start_prechecks would otherwise skip every screen).
		if (!isSecureProfileLoaded()) {
			localStorage.removeItem('secureFeatures');
			sentryExceptioMessage(new Error('secure_profile_missing'), {
				type: 'error',
				message: 'Secure profile missing after init',
				code: secureProfileMissingError.code,
			});
			return respond(secureProfileMissingError);
		}

		respond({
			type: 'success',
			message: 'init_function_complete',
			code: 50004,
		});
	} catch (error) {
		try {
			sentryExceptioMessage(error, {
				type: 'error',
				message: 'Error in init function',
				code: 40022,
				details: error,
			});
		} catch (sentryError) {
		}
		respond({
			type: 'error',
			message: 'error_in_init_function',
			code: 40022,
			details: error,
		});
	} finally {
		if (!callbackFired) {
			safeInvokeCallback(callback, {
				type: 'error',
				message: 'error_in_init_function',
				code: 40022,
			});
		}
	}
}

async function start_prechecks(callback, setting) {
	try {
		window.mereos.globalCallback = callback;

		if (!ensureAssessmentTabLock()) {
			return safeInvokeCallback(callback, assessmentTabBlockedError);
		}

		if (
			window.mereos?.sessionActive ||
			window.mereos?.recordingStart ||
			window.mereos?.pendingSessionStart ||
			window.mereos?.roomInstance
		) {
			return safeInvokeCallback(callback, {
				type: 'error',
				message: 'session_already_in_progress',
				code: 40066,
			});
		}

		const tokenData = localStorage.getItem('mereosToken');
		if (!tokenData) {
			return safeInvokeCallback(callback, tokenExpiredError);
		}
		const { expiresAt } = JSON.parse(tokenData);
		if (expiresAt && Date.now() > expiresAt) {
			localStorage.removeItem('mereosToken');
			return safeInvokeCallback(callback, tokenExpiredError);
		}

		// e.g. called before init() finished: every screen would be skipped as "not required".
		if (!isSecureProfileLoaded()) {
			return safeInvokeCallback(callback, secureProfileMissingError);
		}

		if (!setting) {
			localStorage.removeItem('navHistory');
		}

		localStorage.setItem('precheckSetting', setting);
		initShadowDOM();
		window.mereos.precheckCompleted = false;
		const savedData = await startSession();
		if (savedData === 'data_saved') {
			openModal(callback);
			return;
		}

		resetSessionAttemptFlags();
		destroyPrechecksUi();
	} catch (error) {
		try {
			resetSessionAttemptFlags();
			destroyPrechecksUi();
			showToast('error', 'error_in_prechecks_setup');
			sentryExceptioMessage(error, {
				type: 'error',
				message: 'Error in prechecks setup',
				code: 40000,
				details: error,
			});
		} catch (reportingError) {
		}
		safeInvokeCallback(callback, {
			type: 'error',
			message: 'error_in_prechecks_setup',
			code: 40000,
			details: error,
		});
	}
}

async function stop_prechecks(callback) {
	let callbackFired = false;
	const respond = (payload) => {
		callbackFired = true;
		safeInvokeCallback(callback, payload);
	};

	try {
		if (!ensureAssessmentTabLock()) {
			return respond(assessmentTabBlockedError);
		}

		window.mereos.stopPrecheckCallBack = callback;
		const sessionSetting = localStorage.getItem('precheckSetting');

		await releaseAllMediaStreams();
		resetSessionAttemptFlags();

		if (sessionSetting !== 'session_resume') {
			localStorage.removeItem('preChecksSteps');
			localStorage.setItem('navHistory', JSON.stringify([]));
		}

		hideZendeskWidget();
		destroyPrechecksUi();

		respond({
			type: 'success',
			message: 'prechecks_stopped',
			code: 50002
		});
	} catch (error) {
		try {
			resetSessionAttemptFlags();
			destroyPrechecksUi();
			sentryExceptioMessage(error, {
				type: 'error',
				message: 'Error in stop prechecks',
				details: error,
				code: 40001
			});
		} catch (reportingError) {
		}
		respond({
			type: 'error',
			message: 'error_in_stop_prechecks',
			details: error,
			code: 40001
		});
	} finally {
		if (!callbackFired) {
			safeInvokeCallback(callback, {
				type: 'error',
				message: 'error_in_stop_prechecks',
				code: 40001
			});
		}
	}
}

/**
 * Starts the proctored exam session and notifies the LMS via callback.
 *
 * Flow:
 * 1. Store LMS callback → detectBrowserActions (navigation violations on active session)
 * 2. Validate token and prechecks
 * 3. If Twilio room already connected → success callback only
 * 4. Reset stale recordingStart flag from a prior failed attempt
 * 5. Preserve quizStartTime; on session_resume reuse stored Twilio tokens
 * 6. await startRecording() — final success/error callback fires inside that function
 */
async function start_session(callback) {
	const invokeCallback = (payload) => {
		const cb = window.mereos.startRecordingCallBack || callback;
		safeInvokeCallback(cb, payload);
	};

	// force_full_screen: enter full screen right away instead of showing the modal first.
	// Browsers only allow this during the candidate's click, so it must run before any await.
	let autoFullscreenRequested = false;
	let wasFullscreen = false;
	let startRecordingReached = false;

	try {
		if (!ensureAssessmentTabLock()) {
			return safeInvokeCallback(callback, assessmentTabBlockedError);
		}

		if (!window.mereos?.sessionActive && getSecureFeatures()?.entities?.some(entity => entity.key === 'force_full_screen')) {
			wasFullscreen = isFullscreenActive();
			autoFullscreenRequested = true;
			requestSessionFullscreen();
		}

		window.mereos.startRecordingCallBack = callback;
		await detectBrowserActions();
		const secureFeatures = getSecureFeatures();
		const tokenData = localStorage.getItem('mereosToken');
		if (!tokenData) {
			return invokeCallback(tokenExpiredError);
		}
		const { expiresAt } = JSON.parse(tokenData);
		if (expiresAt && Date.now() > expiresAt) {
			localStorage.removeItem('mereosToken');
			return invokeCallback(tokenExpiredError);
		}
		// Without a profile the code below skipped recording and still reported success (50000).
		if (!isSecureProfileLoaded()) {
			return invokeCallback(secureProfileMissingError);
		}

		// Independent of the precheck_completed callback: every pre-check the profile requires
		// must have been completed in this browser before a session can start.
		const incompletePrechecks = getIncompletePrecheckSteps();
		if (incompletePrechecks.length > 0) {
			window.mereos.precheckCompleted = false;
			invokeCallback({
				...prechecksIncompleteError,
				details: { missingSteps: incompletePrechecks.map(({ flag }) => flag) },
			});
			return;
		}

		const hasRecordScreen = findConfigs(['record_screen'], secureFeatures?.entities).length > 0;
		const hasMobileProctoring = findConfigs(['mobile_proctoring'], secureFeatures?.entities).length > 0;
		const screenShareStream = !window.mereos?.newStream;
		const notCompleted = !window.mereos?.precheckCompleted;
		const mobileStream = !window.mereos?.mobileStream;

		if (
			(hasRecordScreen && screenShareStream && notCompleted) ||
			(hasMobileProctoring && notCompleted && !mobileStream)
		) {
			updatePersistData('preChecksSteps', {
				mobileConnection: false,
				screenSharing: false
			});
			invokeCallback({
				type: 'error',
				message: 'please_complete_your_prechecks',
				code: 40019
			});
			return;
		}

		// Session already running — block duplicate start_session calls.
		if (window.mereos?.sessionActive) {
			invokeCallback({
				type: 'error',
				message: 'session_already_in_progress',
				code: 40066,
			});
			return;
		}

		/*
		 * recordingStart can remain true after a failed/interrupted attempt while roomInstance
		 * is null. Reset so the flow below can run again instead of exiting silently.
		 */
		if (window.mereos.recordingStart) {
			window.mereos.recordingStart = false;
		}

		window.mereos.recordingStart = true;
		const dateTime = new Date();
		const currentTimeInSeconds = Math.abs(getTimeInSeconds({ isUTC: true, inputDate: dateTime }));

		const previousSessionData = convertDataIntoParse('session') || {};
		const sessionSetting = localStorage.getItem('precheckSetting');

		let quizStartTime = previousSessionData.quizStartTime;
		if (!quizStartTime || quizStartTime <= 0) {
			quizStartTime = currentTimeInSeconds;
		}

		updatePersistData('session', {
			quizStartTime: quizStartTime,
			lastUpdated: currentTimeInSeconds
		});

		if (secureFeatures?.entities?.length > 0) {
			const mobileRoomSessionId = v4();
			const newRoomSessionId = v4();
			/*
			 * On session_resume only: reuse Twilio tokens from localStorage instead of new rooms.
			 * Fresh starts always fetch new tokens below.
			 */
			const canReuseMobileToken = sessionSetting === 'session_resume' && previousSessionData.mobileTwilioToken;
			const canReuseTwilioToken = sessionSetting === 'session_resume' && previousSessionData.twilioToken;

			// Mobile proctoring room token
			if (findConfigs(['mobile_proctoring'], secureFeatures?.entities).length && !canReuseMobileToken) {
				try {
					const resp = await getRoomToken({ room_name: mobileRoomSessionId, identity: mobileRoomSessionId });
					const mobileTwilioToken = resp?.data?.token;

					updatePersistData('session', {
						mobileRoomId: resp.data.room_sid,
						mobileRoomSessionId: mobileRoomSessionId,
						mobileTwilioToken: mobileTwilioToken
					});

					if (window.mereos.socket && window.mereos.socket.readyState === WebSocket.OPEN) {
						window.mereos.socket.send(
							JSON.stringify({
								event: 'twilioToken',
								message: mobileTwilioToken,
							})
						);
					}
				} catch (err) {
					window.mereos.recordingStart = false;
					showToast('error', 'something_went_wrong_please_contact_support');
					sentryExceptioMessage(err, {
						type: 'error',
						message: 'Error in mobile proctoring setup',
						details: err,
						code: 40002
					});
					invokeCallback({
						type: 'error',
						message: 'error_in_mobile_proctoring_setup',
						details: err,
						code: 40002
					});
					return;
				}
			} else if (canReuseMobileToken && window.mereos.socket && window.mereos.socket.readyState === WebSocket.OPEN) {
				window.mereos.socket.send(
					JSON.stringify({
						event: 'twilioToken',
						message: previousSessionData.mobileTwilioToken,
					})
				);
			}

			const roomCreation = ['record_screen', 'record_audio', 'record_video', 'mobile_proctoring'];
			const needsWebRoom = secureFeatures?.entities.filter((entity) => roomCreation.includes(entity.key)).length > 0;
			if (needsWebRoom && !canReuseTwilioToken) {
				try {
					const resp = await getRoomToken({ room_name: newRoomSessionId, identity: newRoomSessionId });
					const twilioToken = resp?.data?.token;

					if (twilioToken) {
						updatePersistData('session', {
							twilioToken: twilioToken,
							sessionId: newRoomSessionId,
						});
					} else if (!previousSessionData.twilioToken) {
						window.mereos.recordingStart = false;
						showToast('error', 'something_went_wrong_please_contact_support');
						invokeCallback({
							type: 'error',
							message: 'error_in_web_room_creation',
							code: 40003,
							details: 'Twilio token missing from room creation response',
						});
						return;
					}
				} catch (err) {
					window.mereos.recordingStart = false;
					showToast('error', 'something_went_wrong_please_contact_support');
					sentryExceptioMessage(err, {
						type: 'error',
						message: 'Error in web room creation',
						details: err,
						code: 40003
					});
					invokeCallback({
						type: 'error',
						message: 'error_in_web_room_creation',
						details: err,
						code: 40003
					});
					return;
				}
			}

			if (needsWebRoom) {
				const sessionWithToken = convertDataIntoParse('session');
				if (!sessionWithToken?.twilioToken) {
					window.mereos.recordingStart = false;
					invokeCallback({
						type: 'error',
						message: 'error_in_web_room_creation',
						code: 40003,
						details: 'Twilio token is missing',
					});
					return;
				}
			}

			/*
			 * Await so errors propagate here and invokeCallback runs in the catch below.
			 * Success/error callbacks for recording also fire inside startRecording.
			 */
			// From here on, startRecording owns full screen (and exits it on a failed start).
			startRecordingReached = true;
			await startRecording();
		} else {
			invokeCallback({
				type: 'success',
				message: 'recording_started_successfully',
				code: 50000
			});
		}
	} catch (err) {
		try {
			window.mereos.recordingStart = false;
			window.mereos.sessionActive = false;
			window.mereos.pendingSessionStart = false;
			showToast('error', 'error_in_starting_the_session');
			if (typeof registerEvent === 'function') {
				registerEvent({
					eventType: 'success',
					notify: false,
					eventName: 'error_starting_session',
				});
			}
			sentryExceptioMessage(err, {
				type: 'error',
				message: 'Error in starting the session',
				details: err,
				code: 40004
			});
		} catch (reportingError) {
		}
		invokeCallback({
			type: 'error',
			message: 'error_in_starting_the_session',
			details: err,
			code: 40004
		});
	} finally {
		// The session was refused before recording began (token, pre-checks, room creation...):
		// don't leave the candidate stuck in full screen we entered for them.
		if (autoFullscreenRequested && !startRecordingReached && !wasFullscreen && !window.mereos?.sessionActive) {
			exitSessionFullscreen();
		}
	}
}

async function stop_session(callback) {
	let callbackFired = false;
	const respond = (payload) => {
		callbackFired = true;
		safeInvokeCallback(callback, payload);
	};

	try {
		if (!ensureAssessmentTabLock()) {
			return respond(assessmentTabBlockedError);
		}

		window.mereos.isStoppingSession = true;
		window.mereos.isReleasingMedia = true;
		window.mereos.sessionActive = false;
		window.mereos.recordingStart = false;
		cleanupSessionMediaMonitoring();
		await releaseAllMediaStreams({ force: true });

		if (window.mereos.checkTokenInterval) {
			clearInterval(window.mereos.checkTokenInterval);
			window.mereos.checkTokenInterval = null;
		}
		window.mereos.stopRecordingCallBack = callback;
		const tokenData = localStorage.getItem('mereosToken');
		if (!tokenData) {
			return respond(tokenExpiredError);
		}
		const { expiresAt } = JSON.parse(tokenData);
		if (expiresAt && Date.now() > expiresAt) {
			localStorage.removeItem('mereosToken');
			return respond(tokenExpiredError);
		}
		const stopSessionResp = await stopAllRecordings();

		if (stopSessionResp === 'stop_recording') {
			const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');
			const session = convertDataIntoParse('session');

			const resp = await addSectionSessionRecord(session, candidateInviteAssessmentSection);

			if (resp) {
				MEREOS_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));
				releaseAssessmentTabLock({ completed: true });
				// The session is over: don't leave a prechecks/reshare modal open for it.
				destroyPrechecksUi();

				respond({
					type: 'success',
					message: 'session_finished_successfully',
					code: 50003
				});
			} else {
				throw new Error('Session can\'t be added');
			}
		} else {
			throw new Error('session can\'t add');
		}
	} catch (err) {
		try {
			sentryExceptioMessage(err, {
				type: 'error',
				message: 'Error in stopping the session',
				code: 40016
			});
		} catch (reportingError) {
			// Swallow -- reporting failing must never be the reason the callback below doesn't
			// fire.
		}
		respond({
			type: 'error',
			message: 'error_in_stopping_the_session',
			code: 40016
		});
	} finally {
		try {
			await releaseAllMediaStreams({ force: true });
		} catch (releaseError) {
			try {
				sentryExceptioMessage(releaseError, { type: 'error', message: 'Final media release failed' });
			} catch {
				// Reporting must never stop the callback flow.
			}
		}
		window.mereos.isStoppingSession = false;
		disposeAiModel();
		if (!callbackFired) {
			safeInvokeCallback(callback, {
				type: 'error',
				message: 'error_in_stopping_the_session',
				code: 40016
			});
		}
	}
}

// window.mereos.mereos = {init, start_prechecks, start_session, stop_session};
export { init, start_prechecks, stop_prechecks, start_session, stop_session };
