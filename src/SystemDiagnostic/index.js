import i18next from 'i18next';

import { 
	checkCamera, 
	checkMicrophone,
	getLastLocationError,
	getLocation,
	getSecureFeatures, 
	isSecureProfileLoaded,
	logger, 
	registerEvent, 
	sentryExceptioMessage, 
	updatePersistData 
} from '../utils/functions';
import { ASSET_URL } from '../utils/constant';
import { showTab } from '../ExamsPrechecks';

let cameraStream = null;
let audioStream = null;
let locationMonitorInterval = null;
let locationErrorRegistered = false;
let activeRunId = 0;
let initialChecksDone = false;

const videoGreen = `${ASSET_URL}/video-camera-green.svg`;
const microPhoneGreen = `${ASSET_URL}/microphone-green.svg`;
const locationGreen = `${ASSET_URL}/location-pin-green.svg`;
const videoRed = `${ASSET_URL}/video-camera-red.svg`;
const microPhoneRed = `${ASSET_URL}/microphone-red.svg`;
const locationRed = `${ASSET_URL}/location-pin-red.svg`;

// No "single screen" item here: verify_desktop is enforced on the screen-share step.
const successIconMap = {
	webcam: videoGreen,
	microphone: microPhoneGreen,
	location: locationGreen
};

const failureIconMap = {
	webcam: videoRed,
	microphone: microPhoneRed,
	location: locationRed
};

const renderUI = (tab1Content) => {
	const candidateAssessment = getSecureFeatures();
	const secureFeatures = candidateAssessment?.entities || [];
	const recordVideo = secureFeatures.some(entity => entity.key === 'record_video' || entity.key === 'record_room');
	const recordAudio = secureFeatures.some(entity => entity.key === 'record_audio');
	const trackLocation = secureFeatures.some(entity => entity.key === 'track_location');

	let diagnosticItemsHTML = '';
    
	if (recordVideo) {
		diagnosticItemsHTML += createDiagnosticItemHTML('webcam', i18next.t('webcam'));
	}
	if (recordAudio) {
		diagnosticItemsHTML += createDiagnosticItemHTML('microphone', i18next.t('microphone'));
	}
	if (trackLocation) {
		diagnosticItemsHTML += createDiagnosticItemHTML('location', i18next.t('location'));
	}

	const html = `
    <div class="system-diagnostic-test-screen">
        <h1 class="heading">${i18next.t('system_diagnostics')}</h1>
        <div class="diagnostic-status container-box">
            <div class="container">
                <div class="container-top"></div>
                <label class="description">${i18next.t('system_diagnostics_msg')}</label>
                <div class="container-prompt"></div>
                <img src="${ASSET_URL}/microphone-${i18next.language || 'en'}.svg" alt="" id="microphone-img" width="350" class="prompt-image">
                <div class="container-middle box-section">
                    ${diagnosticItemsHTML}
                </div>
                <div class="diagnostic-hint" id="locationHint" role="status" hidden></div>
                <div class="button-section">
                    <button class="orange-hollow-btn" id="diagnosticRefreshBtn" style="display: none;">
                        ${i18next.t('refresh')}
                    </button>
                    <button class="orange-filled-btn" id="diagnosticContinueBtn" disabled>${i18next.t('continue')}</button>
                </div>
            </div>
        </div>
    </div>
    `;

	tab1Content.innerHTML = html;

	window.mereos.shadowRoot.getElementById('diagnosticRefreshBtn')?.addEventListener('click', async () => {
		await retryAllFailedDiagnostics();
	});

	window.mereos.shadowRoot.getElementById('diagnosticContinueBtn')?.addEventListener('click', () => {
		if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
		if (audioStream) audioStream.getTracks().forEach(track => track.stop());
		stopLocationMonitoring();

		registerEvent({ eventType: 'success', notify: false, eventName: 'system_diagnostic_passed' });
		updatePersistData('preChecksSteps',{ diagnosticStep:true });
		showTab('SystemRequirements');
	});

	addDiagnosticItemClickEvents();
};

