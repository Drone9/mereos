import i18next from 'i18next';
import { addSectionSessionRecord, cleanupZendeskWidget, convertDataIntoParse, getAuthenticationToken, getPrecheckCompletionFailure, getSecureFeatures, getVideoIdForStep, handlePreChecksRedirection, initializeI18next, loadNotyfCss, loadZendeskWidget, logger, normalizeLanguage, registerEvent, resetSessionAttemptFlags, sentryExceptioMessage, setChatOpenState, showToast, switchLanguageWithTransition, updatePersistData, updateThemeColor } from '../utils/functions';
import { browserSecurityCss, examPreprationCss,identityCardCss,identityStepsCss,IdentityVerificationScreenFiveCss,IdentityVerificationScreenFourCss,IdentityVerificationScreenOneCss,IdentityVerificationScreenThreeCss,IdentityVerificationScreenTwoCss,  MobileProctoringCss,  modalCss, preValidationCss, spinner, startRecordingCSS, systemDiagnosticCss, systemRequirementCss } from '../utils/styles';
import { ASSET_URL, SYSTEM_REQUIREMENT_STEP, examPreparationSteps, languages, systemDiagnosticSteps, preChecksSteps, BROWSER_SECURTIY_STEP, prechecksIncompleteError, tokenExpiredError } from '../utils/constant';
import { IdentityCardRequirement } from '../IdentityCardRequirement';
import { SystemDiagnostics } from '../SystemDiagnostic';
import { IdentityVerificationScreenOne } from '../IdentityVerificationScreenOne';
import { IdentityVerificationScreenTwo } from '../IdentityVerificationScreenTwo';
import { IdentityVerificationScreenThree } from '../IdentityVerificationScreenThree';
import { MobileProctoring } from '../MobileProctoring';
import { IdentityVerificationScreenFive } from '../IdentityVerificationScreenFive';
import { IdentityVerificationScreenFour } from '../IdentityVerificationScreenFour';
import { PrevalidationInstructions } from '../PrevalidationInstructions';
import { ExamPreparation } from '../ExamPreparation';
import Talk from 'talkjs';
import { removeScreenSkeleton, showScreenSkeleton, skeletonCss } from '../utils/skeleton';
import { changeCandidateAssessmentStatus } from '../services/candidate-assessment.services';
import { SystemRequirement } from '../SystemRequirement';
import interact from 'interactjs';
import { BrowserSecurity } from '../BrowserSecurity';

export const destroyPrechecksUi = () => {
	stopTokenCheck();
	const library = document.getElementById('mereos-library');
	if (library) {
		library.remove();
	}
	if (window.mereos?.cleanupPrevalidationTimers) {
		window.mereos.cleanupPrevalidationTimers();
		window.mereos.cleanupPrevalidationTimers = null;
	}
	if (window.mereos) {
		window.mereos.dom = null;
		window.mereos.shadowRoot = null;
	}
	document.body.classList.remove('modal-active');
	if (window.mereos?.cleanupLanguageDropdown) {
		window.mereos.cleanupLanguageDropdown();
		window.mereos.cleanupLanguageDropdown = null;
	}
};

