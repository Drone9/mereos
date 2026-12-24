import i18next from 'i18next';

import { renderIdentityVerificationSteps } from '../IdentitySteps.js';
import { showTab } from '../ExamsPrechecks';

import { findLastVisitedRoute, findPreviousPrecheckStep, getDateTime, getSecureFeatures, logger, registerAcquiredMediaStream, registerEvent, sentryExceptioMessage, updatePersistData } from '../utils/functions';

const MIC_OFF_ICON = `
	<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<line x1="2" y1="2" x2="22" y2="22"/>
		<path d="M18.89 13.23A7 7 0 0 0 19 12v-2"/>
		<path d="M5 10v2a7 7 0 0 0 12 5"/>
		<path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/>
		<path d="M9 9v3a3 3 0 0 0 5.12 2.12"/>
		<line x1="12" y1="19" x2="12" y2="22"/>
	</svg>
`;

// Flat, faded bars along the bottom: a silent version of the live waveform.
const MUTED_WAVE_BARS = Array.from({ length: 48 }, (_, index) => `<span style="height: ${[4, 7, 5, 9, 6][index % 5]}px;"></span>`).join('');

// Permission listener of the latest visit, so revisiting the screen doesn't stack listeners.
let removeMicPermissionListener = null;

export const IdentityVerificationScreenThree = async (tabContent) => {
	removeMicPermissionListener?.();
	removeMicPermissionListener = null;

	let canvasRef = null;
	let micUnavailable = false;
	let audioContext;
	let analyserNode;
	let disabledBtn = false;
	let recordingTimer = null;
	let isRecordingActive = false;
	let msg = {
		type: '',
		text: 'be_loud_clear'
	};
	const getSecureFeature = getSecureFeatures();
	const secureFeatures = getSecureFeature?.entities || [];

	const schoolTheme = JSON.parse(localStorage.getItem('schoolTheme'));

	let animationFrameId = null;

	// Swaps the waveform for a placeholder while the microphone can't be used.
	const setMicUnavailable = (unavailable) => {
		const changed = micUnavailable !== unavailable;
		micUnavailable = unavailable;
		const canvas = tabContent.querySelector('#audio-wavesform-canvas');
		const placeholder = tabContent.querySelector('.ivst-mic-placeholder');
		// The sentence to read aloud means nothing while the microphone can't be used.
		const audioText = tabContent.querySelector('.ivst-audio-text');
		if (audioText) audioText.style.display = unavailable ? 'none' : '';
		if (canvas) canvas.style.display = unavailable ? 'none' : '';
		if (placeholder) placeholder.style.display = unavailable ? 'flex' : 'none';
		// Record Audio can't work without a microphone: re-render so it is disabled / re-enabled.
		if (changed && tabContent.querySelector('.ivst-btn-container')) updateButtons();
	};

	const initializeAudioContext = async () => {
		try {
			let permissionState = null;
			try {
				permissionState = (await navigator.permissions.query({ name: 'microphone' })).state;
			} catch (_queryError) {
				permissionState = null;
			}
			if (permissionState !== 'denied') {
				window.mereos.audioStream?.getTracks().forEach(track => track.stop());
				if (audioContext && audioContext.state !== 'closed') {
					audioContext.close();
				}

				window.mereos.audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
				registerAcquiredMediaStream(window.mereos.audioStream);

				audioContext = new AudioContext();
				analyserNode = audioContext.createAnalyser();
				analyserNode.fftSize = 2048;
				const mediaStreamSource = audioContext.createMediaStreamSource(window.mereos.audioStream);
				mediaStreamSource.connect(analyserNode);
				setMicUnavailable(false);
				return true;
			} else {
				throw permissionState;
			}
		} catch (error) {
			sentryExceptioMessage(error,{type:'error',message:'No mircophone detected'});
			logger.error('no_mircophone_detected:', error);
			setMicUnavailable(true);
			return false;
		}
	};

	const drawAudioSpikes = async () => {
		if (!(await initializeAudioContext())) {
			return;
		}

		const canvas = canvasRef || window.mereos.shadowRoot.getElementById('audio-wavesform-canvas');
		if (!canvas) return;
		
		const canvasCtx = canvas.getContext('2d');
		if (!canvasCtx) return;

		const drawOnCanvas = () => {
			if (!analyserNode) return;
			
			const bufferLength = analyserNode.frequencyBinCount;
			const frequencyData = new Uint8Array(bufferLength);
			analyserNode.getByteFrequencyData(frequencyData);

			canvasCtx.clearRect(0, 0, canvas.width, canvas.height);
			canvasCtx.fillStyle = schoolTheme?.theming || '#FF961B';
			const barWidth = (canvas.width / bufferLength) * 8.5;
			let barHeight;
			let x = 0;

			for (let i = 0; i < bufferLength; i++) {
				barHeight = frequencyData[i] / 2;
				canvasCtx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
				x += barWidth + 1;
			}

			if (!animationFrameId) {
				animationFrameId = requestAnimationFrame(() => {
					animationFrameId = null;
					drawOnCanvas();
				});
			}
		};

		drawOnCanvas();
	};

	const startRecording = async () => {
		if (isRecordingActive) return;

		if (recordingTimer) {
			clearInterval(recordingTimer);
			recordingTimer = null;
		}

		if (!(await initializeAudioContext())) {
			msg.type = 'unsuccessful';
			msg.text = 'audio_test_failed';
			updateUIText();
			return;
		}

		isRecordingActive = true;
		msg.type = '';
		msg.text = 'recording';
		disabledBtn = true;
		updateUIText();
		updateButtons();

		drawAudioSpikes();

		let counter = 0;
		recordingTimer = setInterval(() => {
			try {
				counter += 1;
				const profileSettings = getSecureFeature?.settings || [];

				if (!analyserNode) {
					throw 'analyser_not_available';
				}

				const bufferLength = analyserNode.frequencyBinCount;
				const frequencyData = new Uint8Array(bufferLength);
				analyserNode.getByteFrequencyData(frequencyData);

				let sumSquares = 0;
				for (let i = 0; i < bufferLength; i++) {
					sumSquares += (frequencyData[i] / 255) ** 2;
				}
				const rms = Math.sqrt(sumSquares / bufferLength);
				const requiredLevel = profileSettings?.audio_level || 0.15;
				
				if (rms > requiredLevel) {
					clearInterval(recordingTimer);
					recordingTimer = null;
					isRecordingActive = false;
					disabledBtn = false;
					msg.type = 'successful';
					msg.text = 'audio_test_passed';
					updateUIText();
					updateButtons();
					if(window.mereos.globalCallback){
						window.mereos.globalCallback({ 
							type:'success',
							message: 'audio_test_passed',
							code:50013
						});
					}
				} else if (counter >= 15) {
					throw 'timeout';
				}
			} catch (err) {
				clearInterval(recordingTimer);
				recordingTimer = null;
				isRecordingActive = false;
				disabledBtn = false;
				msg.type = 'unsuccessful';
				msg.text = 'audio_test_failed';
				if(window.mereos.globalCallback){
					window.mereos.globalCallback({ 
						type:'error',
						message: 'audio_test_failed',
						code:40048
					});
				}
				updateUIText();
				updateButtons();
			}
		}, 1000);
	};

	const stopRecording = () => {
		if (recordingTimer) {
			clearInterval(recordingTimer);
			recordingTimer = null;
		}
		
		if (animationFrameId) {
			cancelAnimationFrame(animationFrameId);
			animationFrameId = null;
		}
		
		isRecordingActive = false;
		
		if (window.mereos.audioStream) {
			window.mereos.audioStream.getTracks().forEach(track => track.stop());
			window.mereos.audioStream = null;
		}
	};

	const nextStep = async () => {
		stopRecording();
		cleanup();
		
		updatePersistData('preChecksSteps', { audioDetection: true });
		registerEvent({ eventType: 'success', notify: false, eventName: 'audio_check_completed', eventValue: getDateTime() });
		showTab('IdentityVerificationScreenFour');
	};

	const prevStep = () => {
		stopRecording();
		cleanup();
		isRecordingActive = false;
		canvasRef = null;
		const previousRoute = findLastVisitedRoute('IdentityVerificationScreenThree');
		const previousStep = findPreviousPrecheckStep('IdentityVerificationScreenThree');
		updatePersistData('preChecksSteps',{ [previousStep]:false });
		showTab(previousRoute);
	};

	const updateUIText = () => {
		const wrapper = tabContent.querySelector('.ivst-wrapper');
		if (!wrapper) return;

		const headerTitle = wrapper.querySelector('.ivst-header-title');
		if (headerTitle) {
			headerTitle.textContent = i18next.t('audio_check');
		}

		const audioText = wrapper.querySelector('.ivst-audio-text');
		if (audioText) {
			audioText.textContent = i18next.t('no_point_in_running_leave_in_time');
		}

		const placeholderTitle = wrapper.querySelector('.ivst-mic-placeholder-title');
		if (placeholderTitle) placeholderTitle.textContent = i18next.t('microphone_permission_denied');
		const placeholderText = wrapper.querySelector('.ivst-mic-placeholder-text');
		if (placeholderText) placeholderText.textContent = i18next.t('enable_microphone_permissions');

		const messageElement = wrapper.querySelector('.audio-test-msg');
		if (messageElement) {
			messageElement.textContent = i18next.t(msg.text);
			messageElement.style.color = msg.type === 'unsuccessful' ? '#E95E5E' : '';
		}
	};

	const updateButtons = () => {
		const wrapper = tabContent.querySelector('.ivst-wrapper');
		if (!wrapper) return;

		const btnContainer = wrapper.querySelector('.ivst-btn-container');
		if (!btnContainer) return;

		btnContainer.innerHTML = '';

		if (msg.type === '' || isRecordingActive) {
			// Don't show previous step button when recording is in progress
			if (isRecordingActive) {
				btnContainer.insertAdjacentHTML('beforeend', `
					<button class="orange-filled-btn" disabled>${i18next.t('recording')}</button>
				`);
			} else {
				// Show previous step button only when NOT recording
				const prevStepsEntities = ['verify_candidate', 'verify_id'];
				const showPrevButton = secureFeatures.filter(entity => prevStepsEntities.includes(entity.key))?.length > 0;
				
				if (showPrevButton) {
					btnContainer.insertAdjacentHTML('beforeend', `
						<button class="orange-hollow-btn" ${disabledBtn ? 'disabled' : ''}>${i18next.t('previous_step')}</button>
					`);
					btnContainer.querySelector('.orange-hollow-btn').addEventListener('click', prevStep);
				}
				
				btnContainer.insertAdjacentHTML('beforeend', `
					<button class="orange-filled-btn" ${disabledBtn || micUnavailable ? 'disabled' : ''}>${i18next.t('record_audio')}</button>
				`);
				btnContainer.querySelector('.orange-filled-btn').addEventListener('click', startRecording);
			}
		} else if (msg.type === 'unsuccessful') {
			const prevStepsEntities = ['verify_candidate', 'verify_id'];
			const showPrevButton = secureFeatures.filter(entity => prevStepsEntities.includes(entity.key))?.length > 0;

			if (showPrevButton) {
				btnContainer.insertAdjacentHTML('beforeend', `
					<button class="orange-hollow-btn">${i18next.t('previous_step')}</button>
				`);
				btnContainer.querySelector('.orange-hollow-btn').addEventListener('click', prevStep);
			}

			btnContainer.insertAdjacentHTML('beforeend', `
				<button class="orange-filled-btn" ${micUnavailable ? 'disabled' : ''}>${i18next.t('re_record_audio')}</button>
			`);
			btnContainer.querySelector('.orange-filled-btn').addEventListener('click', startRecording);
		} else {
			// Audio test passed - show re-record and done buttons
			const prevStepsEntities = ['verify_candidate', 'verify_id'];
			const showPrevButton = secureFeatures.filter(entity => prevStepsEntities.includes(entity.key))?.length > 0;
			
			if (showPrevButton) {
				btnContainer.insertAdjacentHTML('beforeend', `
					<button class="orange-hollow-btn" ${micUnavailable ? 'disabled' : ''}>${i18next.t('re_record_audio')}</button>
				`);
				btnContainer.querySelector('.orange-hollow-btn').addEventListener('click', startRecording);
			} else {
				// If no previous step button was showing before, just show re-record as hollow
				btnContainer.insertAdjacentHTML('beforeend', `
					<button class="orange-hollow-btn" ${micUnavailable ? 'disabled' : ''}>${i18next.t('re_record_audio')}</button>
				`);
				btnContainer.querySelector('.orange-hollow-btn').addEventListener('click', startRecording);
			}
			
			btnContainer.insertAdjacentHTML('beforeend', `
				<button class="orange-filled-btn">${i18next.t('done')}</button>
			`);
			btnContainer.querySelector('.orange-filled-btn').addEventListener('click', nextStep);
		}
	};

	const updateUI = () => {
		let container = tabContent.querySelector('.ivst-container');
		if (!container) {
			tabContent.insertAdjacentHTML('beforeend', `
				<div class="ivst-container"></div>
			`);
			container = tabContent.querySelector('.ivst-container');
		}

		const stepsContainer = document.createElement('div');
		renderIdentityVerificationSteps(stepsContainer, 3);

		let wrapper = container.querySelector('.ivst-wrapper');
		if (!wrapper) {
			container.insertAdjacentHTML('beforeend', `
				<div class="ivst-wrapper">
					<div class="ivst-header-title">${i18next.t('audio_check')}</div>
					<div class="ivst-steps-container"></div>
					<div class="ivst-audio-text" style="text-align: center;">${i18next.t('no_point_in_running_leave_in_time')}</div>
					<canvas id="audio-wavesform-canvas" width="800" height="200"></canvas>
					<div class="ivst-mic-placeholder" role="status" style="display: none;">
						<div class="ivst-mic-placeholder-wave" aria-hidden="true">${MUTED_WAVE_BARS}</div>
						<div class="ivst-mic-placeholder-badge">${MIC_OFF_ICON}</div>
						<div class="ivst-mic-placeholder-title">${i18next.t('microphone_permission_denied')}</div>
						<div class="ivst-mic-placeholder-text">${i18next.t('enable_microphone_permissions')}</div>
					</div>
					<div class="audio-test-msg" id="audio-test-msg">${i18next.t(msg.text)}</div>
					<div class="ivst-btn-container"></div>
				</div>
			`);

			wrapper = container.querySelector('.ivst-wrapper');
			const stepsContainerElement = wrapper.querySelector('.ivst-steps-container');
			stepsContainerElement.appendChild(stepsContainer);

			canvasRef = window.mereos.shadowRoot.getElementById('audio-wavesform-canvas');
		} else {
			const stepsContainerElement = wrapper.querySelector('.ivst-steps-container');
			stepsContainerElement.innerHTML = '';
			stepsContainerElement.appendChild(stepsContainer);
		}

		updateUIText();
		updateButtons();
		setMicUnavailable(micUnavailable);

		drawAudioSpikes();
	};

	updateUI();

	// React when the candidate blocks or re-allows the microphone while this screen is open.
	try {
		const micPermission = await navigator.permissions.query({ name: 'microphone' });
		const handlePermissionChange = () => {
			if (!tabContent.classList.contains('active')) return;

			if (micPermission.state === 'granted') {
				// Clear the failure left by an attempt made while the microphone was blocked.
				if (!isRecordingActive) {
					msg.type = '';
					msg.text = 'be_loud_clear';
					disabledBtn = false;
					updateUIText();
					updateButtons();
				}
				drawAudioSpikes();
				return;
			}

			if (recordingTimer) {
				clearInterval(recordingTimer);
				recordingTimer = null;
			}
			if (animationFrameId) {
				cancelAnimationFrame(animationFrameId);
				animationFrameId = null;
			}
			window.mereos.audioStream?.getTracks().forEach(track => track.stop());
			window.mereos.audioStream = null;
			analyserNode = null;
			isRecordingActive = false;
			disabledBtn = false;
			msg.type = '';
			msg.text = 'be_loud_clear';
			setMicUnavailable(true);
			updateUIText();
			updateButtons();
		};
		micPermission.addEventListener('change', handlePermissionChange);
		removeMicPermissionListener = () => micPermission.removeEventListener('change', handlePermissionChange);
	} catch (permissionError) {
	}

	i18next.on('languageChanged', () => {
		updateUIText();
		updateButtons();
	});

	const cleanup = () => {
		removeMicPermissionListener?.();
		removeMicPermissionListener = null;

		if (recordingTimer) {
			clearInterval(recordingTimer);
			recordingTimer = null;
		}
		
		if (window.mereos.audioStream) {
			window.mereos.audioStream.getTracks().forEach(track => track.stop());
			window.mereos.audioStream = null;
		}
		
		if (audioContext && audioContext.state !== 'closed') {
			audioContext.close();
		}
		
		if (animationFrameId) {
			cancelAnimationFrame(animationFrameId);
			animationFrameId = null;
		}

		if (canvasRef) {
			const canvasCtx = canvasRef.getContext('2d');
			if (canvasCtx) {
				canvasCtx.clearRect(0, 0, canvasRef.width, canvasRef.height);
			}
		}
		
		isRecordingActive = false;
	};

	return {
		cleanup
	};
};