const createDiagnosticItemHTML = (id, label) => {
	const statusIconMap = {
		webcam: 'video-camera-light-gray.svg',
		microphone: 'microphone-light-gray.svg',
		location: 'location-pin-black.svg'
	};

	return `
    <div class="diagnostic-item grey-box" id="${id}DiagnosticItem">
        <div class="grey-box-right">
            <img id="${id}StatusIcon" src="${ASSET_URL}/${statusIconMap[id] || 'video-camera-light-gray.svg'}" alt="">
            <label>${label}</label>
        </div>
        <div class="grey-box-left">
            <img id="${id}StatusLoading" src="${ASSET_URL}/loading-gray.svg" alt="">
        </div>
    </div>
    `;
};

const addDiagnosticItemClickEvents = () => {
	const handleDiagnosticItemClick = (id, checkFunction) => {
		const element = window.mereos.shadowRoot.getElementById(`${id}DiagnosticItem`);
		if (!element) {
			return;
		}
        
		element.addEventListener('click', async () => {
			const continueBtn = window.mereos.shadowRoot.getElementById('diagnosticContinueBtn');
			if (continueBtn) continueBtn.disabled = true;
			const result = await checkFunction();
			setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, result);
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		});
	};

	handleDiagnosticItemClick('webcam', checkCamera);
	handleDiagnosticItemClick('microphone', checkMicrophone);
	handleDiagnosticItemClick('location', getLocation);
};

const retryAllFailedDiagnostics = async () => {
	const refreshBtn = window.mereos.shadowRoot.getElementById('diagnosticRefreshBtn');
	const continueBtn = window.mereos.shadowRoot.getElementById('diagnosticContinueBtn');
	
	if (refreshBtn && continueBtn) {
		refreshBtn.disabled = true;
		continueBtn.disabled = true;
		
		refreshBtn.innerHTML = `
			${i18next.t('retrying')}
		`;
		
		try {
			const candidateAssessment = getSecureFeatures();
			const secureFeatures = candidateAssessment?.entities || [];
			const recordVideo = secureFeatures.some(entity => entity.key === 'record_video' || entity.key === 'record_room');
			const recordAudio = secureFeatures.some(entity => entity.key === 'record_audio');
			const trackLocation = secureFeatures.some(entity => entity.key === 'track_location');

			const retryPromises = [];
			
			const failedDiagnostics = getFailedDiagnostics();
			
			if (failedDiagnostics.includes('webcam') && recordVideo) {
				retryPromises.push(retryDiagnosticItem('webcam', checkCamera));
			}
			
			if (failedDiagnostics.includes('microphone') && recordAudio) {
				retryPromises.push(retryDiagnosticItem('microphone', checkMicrophone));
			}
			
			if (failedDiagnostics.includes('location') && trackLocation) {
				retryPromises.push(retryDiagnosticItem('location', getLocation));
			}

			await Promise.all(retryPromises);
			
			registerEvent({ 
				eventType: 'info', 
				notify: false, 
				eventName: 'diagnostics_retry_attempted' 
			});
			
		} catch (error) {
			sentryExceptioMessage(error,{type:'error',message:'Error retrying diagnostics'});
			logger.error('Error retrying diagnostics:', error);
		} finally {
			refreshBtn.innerHTML = `
				${i18next.t('refresh')}
			`;
			
			refreshBtn.disabled = false;
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		}
	}
};