export const initShadowDOM = () => {
	const existingLibrary = document.getElementById('mereos-library');
	if (existingLibrary) {
		const hasModal = window.mereos?.shadowRoot?.getElementById('precheck-modal');
		if (hasModal && window.mereos?.dom?.modal) {
			return;
		}
		destroyPrechecksUi();
	}

	if (!document.getElementById('mereos-library')) {
		const libraryDOM = document.createElement('div');
		libraryDOM.className = 'mereos-library';
		libraryDOM.id = 'mereos-library';

		window.mereos.shadowRoot = libraryDOM.attachShadow({ mode: 'closed' });

		const mainStylying = document.createElement('style');
		mainStylying.textContent = `
			${spinner}
			${skeletonCss}
			${examPreprationCss} 
			${modalCss} 
			${systemDiagnosticCss} 
			${preValidationCss} 
			${IdentityVerificationScreenOneCss} 
			${identityStepsCss} 
			${IdentityVerificationScreenTwoCss} 
			${IdentityVerificationScreenThreeCss} 
			${IdentityVerificationScreenFourCss} 
			${IdentityVerificationScreenFiveCss} 
			${MobileProctoringCss}
			${identityCardCss}
			${systemRequirementCss}
			${startRecordingCSS}
			${browserSecurityCss}`;

		window.mereos.shadowRoot.appendChild(mainStylying);

		const modal = document.createElement('div');
		modal.className = 'modal';
		modal.id = 'precheck-modal';

		const modalContent = document.createElement('div');
		modalContent.className = 'modal-content';

		const tabsContainer = document.createElement('div');
		tabsContainer.className = 'tabs-container';

		const tabContentsWrapper = document.createElement('div');
		tabContentsWrapper.className = 'tab-contents-wrapper';

		const tabConfigs = [
			'ExamPreparation',
			'IdentityCardRequirement',
			'runSystemDiagnostics',
			'SystemRequirements',
			'IdentityVerificationScreenOne',
			'IdentityVerificationScreenTwo',
			'IdentityVerificationScreenThree',
			'IdentityVerificationScreenFour',
			'IdentityVerificationScreenFive',
			'Prevalidationinstruction',
			'MobileProctoring',
			'BrowserSecurity'
		];

		tabConfigs.forEach(tabId => {
			const tabContent = document.createElement('div');
			tabContent.className = 'tab-content';
			tabContent.id = tabId;
			tabContentsWrapper.appendChild(tabContent);
		});

		modalContent.appendChild(tabsContainer);
		modalContent.appendChild(tabContentsWrapper);
		modal.appendChild(modalContent);
		window.mereos.shadowRoot.appendChild(modal);

		window.mereos = window.mereos || {};
		window.mereos.dom = {
			libraryDOM,
			modal,
			containers: {
				ExamPreparation: window.mereos.shadowRoot.querySelector('#ExamPreparation'),
				IdentityCardRequirement: window.mereos.shadowRoot.querySelector('#IdentityCardRequirement'),
				SystemDiagnostics: window.mereos.shadowRoot.querySelector('#runSystemDiagnostics'),
				SystemRequirement: window.mereos.shadowRoot.querySelector('#SystemRequirements'),
				BrowserSecurity: window.mereos.shadowRoot.querySelector('#BrowserSecurity'),
				IdentityVerificationScreenOne: window.mereos.shadowRoot.querySelector('#IdentityVerificationScreenOne'),
				IdentityVerificationScreenTwo: window.mereos.shadowRoot.querySelector('#IdentityVerificationScreenTwo'),
				IdentityVerificationScreenThree: window.mereos.shadowRoot.querySelector('#IdentityVerificationScreenThree'),
				IdentityVerificationScreenFour: window.mereos.shadowRoot.querySelector('#IdentityVerificationScreenFour'),
				IdentityVerificationScreenFive: window.mereos.shadowRoot.querySelector('#IdentityVerificationScreenFive'),
				Prevalidationinstruction: window.mereos.shadowRoot.querySelector('#Prevalidationinstruction'),
				MobileProctoring: window.mereos.shadowRoot.querySelector('#MobileProctoring')
			}
		};

		document.body.appendChild(libraryDOM);
	}
};


