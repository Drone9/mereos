import i18next from 'i18next';
import { detectIncognito } from 'detectincognitojs';

import { 
	getExtensionsList,
	getSecureFeatures, 
	logger, 
	registerEvent, 
	sentryExceptioMessage, 
	updatePersistData 
} from '../utils/functions';
import { ASSET_URL } from '../utils/constant';
import { showTab } from '../ExamsPrechecks';

const extensionGreen = `${ASSET_URL}/extension-green.svg`;
const incognitoGreen = `${ASSET_URL}/incognito-green.svg`;
const extensionRed = `${ASSET_URL}/extension-red-icon.svg`;
const incognitoRed = `${ASSET_URL}/incognito-red.svg`;

const successIconMap = {
	extensions: extensionGreen,
	incognito: incognitoGreen
};

const failureIconMap = {
	extensions: extensionRed,
	incognito: incognitoRed
};

let detectedExtensionNames = [];
let extensionError = '';
let incognitoError = '';

const renderUI = (tabContent) => {
	const candidateAssessment = getSecureFeatures();
	const secureFeatures = candidateAssessment?.entities || [];
	const checkExtensions = secureFeatures.some(entity => entity.key === 'disable_tampering');
	const checkIncognitoMode = secureFeatures.some(entity => entity.key === 'allow_incognito_mode');

	let securityItemsHTML = '';
    
	if (checkExtensions) {
		securityItemsHTML += createSecurityItemHTML('extensions', i18next.t('detect_extensions'));
	}
	if (checkIncognitoMode) {
		securityItemsHTML += createSecurityItemHTML('incognito', i18next.t('allow_incognito_mode'));
	}

	const html = `
    <div class="browswer-security-test-screen">
        <h1 class="heading">${i18next.t('browser_security_check')}</h1>
        <div class="container-box">
            <div class="container">
                <div class="container-top">
                    <label class="description">${i18next.t('browser_security_check_msg')}</label>
                </div>
                <div class="container-prompt">
                    <img src="${ASSET_URL}/extension-image.png" alt="" width="400px" class="browser-prompt-image" id="security-img">
                </div>
                <div class="container-middle">
                    <div class="box-section">
                        ${securityItemsHTML}
                    </div>
                    <div id="errorMessage" style="color: #c33; margin-top: 15px; display: none;font-size: 15px;"></div>
                    <div class="button-section">
                        <button class="orange-hollow-btn" id="securityRefreshBtn" style="display: none;">
                            ${i18next.t('refresh')}
                        </button>
                        <button class="orange-filled-btn" id="securityContinueBtn" disabled>
                            ${i18next.t('continue')}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    `;

	tabContent.innerHTML = html;

	window.mereos.shadowRoot.getElementById('securityRefreshBtn')?.addEventListener('click', async () => {
		await retryAllFailedSecurityChecks();
	});

	window.mereos.shadowRoot.getElementById('securityContinueBtn')?.addEventListener('click', () => {
		registerEvent({ eventType: 'success', notify: false, eventName: 'browser_security_passed' });
		updatePersistData('preChecksSteps', { browserSecurity: true });
		showTab('Prevalidationinstruction');
	});

	addSecurityItemClickEvents();
};

const createSecurityItemHTML = (id, label) => {
	const statusIconMap = {
		extensions: 'extension-gray-icon.svg',
		incognito: 'incognito-gray.svg'
	};

	return `
    <div class="diagnostic-item grey-box" id="${id}SecurityItem">
        <div class="grey-box-right">
            <img id="${id}StatusIcon" src="${ASSET_URL}/${statusIconMap[id] || 'extension-gray-icon.svg'}" alt="">
            <label>${label}</label>
        </div>
        <div class="grey-box-left">
            <img id="${id}StatusLoading" src="${ASSET_URL}/loading-gray.svg" alt="">
        </div>
    </div>
    `;
};

const addSecurityItemClickEvents = () => {
	const handleSecurityItemClick = (id, checkFunction) => {
		const element = window.mereos.shadowRoot.getElementById(`${id}SecurityItem`);
		if (!element) {
			return;
		}
        
		element.addEventListener('click', async () => {
			const result = await checkFunction();
			setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, result);
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		});
	};

	handleSecurityItemClick('extensions', checkExtensions);
	handleSecurityItemClick('incognito', checkIncognitoMode);
};

const setElementStatus = (id, status, isSuccess) => {
    
	const securityItem = window.mereos?.shadowRoot?.getElementById(`${id}SecurityItem`);
	const statusIcon = window.mereos?.shadowRoot?.getElementById(`${id}StatusIcon`);
	const statusLoading = window.mereos?.shadowRoot?.getElementById(`${id}StatusLoading`);
    
	if (!securityItem || !statusIcon || !statusLoading) {
		return;
	}

	securityItem.dataset.checkCompleted = 'true';
	securityItem.dataset.checkSuccess = isSuccess.toString();
    
	statusIcon.src = isSuccess ? status.success : status.failure;
	statusLoading.src = isSuccess ? `${ASSET_URL}/checkmark-rounded-green.png` : `${ASSET_URL}/x-circle.png`;
};

