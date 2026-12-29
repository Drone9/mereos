export const skeletonCss = `
.skeleton-bone {
  display: block;
  position: relative;
  overflow: hidden;
  box-sizing: border-box;
  flex-shrink: 0;
  border-radius: 6px;
  background-color: var(--video-style, #e4e7eb);
}
.skeleton-bone::after {
  content: '';
  position: absolute;
  inset: 0;
  transform: translateX(-100%);
  background: linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.45) 50%, transparent 100%);
  animation: skeleton-shimmer 1.4s ease-in-out infinite;
}
.skeleton-bone-circle {
  border-radius: 50%;
}
.skeleton-sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
@keyframes skeleton-shimmer {
  100% {
    transform: translateX(100%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .skeleton-bone::after {
    animation: none;
  }
}

/* Camera placeholders */
.camera-skeleton {
  width: 350px;
  max-width: 100%;
  height: 250px;
  margin: auto;
  border-radius: 5px;
}
.camera-view-skeleton {
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: 0;
}
.video-overlay-skeleton {
  position: absolute;
  inset: 0;
  border-radius: 8px;
  z-index: 1;
}

.help-video-skeleton {
  position: absolute;
  inset: 0;
  border-radius: 4px;
  z-index: 1;
}
.remote-mobile-video .video-container {
  position: relative;
}
.screen-share-skeleton {
  width: 420px;
  max-width: 100%;
  height: clamp(150px, 33vh, 260px);
  margin: 0 auto;
  border-radius: 5px;
}

/* Whole-screen placeholders while a precheck screen loads */
.precheck-skeleton {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  padding: 0 16px 40px;
  box-sizing: border-box;
}
.precheck-skeleton .pks-title {
  width: 340px;
  max-width: 80%;
  height: 32px;
  margin: 26px auto 0;
}
.precheck-skeleton .pks-subtitle {
  width: 480px;
  max-width: 88%;
  height: 14px;
  margin: 16px auto 0;
}
.precheck-skeleton .pks-steps {
  display: flex;
  justify-content: center;
  gap: 24px;
  margin: 28px auto 0;
  max-width: 100%;
  overflow: hidden;
}
.precheck-skeleton .pks-step {
  width: 100px;
  height: 16px;
}
.precheck-skeleton .pks-media {
  width: 400px;
  max-width: 92%;
  height: 250px;
  margin: 30px auto 0;
  border-radius: 5px;
}
.precheck-skeleton .pks-status {
  width: 380px;
  max-width: 80%;
  height: 14px;
  margin: 24px auto 0;
}
.precheck-skeleton .pks-cards {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 16px;
  margin-top: 28px;
}
.precheck-skeleton .pks-card {
  width: 200px;
  height: 120px;
  border: 1px solid #ccd5e2;
  border-radius: 4px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.precheck-skeleton .pks-card-label {
  width: 90px;
  height: 12px;
}
.precheck-skeleton .pks-actions {
  display: flex;
  justify-content: center;
  gap: 20px;
  margin: 35px auto 0;
}
.precheck-skeleton .pks-button {
  width: 168px;
  height: 42px;
  border-radius: 5px;
}
/* Screen already rendered but its images are still loading: keep only the skeleton visible. */
.pks-pending > :not(.precheck-skeleton) {
  display: none !important;
}
@media (max-width: 720px) {
  .precheck-skeleton .pks-card {
    width: 90%;
  }
  .precheck-skeleton .pks-actions {
    flex-direction: column;
    align-items: center;
    width: 100%;
  }
  .precheck-skeleton .pks-button {
    width: 100%;
    max-width: 320px;
  }
}
`;

const bone = (className = '', extra = '') => `<span class="skeleton-bone ${className}" aria-hidden="true"${extra}></span>`;

export const cameraSkeletonHTML = (className = 'camera-skeleton') =>
	`<div aria-busy="true">${bone(className)}</div>`;

export const attachVideoSkeleton = (videoElement, className = 'camera-view-skeleton') => {
	if (!videoElement?.parentNode) return () => {};

	const skeleton = document.createElement('span');
	skeleton.className = `skeleton-bone ${className}`;
	skeleton.setAttribute('aria-hidden', 'true');
	videoElement.parentNode.insertBefore(skeleton, videoElement);

	const previousDisplay = videoElement.style.display;
	videoElement.style.display = 'none';

	const reveal = () => {
		videoElement.removeEventListener('loadeddata', reveal);
		videoElement.removeEventListener('playing', reveal);
		skeleton.remove();
		videoElement.style.display = previousDisplay;
	};

	if (videoElement.readyState >= 2) {
		reveal();
	} else {
		videoElement.addEventListener('loadeddata', reveal);
		videoElement.addEventListener('playing', reveal);
	}
	return reveal;
};