export const initializeLiveChat = () => {
	let unreadCount = 0;
	let chatContainer = null;
	let isChatOpen = false; // Track chat open state

	const isLoggedIn = !!getAuthenticationToken();
	const getSecureFeature = getSecureFeatures();
	const secureFeatures = getSecureFeature?.entities || [];
	const hasChatBot = secureFeatures?.some(entity => entity.key === 'live_chat');

	if (!isLoggedIn || !hasChatBot) return;

	const existingChatIcon = document.getElementById('chat-icon-wrapper');
	const existingChatContainer = document.getElementById('talkjs-container');
  
	if (existingChatIcon) {
		existingChatIcon.style.display = 'flex';
		if (existingChatContainer) {
			existingChatContainer.style.display = 'none';
		}
		return;
	}

	document.body.insertAdjacentHTML('beforeend', `
    <div id="chat-icon-wrapper" class="chat-icon-wrapper" style="position: fixed; bottom: 20px; right: 20px; z-index: 999999999999999999999; cursor: grab; width: 50px; height: 50px; user-select: none;background: var(--theme-color);padding: 5px;display: flex;border-radius: 50%;justify-content: center;align-items: center;display:flex">
      <img id="chat-icon" class="chat-icon" src="${ASSET_URL}/live-chat-icon.svg" alt="Chat Icon" style="width: 70%; height: 94%;">
      <div id="notification-badge" class="notification-badge" style="position: absolute; top: -5px; right: -5px; background-color: #FF4136; border-radius: 50%; width: 12px; height: 12px; display: none; box-shadow: 0 0 0 2px white;"></div>
    </div>
  `);

	document.body.insertAdjacentHTML('beforeend', `
    <div id="talkjs-container" class="live-chat-container" style="width: 350px; height: 400px; position: fixed; bottom: 100px; right: 20px; z-index: 999999999999999999999; background-color: white; border: 1px solid #ccc; border-radius: 8px; box-shadow: 0px 4px 6px rgba(0, 0, 0, 0.1); display: none;"></div>
  `);

	const chatIconWrapper = document.getElementById('chat-icon-wrapper');
	const notificationBadge = document.getElementById('notification-badge');
	chatContainer = document.getElementById('talkjs-container');

	const positions = {
		icon: { x: 0, y: 0 },
		container: { x: 0, y: 0 }
	};

	interact(chatIconWrapper).draggable({
		cursorChecker: () => 'grabbing',
		modifiers: [
			interact.modifiers.restrict({
				restriction: 'parent',
				endOnly: false,
				elementRect: { top: 0, left: 0, bottom: 1, right: 1 }
			})
		],
		listeners: {
			start() {
				chatIconWrapper.style.cursor = 'grabbing';
			},
			move(event) {
				positions.icon.x += event.dx;
				positions.icon.y += event.dy;
				positions.container.x += event.dx;
				positions.container.y += event.dy;

				chatIconWrapper.style.transform = `translate(${positions.icon.x}px, ${positions.icon.y}px)`;
				chatContainer.style.transform = `translate(${positions.container.x}px, ${positions.container.y}px)`;
			},
			end() {
				chatIconWrapper.style.cursor = 'grab';
			}
		}
	});

	interact(chatContainer).draggable({
		enabled: false
	});

	let clickStartTime = 0;
	let isDragging = false;

	chatIconWrapper.addEventListener('mousedown', (e) => {
		e.stopPropagation();
		clickStartTime = Date.now();
		isDragging = false;
	});

	chatIconWrapper.addEventListener('mousemove', () => {
		if (Date.now() - clickStartTime > 50) {
			isDragging = true;
		}
	});

	chatIconWrapper.addEventListener('click', (e) => {
		e.stopPropagation();
		if (!isDragging && Date.now() - clickStartTime < 200) {
			isChatOpen = chatContainer.style.display === 'none';
			chatContainer.style.display = isChatOpen ? 'block' : 'none';
			
			if (typeof setChatOpenState === 'function') {
				setChatOpenState(isChatOpen);
			}
      
			if (isChatOpen) {
				notificationBadge.style.display = 'none';
				unreadCount = 0;
				updateNotificationBadge(0);
			}
		}
	});

	chatContainer.addEventListener('click', (e) => {
		e.stopPropagation();
	});

	document.addEventListener('click', (e) => {
		if (!chatIconWrapper.contains(e.target) && !chatContainer.contains(e.target)) {
			if (chatContainer.style.display === 'block') {
				isChatOpen = false;
				chatContainer.style.display = 'none';
				
				if (typeof setChatOpenState === 'function') {
					setChatOpenState(false);
				}
			}
		}
	});

	const handleDocumentClick = (e) => {
		if (chatContainer && chatIconWrapper) {
			if (!chatContainer.contains(e.target) && !chatIconWrapper.contains(e.target)) {
				if (isChatOpen) {
					isChatOpen = false;
					if (typeof setChatOpenState === 'function') {
						setChatOpenState(false);
					}
				}
			}
		}
	};

	document.addEventListener('mousedown', handleDocumentClick);

	const cleanup = () => {
		if (typeof setChatOpenState === 'function') {
			setChatOpenState(false);
		}
		document.removeEventListener('mousedown', handleDocumentClick);
	};

	window.addEventListener('beforeunload', cleanup);
	window.addEventListener('unload', cleanup);

	if (!existingChatContainer) {
		Talk.ready.then(() => {
			const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');

			const me = new Talk.User({
				id: candidateInviteAssessmentSection?.candidate?.id,
				name: candidateInviteAssessmentSection?.candidate?.name,
				email: candidateInviteAssessmentSection?.candidate?.email,
				photoUrl: candidateInviteAssessmentSection?.candidate?.photo || `${ASSET_URL}/profile-draft-circled-orange.svg`,
			});

			const session = new Talk.Session({
				appId: 'tl1lE0Vo',
				me: me,
			});

			const other = new Talk.User({
				id: candidateInviteAssessmentSection?.school?.id,
				name: candidateInviteAssessmentSection?.school?.name,
				email: candidateInviteAssessmentSection?.school?.email,
				photoUrl: `${ASSET_URL}/profile-draft-circled-orange.svg`,
			});

			const conversationId = localStorage.getItem('conversationId');
			const conversation = session.getOrCreateConversation(conversationId);
			conversation.setParticipant(me);
			conversation.setParticipant(other);

			window.unreadConversation = conversation;      
      
			session.onMessage(event => {
				if (event.conversation && event.conversation.id === conversationId && 
            !event.isByMe &&
            chatContainer.style.display === 'none') {
					unreadCount++;
					updateNotificationBadge(unreadCount);
				}
			});
			
			const chatbox = session.createChatbox();
			chatbox.select(conversation);
			chatbox.mount(chatContainer);
		});
	}
  
	function updateNotificationBadge(count) {
		const badge = document.getElementById('notification-badge');
    
		if (count > 0) {
			badge.style.display = 'block';
		} else {
			badge.style.display = 'none';
		}
	}
};

const navigate = (newTabId) => {
	showTab(newTabId);
};

let closeLanguageDropdownOnOutsideClick = null;

const renderLanguageOptions = (selectedLanguage) => languages.map((lang, index) => {
	const isSelected = lang.keyword === selectedLanguage.keyword;
	return `
		<div data-index="${index}" role="option" tabindex="-1" aria-selected="${isSelected}" class="custom-dropdown-item${isSelected ? ' selected' : ''}">
			<img src="${lang.src}" alt="" class="language-flag">
			<span class="language-name">${i18next.t(lang.value)}</span>
			${isSelected ? '<span class="language-check">✓</span>' : ''}
		</div>
	`;
}).join('');