const retryDiagnosticItem = async (id) => {
	const statusIcon = window.mereos.shadowRoot.getElementById(`${id}StatusIcon`);
	const statusLoading = window.mereos.shadowRoot.getElementById(`${id}StatusLoading`);
	
	if (!statusIcon || !statusLoading) {
		return false;
	}
	
	const statusIconMap = {
		webcam: 'video-camera-light-gray.svg',
		microphone: 'microphone-light-gray.svg',
		location: 'location-pin-black.svg'
	};
	statusIcon.src = `${ASSET_URL}/${statusIconMap[id] || 'video-camera-light-gray.svg'}`;
	statusLoading.src = `${ASSET_URL}/loading-gray.svg`;
	
	try {
		let result;
		if (id === 'webcam') {
			result = await checkCamera();
			cameraStream?.getTracks?.().forEach(track => track.stop());
			cameraStream = result || null;
		} else if (id === 'microphone') {
			result = await checkMicrophone();
			audioStream?.getTracks?.().forEach(track => track.stop());
			audioStream = result || null;
		} else if (id === 'location') {
			result = await getLocation();
		}
		
		setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, result);
		
		if (result) {
			registerEvent({ 
				eventType: 'success', 
				notify: false, 
				eventName: `${id}_retry_success` 
			});
			if(window.mereos.globalCallback) {
				window.mereos.globalCallback({ 
					type:'success',
					message: `system_diagnostic_retry_success` ,
					code:50010
				});
			}
		} else {
			if(window.mereos.globalCallback) {
				window.mereos.globalCallback({ 
					type:'error',
					message: `system_diagnostic_retry_failed` ,
					code:40066
				});
			}
			registerEvent({ 
				eventType: 'error', 
				notify: false, 
				eventName: `${id}_retry_failed` 
			});
		}
		
		return result;
	} catch (error) {
		logger.error(`Error retrying ${id}:`, error);
		sentryExceptioMessage(error,{type:'error',message:`Error retrying ${id}:`});

		setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, false);
		return false;
	}
};

const getFailedDiagnostics = () => {
	const failedItems = [];
	const diagnosticItems = ['webcam', 'microphone', 'location'];
	
	diagnosticItems.forEach(itemId => {
		const statusIcon = window.mereos.shadowRoot.getElementById(`${itemId}StatusIcon`);
		if (!statusIcon) return;
		
		const currentIconPathname = new URL(statusIcon.src).pathname;
		const failureIconPathname = new URL(failureIconMap[itemId] || '').pathname;
		
		if (currentIconPathname === failureIconPathname) {
			failedItems.push(itemId);
		}
	});
	
	return failedItems;
};

const LOCATION_HINT_KEYS = {
	denied: 'location_permission_blocked',
	unavailable: 'location_unavailable_on_device',
	timeout: 'location_unavailable_on_device',
	unsupported: 'location_not_working',
};

const updateLocationHint = (isSuccess) => {
	const hint = window.mereos.shadowRoot?.getElementById('locationHint');
	if (!hint) return;
	const key = isSuccess ? null : LOCATION_HINT_KEYS[getLastLocationError()];
	hint.dataset.key = key || '';
	hint.textContent = key ? i18next.t(key) : '';
	hint.hidden = !key;
};

const setElementStatus = (id, status, isSuccess) => {
	if (id === 'location') updateLocationHint(!!isSuccess);
	const statusIcon = window.mereos.shadowRoot.getElementById(`${id}StatusIcon`);
	const statusLoading = window.mereos.shadowRoot.getElementById(`${id}StatusLoading`);
	if (!statusIcon || !statusLoading) {
		return;
	}
	statusIcon.src = isSuccess ? status.success : status.failure;
	statusLoading.src = isSuccess ? `${ASSET_URL}/checkmark-rounded-green.png` : `${ASSET_URL}/x-circle.png`;
};