const updateContinueButtonState = () => {    
	if (!window.mereos?.shadowRoot) {
		return;
	}

	const continueBtn = window.mereos.shadowRoot.getElementById('securityContinueBtn');
	if (!continueBtn) {
		return;
	}

	const securityItems = window.mereos.shadowRoot.querySelectorAll('#extensionsSecurityItem, #incognitoSecurityItem');
    
	if (securityItems.length === 0) {
		continueBtn.disabled = false;
		return;
	}

	let allSecurityChecksPassed = true;
    
	Array.from(securityItems).forEach(item => {
		const itemId = item.id;
		const isCompleted = item.dataset.checkCompleted === 'true';
		const isSuccess = item.dataset.checkSuccess === 'true';

		if (!isCompleted || !isSuccess) {
			allSecurityChecksPassed = false;
		} else {
			logger.success(`✅ ${itemId} passed check`);
		}
	});

	continueBtn.disabled = !allSecurityChecksPassed;
};

const retryAllFailedSecurityChecks = async () => {
	const refreshBtn = window.mereos.shadowRoot.getElementById('securityRefreshBtn');
	const continueBtn = window.mereos.shadowRoot.getElementById('securityContinueBtn');
	
	if (refreshBtn && continueBtn) {
		refreshBtn.disabled = true;
		continueBtn.disabled = true;
		
		const originalText = refreshBtn.textContent;
		refreshBtn.textContent = i18next.t('retrying');

		// Hide the previous error while retrying; the checks show it again if they still fail.
		const errorMessageElement = window.mereos.shadowRoot.getElementById('errorMessage');
		if (errorMessageElement) {
			errorMessageElement.textContent = '';
			errorMessageElement.style.display = 'none';
		}

		try {
			const failedSecurityChecks = getFailedSecurityChecks();
			
			const retryPromises = [];
			
			if (failedSecurityChecks.includes('extensions')) {
				retryPromises.push(retrySecurityCheck('extensions', checkExtensions));
			}
			
			if (failedSecurityChecks.includes('incognito')) {
				retryPromises.push(retrySecurityCheck('incognito', checkIncognitoMode));
			}
			
			await Promise.all(retryPromises);
			
			registerEvent({ 
				eventType: 'info', 
				notify: false, 
				eventName: 'security_checks_retry_attempted' 
			});
			
		} catch (error) {
			sentryExceptioMessage(error,{
				type: 'error', 
				message: 'Error retrying security checks' , 
			});
			logger.error('Error retrying security checks:', error);
		} finally {
			refreshBtn.textContent = originalText;
			refreshBtn.disabled = false;
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		}
	}
};

const retrySecurityCheck = async (id, checkFunction) => {
	const statusIcon = window.mereos.shadowRoot.getElementById(`${id}StatusIcon`);
	const statusLoading = window.mereos.shadowRoot.getElementById(`${id}StatusLoading`);
	
	if (!statusIcon || !statusLoading) {
		return false;
	}
	
	statusIcon.src = `${ASSET_URL}/${id === 'extensions' ? 'extension-gray-icon.svg' : 'incognito-gray.svg'}`;
	statusLoading.src = `${ASSET_URL}/loading-gray.svg`;
	
	try {
		const result = await checkFunction();
		
		setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, result);
		
		if (result) {
			registerEvent({ 
				eventType: 'success', 
				notify: false, 
				eventName: `${id}_security_retry_success` 
			});
			window.mereos.globalCallback({ 
				type:'success',
				message: `browser_security_retry_success`,
				code:50012
			});
		} else {
			registerEvent({ 
				eventType: 'error', 
				notify: false, 
				eventName: `${id}_security_retry_failed` 
			});
			window.mereos.globalCallback({ 
				type:'error',
				message: `browser_security_retry_failed`,
				code:40044
			});
		}
		
		return result;
	} catch (error) {
		sentryExceptioMessage(error,{
			type: 'error', 
			message: `Error retrying ${id} security check:` , 
		});
		logger.error(`Error retrying ${id} security check:`, error);
		setElementStatus(id, { success: successIconMap[id], failure: failureIconMap[id] }, false);
		return false;
	}
};