const createLanguageDropdown = (currentStep) => {
	const modalContent = window.mereos.shadowRoot.querySelector('.modal-content');
	if(modalContent){
		const existingHeader = modalContent.querySelector('.header');
		if (existingHeader) {
			existingHeader.remove();
		}
	}

	const schoolTheme = localStorage.getItem('schoolTheme') !== undefined ? JSON.parse(localStorage.getItem('schoolTheme')) : {};
	const defaultLanguage = schoolTheme?.language || 'en';
	const filterLanguage = normalizeLanguage(i18next.language || defaultLanguage);
	const selectedLanguage = languages.find(lang => lang.keyword === filterLanguage.trim()) || languages[0];

	const videoId = getVideoIdForStep(currentStep);
	const hasVideo = !!videoId;
	const themeColor = schoolTheme?.theming || '#FF961B';
	
	const VIDEO_URL = videoId
		? `https://d3ia9qn5swl78e.cloudfront.net/help-videos/${videoId}.mp4`
		: null;
	
	const headerHTML = `
    <div class="header">
      <section class="language-dropdown-menu">
        <div class="language-dropdown-trigger" role="button" tabindex="0" aria-haspopup="listbox" aria-expanded="false">
          <img src="${selectedLanguage.src}" alt="" title="${i18next.t(selectedLanguage.value)}" class="current-language-flag">
          <span class="current-language-name">${i18next.t(selectedLanguage.value)}</span>
          <svg class="dropdown-caret" viewBox="0 0 10 6" aria-hidden="true">
            <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="language-dropdown-panel" role="listbox">
          ${renderLanguageOptions(selectedLanguage)}
        </div>
      </section>
      
      ${hasVideo ? `
      <div class="help-container">
        <button class="help-btn">
          <svg width="75" height="75" viewBox="0 0 75 75" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g filter="url(#filter0_d_help)">
              <circle cx="37.5" cy="35.5" r="17.5" fill="${themeColor}"/>
            </g>
            <g clip-path="url(#clip0_help)">
              <path fill-rule="evenodd" clip-rule="evenodd" d="M45.6885 38.3593C45.5823 38.6712 45.4581 38.9782 45.3153 39.2794L46.1328 43.3677C46.2248 43.8276 45.8729 44.2593 45.4018 44.2593C45.3929 44.2593 45.3873 44.2598 45.3817 44.2601C45.3224 44.2632 45.262 44.2461 41.1185 43.4269C39.9572 43.9777 38.7119 44.2574 37.4127 44.2592C32.6228 44.2522 28.7285 40.3538 28.7285 35.5624C28.7285 30.6266 32.8589 26.646 37.8304 26.8751L37.8307 26.876C43.6085 27.1556 47.5223 32.8968 45.6612 38.3593H45.6885ZM38.9215 35.4573C38.6807 35.6899 38.4743 35.8893 38.328 36.1538C38.2044 36.3762 38.1581 36.522 38.1581 37.2353H36.7526C36.7526 37.1842 36.7514 37.1286 36.7502 37.0695C36.7425 36.6941 36.7318 36.1738 36.992 35.7166C37.2014 35.3472 37.515 35.0601 37.824 34.7771C38.0732 34.5489 38.3194 34.3234 38.5056 34.0597C38.9458 33.4384 38.6987 32.2725 37.4476 32.2725C36.629 32.2725 36.2275 32.8861 36.0576 33.4077L34.7833 32.8708C35.1309 31.843 36.0653 30.9609 37.4322 30.9609C38.5751 30.9609 39.3551 31.4748 39.7567 32.1268C40.0965 32.679 40.2973 33.7146 39.7721 34.4893C39.4703 34.9272 39.1766 35.2109 38.9215 35.4573ZM37.4476 40.1654C36.907 40.1654 36.4746 39.7359 36.4746 39.199C36.4746 38.6544 36.907 38.2402 37.4476 38.2402C37.9959 38.2402 38.4129 38.6544 38.4129 39.199C38.4052 39.7282 37.9959 40.1654 37.4476 40.1654Z" fill="white"/>
            </g>
            <defs>
              <filter id="filter0_d_help" x="0" y="0" width="75" height="75" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
                <feFlood flood-opacity="0" result="BackgroundImageFix"/>
                <feColorMatrix in="SourceAlpha" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0" result="hardAlpha"/>
                <feOffset dy="2"/>
                <feGaussianBlur stdDeviation="10"/>
                <feColorMatrix type="matrix" values="0 0 0 0 0.898507 0 0 0 0 0.928207 0 0 0 0 0.954167 0 0 0 1 0"/>
                <feBlend mode="normal" in2="BackgroundImageFix" result="effect1_dropShadow_help"/>
                <feBlend mode="normal" in="SourceGraphic" in2="effect1_dropShadow_help" result="shape"/>
              </filter>
              <clipPath id="clip0_help">
                <rect width="17.7012" height="17.7011" fill="white" transform="translate(28.4473 26.8506)"/>
              </clipPath>
            </defs>
          </svg>
          <p>${i18next.t('need_help')}</p>
        </button>
        <div class="help-dropdown" style="display: none;">
          <div class="help-dropdown-content">
            <h3>${i18next.t('need_help')}</h3>
            <div class="video-wrapper" style="position: relative;">
              <span class="skeleton-bone video-spinner help-video-skeleton" aria-hidden="true" style="display: flex;"></span>
              <video
                class="help-video"
                src="${VIDEO_URL || ''}"
                title="Help Video"
                controls
                style="width: 100%; max-height: 300px; display: none;"
              ></video>
            </div>
          </div>
        </div>
      </div>
      ` : ''}
    </div>
  `;

	if(modalContent){
		modalContent.insertAdjacentHTML('afterbegin', headerHTML);
	}

	const menu = modalContent.querySelector('.language-dropdown-menu');
	const trigger = menu.querySelector('.language-dropdown-trigger');
	const panel = menu.querySelector('.language-dropdown-panel');
	const flagImg = trigger.querySelector('.current-language-flag');
	const label = trigger.querySelector('.current-language-name');

	const setLanguageDropdownOpen = (open) => {
		menu.classList.toggle('open', open);
		trigger.setAttribute('aria-expanded', String(open));
	};

	const selectLanguage = (selectedLang) => {
		setLanguageDropdownOpen(false);

		if (i18next.language === selectedLang.keyword) return;

		switchLanguageWithTransition(() => i18next.changeLanguage(selectedLang.keyword)
			.then(() => {
				const languageName = i18next.t(selectedLang.value);
				flagImg.src = selectedLang.src;
				flagImg.title = languageName;
				label.textContent = languageName;
				panel.innerHTML = renderLanguageOptions(selectedLang);

				const helpButtonText = modalContent.querySelector('.help-btn p');
				if (helpButtonText) {
					helpButtonText.textContent = i18next.t('need_help');
				}

				const helpDropdownTitle = modalContent.querySelector('.help-dropdown-content h3');
				if (helpDropdownTitle) {
					helpDropdownTitle.textContent = i18next.t('need_help');
				}
			}))
			.catch(err => logger.error(err));

		if (typeof window?.mereos?.globalCallback === 'function') {
			window.mereos.globalCallback({ 
				type:'success',
				message: 'language_changed',
				code:50005, 
				details:selectedLang.keyword 
			});
		}
		updatePersistData('schoolTheme', { language: selectedLang.keyword });
	};

	trigger.addEventListener('click', () => {
		setLanguageDropdownOpen(!menu.classList.contains('open'));
	});

	trigger.addEventListener('keydown', (e) => {
		if (e.key === 'Enter' || e.key === ' ') {
			e.preventDefault();
			setLanguageDropdownOpen(!menu.classList.contains('open'));
		} else if (e.key === 'Escape') {
			setLanguageDropdownOpen(false);
		}
	});

	panel.addEventListener('click', (e) => {
		const item = e.target.closest('.custom-dropdown-item');
		if (item) {
			selectLanguage(languages[Number(item.dataset.index)]);
		}
	});

	panel.addEventListener('keydown', (e) => {
		if (e.key === 'Escape') {
			setLanguageDropdownOpen(false);
			trigger.focus();
		}
	});

	const clicksInsideMenu = new WeakSet();
	menu.addEventListener('click', (e) => {
		clicksInsideMenu.add(e);
	});

	if (closeLanguageDropdownOnOutsideClick) {
		document.removeEventListener('click', closeLanguageDropdownOnOutsideClick);
	}
	closeLanguageDropdownOnOutsideClick = (e) => {
		if (!clicksInsideMenu.has(e)) {
			setLanguageDropdownOpen(false);
		}
	};
	document.addEventListener('click', closeLanguageDropdownOnOutsideClick);

	if (hasVideo && VIDEO_URL) {
		const helpButton = modalContent.querySelector('.help-btn');
		const helpDropdown = modalContent.querySelector('.help-dropdown');
		const helpVideo = modalContent.querySelector('.help-video');
		const videoSpinner = modalContent.querySelector('.video-spinner');
		let isHelpDropdownOpen = false;
		let isVideoLoaded = false;

		const playVideo = () => {
			if (helpVideo && helpVideo.paused && helpVideo.readyState >= 2) {
				helpVideo.play().catch(err => logger.error('Video play failed:', err));
			}
		};

		const pauseVideo = () => {
			if (helpVideo && !helpVideo.paused) {
				helpVideo.pause();
			}
		};

		const resetAndCloseDropdown = () => {
			if (isHelpDropdownOpen) {
				pauseVideo();
				helpDropdown.style.display = 'none';
				isHelpDropdownOpen = false;
			}
		};

		const openDropdown = () => {
			if (!isHelpDropdownOpen) {
				isHelpDropdownOpen = true;
				helpDropdown.style.display = 'block';
				
				if (!isVideoLoaded) {
					videoSpinner.style.display = 'flex';
					helpVideo.style.display = 'none';
					helpVideo.load();
				} else {
					videoSpinner.style.display = 'none';
					helpVideo.style.display = 'block';
					playVideo();
				}
			}
		};

		helpButton.addEventListener('click', (e) => {
			e.stopPropagation();
			if (isHelpDropdownOpen) {
				resetAndCloseDropdown();
			} else {
				openDropdown();
			}
		});

		helpVideo.addEventListener('loadstart', () => {
			videoSpinner.style.display = 'flex';
			helpVideo.style.display = 'none';
		});

		helpVideo.addEventListener('canplay', () => {
			videoSpinner.style.display = 'none';
			helpVideo.style.display = 'block';
			isVideoLoaded = true;
			if (isHelpDropdownOpen) {
				playVideo();
			}
		});

		helpVideo.addEventListener('waiting', () => {
			if (isHelpDropdownOpen) {
				videoSpinner.style.display = 'flex';
				helpVideo.style.display = 'none';
			}
		});

		helpVideo.addEventListener('playing', () => {
			if (isHelpDropdownOpen) {
				videoSpinner.style.display = 'none';
				helpVideo.style.display = 'block';
			}
		});

		helpVideo.addEventListener('error', () => {
			videoSpinner.style.display = 'none';
			helpVideo.style.display = 'block';
			isVideoLoaded = true;
			logger.error('Video failed to load');
		});

		const handleOutsideClick = (event) => {
			const helpContainer = modalContent.querySelector('.help-container');
			if (helpContainer && !helpContainer.contains(event.target) && isHelpDropdownOpen) {
				resetAndCloseDropdown();
			}
		};

		document.addEventListener('click', handleOutsideClick);

		helpDropdown.addEventListener('click', (e) => {
			e.stopPropagation();
		});

		const cleanup = () => {
			document.removeEventListener('click', closeLanguageDropdownOnOutsideClick);
			document.removeEventListener('click', handleOutsideClick);
			if (helpVideo) {
				pauseVideo();
				helpVideo.removeEventListener('loadstart', null);
				helpVideo.removeEventListener('canplay', null);
				helpVideo.removeEventListener('waiting', null);
				helpVideo.removeEventListener('playing', null);
				helpVideo.removeEventListener('error', null);
			}
		};

		if (window.mereos) {
			window.mereos.cleanupLanguageDropdown = cleanup;
		}
	} else {
		const cleanup = () => {
			document.removeEventListener('click', closeLanguageDropdownOnOutsideClick);
		};

		if (window.mereos) {
			window.mereos.cleanupLanguageDropdown = cleanup;
		}
	}
};