const updateContinueButtonState = () => {
	const renderedItems = window.mereos.shadowRoot.querySelectorAll('.diagnostic-item');

	const allDiagnosticsPassed = Array.from(renderedItems).every(item => {
		const itemId = item.id.replace('DiagnosticItem', '');
		const statusIcon = window.mereos.shadowRoot.getElementById(`${itemId}StatusIcon`);
		if (!statusIcon) return false;

		const currentIconPathname = new URL(statusIcon.src).pathname;
		const expectedIconPathname = new URL(successIconMap[itemId] || '').pathname;

		return currentIconPathname === expectedIconPathname;
	});

	const continueBtn = window.mereos.shadowRoot.getElementById('diagnosticContinueBtn');
	if (continueBtn) {
		// Empty item lists pass every(), so also require the profile and a finished run.
		continueBtn.disabled = !initialChecksDone || !isSecureProfileLoaded() || !allDiagnosticsPassed;
	}
};

const updateRefreshButtonVisibility = () => {
	const refreshBtn = window.mereos.shadowRoot.getElementById('diagnosticRefreshBtn');
	const continueBtn = window.mereos.shadowRoot.getElementById('diagnosticContinueBtn');
	
	if (!refreshBtn || !continueBtn) return;
	
	const failedDiagnostics = getFailedDiagnostics();
	
	if (failedDiagnostics.length > 0) {
		refreshBtn.style.display = 'block';
		continueBtn.style.display = 'none';
	} else {
		refreshBtn.style.display = 'none';
		continueBtn.style.display = 'block';
	}
};

const startLocationMonitoring = () => {
	if (locationMonitorInterval) return;

	let lookupInFlight = false;
	locationMonitorInterval = setInterval(async () => {
		// A lookup can take up to ~25s now; don't stack a new one every 2s.
		if (lookupInFlight) return;
		lookupInFlight = true;
		try {
			const location = await getLocation();

			setElementStatus('location', { 
				success: locationGreen, 
				failure: locationRed 
			}, !!location);

			if (!location) {
				if (!locationErrorRegistered) {
					registerEvent({ 
						eventType: 'error', 
						notify: false, 
						eventName: 'location_not_working' 
					});
					if(window.mereos.globalCallback) {
						window.mereos.globalCallback({ 
							type:'error',
							message: `location_not_working` ,
							code:40036
						});
					}
					locationErrorRegistered = true;
				}
			} else {
				locationErrorRegistered = false;
				updatePersistData('session', { location });
			}

			updateContinueButtonState();
			updateRefreshButtonVisibility();
		} catch (error) {
			sentryExceptioMessage(error,{type:'error',message:`Error during location monitoring`});
			logger.error('Error during location monitoring:', error);
		} finally {
			lookupInFlight = false;
		}
	}, 2000);
};

const stopLocationMonitoring = () => {
	if (locationMonitorInterval) {
		clearInterval(locationMonitorInterval);
		locationMonitorInterval = null;
		locationErrorRegistered = false;
	}
};