export const attachImageSkeleton = (imageElement, className) => {
	if (!imageElement?.parentNode || imageElement.complete) return;

	const skeleton = document.createElement('span');
	skeleton.className = `skeleton-bone ${className}`;
	skeleton.setAttribute('aria-hidden', 'true');
	imageElement.parentNode.insertBefore(skeleton, imageElement);

	const previousDisplay = imageElement.style.display;
	imageElement.style.display = 'none';

	const reveal = () => {
		imageElement.removeEventListener('load', reveal);
		imageElement.removeEventListener('error', reveal);
		skeleton.remove();
		imageElement.style.display = previousDisplay;
	};
	imageElement.addEventListener('load', reveal);
	imageElement.addEventListener('error', reveal);
};

const SCREEN_SKELETON_VARIANTS = {
	ExamPreparation: 'media',
	IdentityCardRequirement: 'media',
	runSystemDiagnostics: 'cards',
	SystemRequirements: 'cards',
	BrowserSecurity: 'cards',
	Prevalidationinstruction: 'media',
	IdentityVerificationScreenOne: 'steps',
	IdentityVerificationScreenTwo: 'steps',
	IdentityVerificationScreenThree: 'steps',
	IdentityVerificationScreenFour: 'steps',
	MobileProctoring: 'steps',
	IdentityVerificationScreenFive: 'steps',
};

const screenSkeletonHTML = (variant, loadingLabel) => {
	const header = `${bone('pks-title')}${bone('pks-subtitle')}`;
	const steps = `<div class="pks-steps">${bone('pks-step').repeat(4)}</div>`;
	const cards = `<div class="pks-cards">${`<div class="pks-card">${bone('skeleton-bone-circle', ' style="width: 28px; height: 28px;"')}${bone('pks-card-label')}</div>`.repeat(3)}</div>`;
	const actions = `<div class="pks-actions">${bone('pks-button')}</div>`;

	let body;
	if (variant === 'cards') body = `${cards}${actions}`;
	else if (variant === 'steps') body = `${steps}${bone('pks-media')}${bone('pks-status')}${actions}`;
	else body = `${bone('pks-media')}${bone('pks-status')}${actions}`;

	return `
		<div class="precheck-skeleton" aria-busy="true" aria-live="polite">
			<span class="skeleton-sr-only">${loadingLabel}</span>
			${header}
			${body}
		</div>
	`;
};

const WAIT_FOR_IMAGES_TABS = new Set([
	'ExamPreparation',
	'IdentityCardRequirement',
	'runSystemDiagnostics',
	'SystemRequirements',
	'BrowserSecurity',
]);
const IMAGE_WAIT_TIMEOUT_MS = 4000;

const waitForImages = (container, skeleton) => {
	const pending = Array.from(container.querySelectorAll('img'))
		.filter(img => !skeleton.contains(img) && !img.complete);
	if (!pending.length) return Promise.resolve();

	const loads = pending.map(img => new Promise((resolve) => {
		img.addEventListener('load', resolve, { once: true });
		img.addEventListener('error', resolve, { once: true });
	}));
	return Promise.race([
		Promise.all(loads),
		new Promise(resolve => setTimeout(resolve, IMAGE_WAIT_TIMEOUT_MS)),
	]);
};

export const showScreenSkeleton = (container, tabId, loadingLabel = 'Loading') => {
	const variant = SCREEN_SKELETON_VARIANTS[tabId];
	if (!container || !variant || container.children.length > 0) return;

	container.insertAdjacentHTML('afterbegin', screenSkeletonHTML(variant, loadingLabel));
	const skeleton = container.firstElementChild;
	const waitForScreenImages = WAIT_FOR_IMAGES_TABS.has(tabId);

	const observer = new MutationObserver((mutations) => {
		const screenRendered = mutations.some(mutation =>
			Array.from(mutation.addedNodes).some(node => node !== skeleton && node.nodeType === Node.ELEMENT_NODE)
		);
		if (!screenRendered && skeleton.isConnected) return;
		observer.disconnect();

		if (!screenRendered || !waitForScreenImages) {
			skeleton.remove();
			return;
		}

		if (!skeleton.isConnected) container.prepend(skeleton);
		container.classList.add('pks-pending');
		waitForImages(container, skeleton).finally(() => {
			container.classList.remove('pks-pending');
			skeleton.remove();
		});
	});
	observer.observe(container, { childList: true });
};

export const removeScreenSkeleton = (container) => {
	container?.classList.remove('pks-pending');
	container?.querySelector(':scope > .precheck-skeleton')?.remove();
};