const openModal = async (callback) => {
	if(!window.mereos.dom){
		return;
	}
	if (!document.getElementById('mereos-library')) {
		initShadowDOM();
	}
	const { modal } = window.mereos.dom;
	if(modal){
		modal.style.display = 'block';
		modal.style.zIndex = '9999';
	}
	
	document.body.classList.add('modal-active');
	startTokenCheck();

	const existingHeader = document.querySelector('.header');
	if (existingHeader) {
		existingHeader.remove();
	}	

	const activeTab = handlePreChecksRedirection(callback);
	const preChecksStep = JSON.parse(localStorage.getItem('preChecksSteps'));

	if (preChecksStep === null) {
		localStorage.setItem('preChecksSteps', JSON.stringify(preChecksSteps));
	}
		
	showTab(activeTab, callback);
	if(modal){
		modal.style.transform = 'translateZ(0)';
	}
};

// How many times in a row closeModal() sent the candidate back to an unfinished step. A screen
// that keeps finishing without setting its flag must end in an error, not an endless loop.
let precheckReturnAttempts = 0;
const MAX_PRECHECK_RETURN_ATTEMPTS = 3;

const hideModal = () => {
	const modal = window.mereos.dom?.modal;
	if (modal) {
		modal.style.display = 'none';
	}
	if (!getAuthenticationToken()) {
		cleanupZendeskWidget();
	}
};