export const SystemDiagnostics = async (tab1Content) => {
	if (!tab1Content) {
		logger.error('Element with id "runSystemDiagnostics" not found.');
		return;
	}
	const runId = ++activeRunId;
	const isStale = () => runId !== activeRunId;
	const stopStream = (stream) => stream?.getTracks?.().forEach(track => track.stop());
	initialChecksDone = false;
	renderUI(tab1Content);

	try {
		const candidateAssessment = getSecureFeatures();
		const secureFeatures = candidateAssessment?.entities || [];
		const recordVideo = secureFeatures.some(entity => entity.key === 'record_video' || entity.key === 'record_room');
		const recordAudio = secureFeatures.some(entity => entity.key === 'record_audio');
		const trackLocation = secureFeatures.some(entity => entity.key === 'track_location');

		const promises = [];

		if (recordVideo) {
			promises.push(checkCamera().then(stream => {
				if (isStale()) { stopStream(stream); return stream; }
				cameraStream = stream; 
				setElementStatus('webcam', { success: videoGreen, failure: videoRed }, stream);
				if (!stream) {
					if(window.mereos.globalCallback) {
						window.mereos.globalCallback({ 
							type:'error',
							message: `webcam_not_working` ,
							code:40038
						});
					}
					registerEvent({eventType: 'error', notify: false, eventName: 'webcam_not_working'});
				}
				return stream;
			}));
		} else {
			setElementStatus('webcam', { success: videoGreen, failure: videoRed }, true);
		}

		if (recordAudio) {
			promises.push(checkMicrophone().then(stream => {
				if (isStale()) { stopStream(stream); return stream; }
				audioStream = stream; 
				setElementStatus('microphone', { success: microPhoneGreen, failure: microPhoneRed }, stream);
				if (!stream) {
					if(window.mereos.globalCallback) {
						window.mereos.globalCallback({ 
							type:'error',
							message: `microphone_not_working` ,
							code:40039
						});
					}
					registerEvent({eventType: 'error', notify: false, eventName: 'microphone_not_working'});
				}
				return stream;
			}));
		} else {
			setElementStatus('microphone', { success: microPhoneGreen, failure: microPhoneRed }, true);
		}

		if (trackLocation) {
			promises.push(getLocation().then(location => {
				if (isStale()) return location;
				updatePersistData('session', { location });
				setElementStatus('location', { success: locationGreen, failure: locationRed }, location);
				if (!location) {
					if(window.mereos.globalCallback) {
						window.mereos.globalCallback({ 
							type:'error',
							message: `location_not_working` ,
							code:40040
						});
					}
					registerEvent({eventType: 'error', notify: false, eventName: 'location_not_working'});
					locationErrorRegistered = true;
				}
				startLocationMonitoring();
				return location;
			}));
		} else {
			setElementStatus('location', { success: locationGreen, failure: locationRed }, true);
		}

		await Promise.all(promises);
		if (isStale()) return;
        
		if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
		if (audioStream) audioStream.getTracks().forEach(track => track.stop());

		initialChecksDone = true;
		updateContinueButtonState();
		updateRefreshButtonVisibility();
    
	} catch (error) {
		if (!isStale()) {
			initialChecksDone = true;
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		}
		sentryExceptioMessage(error,{type:'error',message:`Error running diagnostics`});
		logger.error('Error running diagnostics:', error);
	} finally {
		if (!isStale()) {
			if (cameraStream) cameraStream.getTracks().forEach(track => track.stop());
			if (audioStream) audioStream.getTracks().forEach(track => track.stop());
		}
	}
};

const updateDiagnosticText = () => {
	if (!window.mereos || !window.mereos.shadowRoot) return;
	const diagnosticItems = ['webcam', 'microphone', 'location'];
	let microphoneImg = window.mereos.shadowRoot.getElementById('microphone-img');

	diagnosticItems.forEach(item => {
		const labelElement = window.mereos.shadowRoot.querySelector(`#${item}DiagnosticItem label`);
		if (labelElement) {
			labelElement.textContent = i18next.t(item);
		}
	});

	if(microphoneImg){
		microphoneImg.src = `${ASSET_URL}/microphone-${i18next.language || 'en'}.svg`;
	}

	const heading = window.mereos.shadowRoot.querySelector('.heading');
	if (heading) {
		heading.textContent = i18next.t('system_diagnostics');
	}

	const description = window.mereos.shadowRoot.querySelector('.description');
	if (description) {
		description.textContent = i18next.t('system_diagnostics_msg');
	}
    
	const continueBtn = window.mereos.shadowRoot.getElementById('diagnosticContinueBtn');
	if (continueBtn) {
		continueBtn.textContent = i18next.t('continue');
	}

	const locationHint = window.mereos.shadowRoot.getElementById('locationHint');
	if (locationHint?.dataset.key) {
		locationHint.textContent = i18next.t(locationHint.dataset.key);
	}
	
	const refreshBtn = window.mereos.shadowRoot.getElementById('diagnosticRefreshBtn');
	if (refreshBtn) {
		refreshBtn.innerHTML = `
			${i18next.t('refresh')}
		`;
	}
};

i18next.on('languageChanged', () => {
	updateDiagnosticText();
});