const getFailedSecurityChecks = () => {
	const failedItems = [];
	const securityItems = ['extensions', 'incognito'];
	
	securityItems.forEach(itemId => {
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

const updateRefreshButtonVisibility = () => {
	const refreshBtn = window.mereos.shadowRoot.getElementById('securityRefreshBtn');
	const continueBtn = window.mereos.shadowRoot.getElementById('securityContinueBtn');
	
	if (!refreshBtn || !continueBtn) return;
	
	const failedSecurityChecks = getFailedSecurityChecks();
	
	if (failedSecurityChecks.length > 0) {
		refreshBtn.style.display = 'block';
		continueBtn.style.display = 'none';
	} else {
		refreshBtn.style.display = 'none';
		continueBtn.style.display = 'block';
	}
};

// A missing extension fails almost instantly, so this only matters for installed ones: with
// many probes in flight an installed extension can take well over 50ms to answer, and a short
// timeout made detection flaky (sometimes detected, sometimes not).
const EXTENSION_PROBE_TIMEOUT_MS = 1500;

// Sentry (breadcrumbs, tracing, replay) and monitoring scripts on the host page wrap
// window.fetch, and running ~5000 probes through those wrappers froze the page for about a
// second. A blank iframe's fetch is the browser's own and makes the same requests.
const createProbeFetch = () => {
	const fallback = { probeFetch: window.fetch.bind(window), release: () => {} };
	try {
		const frame = document.createElement('iframe');
		frame.style.display = 'none';
		frame.setAttribute('aria-hidden', 'true');
		frame.tabIndex = -1;
		document.body.appendChild(frame);

		const frameFetch = frame.contentWindow?.fetch;
		if (typeof frameFetch !== 'function') {
			frame.remove();
			return fallback;
		}
		return { probeFetch: frameFetch.bind(frame.contentWindow), release: () => frame.remove() };
	} catch {
		return fallback;
	}
};

const detectExtension = async (extension, probeFetch = window.fetch.bind(window)) => {
	const controller = new AbortController();
	const timeoutId = setTimeout(() => controller.abort(), EXTENSION_PROBE_TIMEOUT_MS);

	try {
		const url = `chrome-extension://${extension.id}/${extension.file}`;

		const response = await probeFetch(url, {
			method: 'HEAD',
			signal: controller.signal,
			cache: 'no-store' 
		});

		clearTimeout(timeoutId);
		return { 
			...extension, 
			detected: true,
			status: response.status 
		};
	} catch (error) {
		// Expected for every extension that isn't installed (thousands per check): not an error,
		// so it is not sent to Sentry.
		clearTimeout(timeoutId); 
		controller.abort(); 
		return { 
			...extension, 
			detected: false,
			error: error.name 
		};
	}
};

const displayErrorMessage = () => {
	const errorMessageElement = window.mereos?.shadowRoot?.getElementById('errorMessage');
	if (!errorMessageElement) return;

	let errorText = '';

	if (extensionError) {
		if (extensionError === 'please_disable_your_browser_extensions' && detectedExtensionNames.length > 0) {
			if (detectedExtensionNames.length === 1) {
				errorText = i18next.t('please_disable_your_browser_extensions') + `: ${detectedExtensionNames[0]}`;
			} else {
				const extensionNames = detectedExtensionNames.join(', ');
				errorText = i18next.t('please_disable_your_browser_extensions') + `: ${extensionNames}`;
			}
		} else {
			errorText = i18next.t(extensionError);
		}
	} else if (incognitoError) {
		errorText = i18next.t(incognitoError);
	}

	if (errorText) {
		errorMessageElement.textContent = errorText;
		errorMessageElement.style.display = 'block';
	} else {
		errorMessageElement.style.display = 'none';
	}
};

const detectExtensionsBatch = async (extensions, batchSize = 50) => {
	const detected = [];
	const { probeFetch, release } = createProbeFetch();

	try {
		for (let i = 0; i < extensions.length; i += batchSize) {
			const batch = extensions.slice(i, i + batchSize);
			const results = await Promise.allSettled(
				batch.map(ext => detectExtension(ext, probeFetch))
			);
			
			const batchDetected = results
				.filter(r => r.status === 'fulfilled' && r.value.detected)
				.map(r => r.value);
			
			detected.push(...batchDetected);
			
			// Keep scanning: stopping at the first hit reported only part of the installed
			// extensions, so after disabling those a retry found the next ones.
			await new Promise(resolve => setTimeout(resolve, 0));
		}
	} finally {
		// Only after every probe has settled: removing the frame cancels its in-flight requests.
		release();
	}

	return detected;
};

const checkExtensions = async () => {
	try {
		const extensionsList = await getExtensionsList();
		// The S3 list is edited outside this codebase, so skip entries without the expected
		// { name, file } shape instead of failing the check for everyone.
		const extensionArray = Object.entries(extensionsList || {})
			.filter(([, data]) => data && typeof data.name === 'string' && typeof data.file === 'string')
			.map(([id, data]) => ({
				id,
				name: data.name,
				file: data.file
			}));

		const detected = await detectExtensionsBatch(extensionArray, 50);

		if (detected.length > 0) {
			// Several names are listed under more than one id (e.g. "Dark Mode").
			detectedExtensionNames = [...new Set(detected.map(ext => ext.name))];
			extensionError = 'please_disable_your_browser_extensions';
			displayErrorMessage();
			window.mereos.globalCallback({ 
				type:'error',
				message: 'extensions_detected',
				code:40045
			});
			registerEvent({ eventType: 'error', notify: false, eventName: 'extensions_detected' });
			return false;
		} else {
			extensionError = '';
			detectedExtensionNames = [];
			displayErrorMessage();
			return true;
		}
	} catch (error) {
		logger.error('Extension check failed:', error);
		extensionError = 'extension_check_failed_please_try_again';
		displayErrorMessage();
		sentryExceptioMessage(error,{
			type: 'error', 
			message: 'Extension check failed please try again', 
		});
		window.mereos.globalCallback({ 
			type:'error',
			message: 'extension_check_failed',
			code:40046
		});
		registerEvent({ eventType: 'error', notify: false, eventName: 'extension_check_failed' });
		return false;
	}
};

const checkIncognitoMode = async () => {
	try {
		const { isPrivate, browserName } = await detectIncognito();

		if (!isPrivate) {
			incognitoError = 'please_open_incognito_mode_to_continue';
			displayErrorMessage();
			registerEvent({
				eventType: 'error',
				notify: false,
				eventName: 'standard_browser_mode_detected',
				details: { browserName }
			});
			window.mereos.globalCallback({ 
				type:'error',
				message: 'standard_browser_mode_detected',
				code:40047
			});
			return false;
		} else {
			incognitoError = '';
			displayErrorMessage();
			registerEvent({
				eventType: 'success',
				notify: false,
				eventName: 'incognito_mode_detected',
				details: { browserName }
			});
			return true;
		}
	} catch (error) {
		sentryExceptioMessage(error,{
			type: 'error', 
			message: 'Incognito detection failed:', 
		});
		logger.error('Incognito detection failed:', error);
		return true;
	}
};

export const BrowserSecurity = async (tabContent) => {
	if (!tabContent) {
		logger.error('Element for browser security check not found.');
		return;
	}

	logger.success('Browser security check initialized');
	renderUI(tabContent);

	try {
		const candidateAssessment = getSecureFeatures();
		const secureFeatures = candidateAssessment?.entities || [];
		const checkExtension = secureFeatures.some(entity => entity.key === 'disable_tampering');
		const checkIncognito = secureFeatures.some(entity => entity.key === 'allow_incognito_mode');

		const promises = [];

		if (checkExtension) {
			promises.push(checkExtensions().then(result => {
				setElementStatus('extensions', { success: extensionGreen, failure: extensionRed }, result);
				return result;
			}));
		} else {
			setElementStatus('extensions', { success: extensionGreen, failure: extensionRed }, true);
		}

		if (checkIncognito) {
			promises.push(checkIncognitoMode().then(result => {
				setElementStatus('incognito', { success: incognitoGreen, failure: incognitoRed }, result);
				return result;
			}));
		} else {
			setElementStatus('incognito', { success: incognitoGreen, failure: incognitoRed }, true);
		}

		await Promise.all(promises);
		setTimeout(() => {
			updateContinueButtonState();
			updateRefreshButtonVisibility();
		}, 100);
    
	} catch (error) {
		sentryExceptioMessage(error,{
			type: 'error', 
			message: 'Error running browser security checks:', 
		});
		logger.error('Error running browser security checks:', error);
	}
};

const updateSecurityText = () => {
	if (!window.mereos || !window.mereos.shadowRoot) return;
    
	const extensionLabel = window.mereos.shadowRoot.querySelector('#extensionsSecurityItem label');
	if (extensionLabel) {
		extensionLabel.textContent = i18next.t('detect_extensions');
	}

	const incognitoLabel = window.mereos.shadowRoot.querySelector('#incognitoSecurityItem label');
	if (incognitoLabel) {
		incognitoLabel.textContent = i18next.t('allow_incognito_mode');
	}

	const heading = window.mereos.shadowRoot.querySelector('.heading');
	if (heading) {
		heading.textContent = i18next.t('browser_security_check');
	}

	const description = window.mereos.shadowRoot.querySelector('.description');
	if (description) {
		description.textContent = i18next.t('browser_security_check_msg');
	}
    
	const btnText = window.mereos.shadowRoot.querySelector('.orange-filled-btn');
	if (btnText) {
		btnText.textContent = i18next.t('continue');
	}
	
	const refreshBtn = window.mereos.shadowRoot.getElementById('securityRefreshBtn');
	if (refreshBtn) {
		refreshBtn.textContent = i18next.t('refresh');
	}

	displayErrorMessage();
};

i18next.on('languageChanged', () => {
	updateSecurityText();
});