const reportPrecheckFailure = (failure) => {
	// firstIncompleteTab is internal routing info, not part of the integrator payload.
	// eslint-disable-next-line no-unused-vars
	const { firstIncompleteTab, ...payload } = failure;
	sentryExceptioMessage(new Error(payload.message), {
		type: 'error',
		message: `Pre-checks not completed: ${payload.message}`,
		details: payload.details,
	});
	if (typeof window.mereos?.globalCallback === 'function') {
		window.mereos.globalCallback(payload);
	}
};

// Pre-checks can't finish: never report success. Unfinished screens send the candidate back to
// the first one; a missing token or secure profile (or a screen that keeps failing) is fatal,
// so the window closes and the integrator gets an explicit error instead of 50001.
const failPrechecks = (failure) => {
	window.mereos.precheckCompleted = false;

	const canReturnToStep = failure.code === prechecksIncompleteError.code
		&& failure.firstIncompleteTab
		&& precheckReturnAttempts < MAX_PRECHECK_RETURN_ATTEMPTS;

	if (canReturnToStep) {
		precheckReturnAttempts += 1;
		logger.warn('Pre-checks not completed; returning to', failure.firstIncompleteTab, failure.details);
		showToast('error', 'please_complete_your_prechecks');
		showTab(failure.firstIncompleteTab);
		return;
	}

	precheckReturnAttempts = 0;
	showToast('error', failure.message);
	reportPrecheckFailure(failure);
	destroyPrechecksUi();
};

function closeModal() {
	if(!window.mereos.dom){
		return;
	}

	// Mid-session the window is only reopened to reconnect a device or reshare the screen;
	// there is no pre-check result to report.
	if (window.mereos.sessionActive) {
		window.mereos.precheckCompleted = true;
		hideModal();
		return;
	}

	// Success has to be proven, not assumed: this is also reached when showTab skips screens
	// because the secure profile is missing, so check the token, profile and step flags.
	const failure = getPrecheckCompletionFailure();
	if (failure) {
		failPrechecks(failure);
		return;
	}

	precheckReturnAttempts = 0;
	stopTokenCheck();
	window.mereos.precheckCompleted = true;
	if (typeof window?.mereos?.globalCallback === 'function') {
		window.mereos.globalCallback({ type:'success',message: 'precheck_completed',code:50001 });
	}
	hideModal();
}

const showTab = async (tabId, callback) => {
	try {
		if(!window.mereos.dom){
			return;
		}
		const { containers } = window.mereos.dom;
		initializeI18next();
		createLanguageDropdown(tabId);
		loadNotyfCss();

		const getSecureFeature = getSecureFeatures();
		const secureFeatures = getSecureFeature?.entities || [];

		const featureMap = {
			'ExamPreparation': examPreparationSteps,
			'IdentityCardRequirement': 'verify_id',
			'runSystemDiagnostics': systemDiagnosticSteps,
			'SystemRequirements': SYSTEM_REQUIREMENT_STEP,
			'BrowserSecurity':BROWSER_SECURTIY_STEP,
			'Prevalidationinstruction': 'verify_multiple_devices',
			'IdentityVerificationScreenOne': 'verify_candidate',
			'IdentityVerificationScreenTwo': 'verify_id',
			'IdentityVerificationScreenThree': 'record_audio',
			'IdentityVerificationScreenFour': 'record_room',
			'MobileProctoring': 'mobile_proctoring',
			'IdentityVerificationScreenFive': 'record_screen'
		};

		const featureKey = featureMap[tabId];
		const isFeatureAllowed = Array.isArray(featureKey)
			? secureFeatures.some(entity => featureKey.includes(entity.key))
			: secureFeatures.some(entity => entity.key === featureKey);

		if (isFeatureAllowed || !featureKey) {
			let navHistory = JSON.parse(localStorage.getItem('navHistory')) || [];
    
			let filterNav = navHistory.filter(item => item !== 'IdentityVerificationScreenSix');
    
			if (!filterNav.includes(tabId)) {
				filterNav.push(tabId);
			}
    
			localStorage.setItem('navHistory', JSON.stringify(filterNav));
		}

		initializeLiveChat();
		loadZendeskWidget();
		updateThemeColor();

		const tabs = window.mereos.shadowRoot.querySelectorAll('.tab');
		const tabContents = window.mereos.shadowRoot.querySelectorAll('.tab-content');

		tabs.forEach(tab => {
			tab.classList.remove('active');
			if (tab.dataset.tab === tabId) {    
				tab.classList.add('active');
			}
		});
        
		tabContents.forEach(content => {
			content.classList.remove('active');
			if (content.id === tabId) {
				content.classList.add('active');
			}
		});

		if (isFeatureAllowed) {
			showScreenSkeleton(window.mereos.shadowRoot.getElementById(tabId), tabId, i18next.t('loading'));
		}

		if (tabId === 'ExamPreparation') {
			if (!isFeatureAllowed) {
				navigate('IdentityCardRequirement');
				return;
			}
			await ExamPreparation(containers.ExamPreparation);
		} else if (tabId === 'IdentityCardRequirement') {
			if (!isFeatureAllowed) {
				navigate('runSystemDiagnostics');
				return;
			}
			await IdentityCardRequirement(containers.IdentityCardRequirement);
		} else if (tabId === 'runSystemDiagnostics') {
			if (!isFeatureAllowed) {
				navigate('SystemRequirements');
				return;
			}
			SystemDiagnostics(containers.SystemDiagnostics);
		} else if (tabId === 'SystemRequirements') {
			if (!isFeatureAllowed) {
				navigate('BrowserSecurity');
				return;
			}
			await SystemRequirement(containers.SystemRequirement);
		} else if (tabId === 'BrowserSecurity') {
			if (!isFeatureAllowed) {
				navigate('Prevalidationinstruction');
				return;
			}
			await BrowserSecurity(containers.BrowserSecurity);
		}else if (tabId === 'Prevalidationinstruction') {
			if (!isFeatureAllowed) {
				navigate('IdentityVerificationScreenOne');
				return;
			}
			await PrevalidationInstructions(containers.Prevalidationinstruction);
		} else if (tabId === 'IdentityVerificationScreenOne') {
			if (!isFeatureAllowed) {
				navigate('IdentityVerificationScreenTwo', callback);
				return;
			}
			await IdentityVerificationScreenOne(containers.IdentityVerificationScreenOne, callback);
		} else if (tabId === 'IdentityVerificationScreenTwo') {
			if (!isFeatureAllowed) {
				navigate('IdentityVerificationScreenThree');
				return;
			}
			await IdentityVerificationScreenTwo(containers.IdentityVerificationScreenTwo);
		} else if (tabId === 'IdentityVerificationScreenThree') {
			if (!isFeatureAllowed) {
				navigate('IdentityVerificationScreenFour');
				return;
			}
			await IdentityVerificationScreenThree(containers.IdentityVerificationScreenThree);
		} else if (tabId === 'IdentityVerificationScreenFour') {
			if (!isFeatureAllowed) {
				navigate('MobileProctoring');
				return;
			}
			await IdentityVerificationScreenFour(containers.IdentityVerificationScreenFour);
		} else if (tabId === 'MobileProctoring') {
			if (!isFeatureAllowed) {
				navigate('IdentityVerificationScreenFive');
				return;
			}
			await MobileProctoring(containers.MobileProctoring);
		} else if (tabId === 'IdentityVerificationScreenFive') {
			if (!isFeatureAllowed) {
				closeModal(callback);
				return;
			}
			await IdentityVerificationScreenFive(containers.IdentityVerificationScreenFive, callback);
		} else {
			closeModal(callback);
			return;
		}
	} catch (e) {
		removeScreenSkeleton(window.mereos.shadowRoot?.getElementById(tabId));
		sentryExceptioMessage(e,{
			type: 'error', 
			message: 'Error in Show Tab', 
		});
		logger.error('error in showTab', e);
	}
};

export const startSession = async () => {
	const session = convertDataIntoParse('session');
	const candidateInviteAssessmentSection = convertDataIntoParse('candidateAssessment');
	try {
		const resp = await addSectionSessionRecord(session, candidateInviteAssessmentSection);
		if (resp?.data) {
			updatePersistData('session', { sessionId: resp?.data?.session_id, id: resp?.data?.id });
			if(!session?.browserEvents.filter(item => item.name === 'session_initiated')?.length){
				if(window.mereos.globalCallback){
					window.mereos.globalCallback({ 
						type:'success',
						message: 'session_initiated',
						code:50017
					});
				}
				registerEvent({ eventType: 'success', notify: false, eventName: 'session_initiated' });
			}
			if(!session?.browserEvents.filter(item => item.name === 'session_started')?.length){
				if(window.mereos.globalCallback){
					window.mereos.globalCallback({ 
						type:'success',
						message: 'session_started',
						code:50018
					});
				}
			}
		}
		updatePersistData('session',
			{
				id: resp.data.id,
				sessionStatus: 'Attending'
			});
			
		await changeCandidateAssessmentStatus({
			status: 'Attending',
			id:session?.candidate_assessment
		});
		return 'data_saved';
	} catch (e) {
		sentryExceptioMessage(e);
		resetSessionAttemptFlags();
		destroyPrechecksUi();

		const detail = e.response?.data?.detail;
		const isTokenExpired = detail === 'Token not found';
		const errorMessage = detail || 'something_went_wrong_please_contact_support';

		showToast('error', errorMessage);

		if (isTokenExpired) {
			localStorage.removeItem('mereosToken');
		}

		if (window.mereos.globalCallback) {
			window.mereos.globalCallback({
				type: 'error',
				code: isTokenExpired ? 40023 : 40018,
				message: isTokenExpired
					? 'token_expired_login_again_to_perform_this_action'
					: 'error_saving_session_info',
				details: e,
			});
		}

		logger.error('Error in start Session', detail);
	}
};

const TOKEN_CHECK_INTERVAL_MS = 2000;

const clearTokenCheckInterval = () => {
	if (window.mereos?.checkTokenIntervalId) {
		clearInterval(window.mereos.checkTokenIntervalId);
		window.mereos.checkTokenIntervalId = null;
	}

	if (window.mereos?.checkTokenInterval) {
		clearInterval(window.mereos.checkTokenInterval);
		window.mereos.checkTokenInterval = null;
	}
};

// Watches the token only while the pre-checks window is open. Losing it (401, failed init,
// another tab) used to close the window through closeModal() and report 50001; it is now
// reported as an expired token and the window closes without success.
function checkToken() {
	try {
		if (!window.mereos?.dom || window.mereos.sessionActive) return;

		const session = convertDataIntoParse('session');
		const sessionStatus = session?.sessionStatus?.toLowerCase();

		if (!getAuthenticationToken() &&
			sessionStatus !== 'completed' &&
			sessionStatus !== 'terminated') {
			stopTokenCheck();
			failPrechecks(tokenExpiredError);
		}
	} catch (error) {
		console.error('Error in checkToken', error);
	}
}

const handleTokenStorageChange = (event) => {
	if (event.key === 'mereosToken' && event.newValue === null) {
		checkToken();
	}
};

function stopTokenCheck() {
	clearTokenCheckInterval();
	if (window.mereos?.tokenStorageListener) {
		window.removeEventListener('storage', window.mereos.tokenStorageListener);
		window.mereos.tokenStorageListener = null;
	}
	if (window.mereos?.tokenCheckLoadListener) {
		window.removeEventListener('load', window.mereos.tokenCheckLoadListener);
		window.mereos.tokenCheckLoadListener = null;
	}
}

const startTokenCheck = () => {
	window.mereos = window.mereos || {};

	clearTokenCheckInterval();

	if (window.mereos.tokenStorageListener) {
		window.removeEventListener('storage', window.mereos.tokenStorageListener);
	}
	window.mereos.tokenStorageListener = handleTokenStorageChange;
	window.addEventListener('storage', handleTokenStorageChange);

	if (window.mereos.tokenCheckLoadListener) {
		window.removeEventListener('load', window.mereos.tokenCheckLoadListener);
	}
	window.mereos.tokenCheckLoadListener = checkToken;
	window.addEventListener('load', checkToken, { once: true });

	window.mereos.checkTokenIntervalId = setInterval(checkToken, TOKEN_CHECK_INTERVAL_MS);
	window.mereos.checkTokenInterval = window.mereos.checkTokenIntervalId;
};

export { openModal, closeModal, showTab };
