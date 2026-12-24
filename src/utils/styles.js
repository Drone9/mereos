export const identityCardCss = `.exam-preparation {
  display: flex;
  position: relative;
  margin: 10px;
}

.exam-preparation h1 {
  text-align: center;
  font-style: var(--font-style);
}

@media (min-width: 401px) {
  .exam-preparation h1 {
      text-align: left;
  }
}

.exam-preparation .img1 {
  position: absolute;
  top: 60%;
  right: 15%;
  transform: rotate(25.43deg);
}

@media (max-width: 720px) {
  .exam-preparation .img1 {
      top: 63%;
      right: 14%;
      width: 62px;
  }
}

.exam-preparation .img2 {
  position: absolute;
  top: 15%;
  right: 20%;
  transform: rotate(-17.18deg);
}

@media (max-width: 720px) {
  .exam-preparation .img2 {
      top: -7%;
      right: 0%;
  }
}

.exam-preparation .img3 {
  position: absolute;
  top: 15%;
  left: 25%;
  transform: rotate(-16.25deg);
}

@media (max-width: 720px) {
  .exam-preparation .img3 {
      top: -3%;
      left: 25%;
      width: 78px;
  }
}

.exam-preparation .img4 {
  position: absolute;
  top: 70%;
  left: 5%;
  transform: rotate(11.39deg);
}

@media (max-width: 720px) {
  .exam-preparation .img4 {
      top: 62%;
  }
}

.exam-preparation .img5 {
  position: absolute;
  top: 35%;
  right: 10%;
  transform: rotate(-165deg);
}

@media (max-width: 720px) {
  .exam-preparation .img5 {
      top: 15%;
      right: 0%;
      width: 78px;
  }
}

.exam-preparation .img6 {
  position: absolute;
  top: 85%;
  right: 15%;
}

@media (max-width: 720px) {
  .exam-preparation .img6 {
      display: none;
  }
}

.exam-preparation .img7 {
  position: absolute;
  top: 85%;
  left: 15%;
  transform: rotate(-69.35deg);
}

@media (max-width: 720px) {
  .exam-preparation .img7 {
      display: none;
  }
}

.exam-preparation .img8 {
  position: absolute;
  top: 25%;
  left: 10%;
  transform: rotate(-69.35deg);
}

@media (max-width: 720px) {
  .exam-preparation .img8 {
      top: 15%;
      left: -5%;
      width: 78px;
  }
}

.exam-preparation .exam-preparation-container {
  margin: 25px auto 0px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.exam-preparation .exam-preparation-container .header-img {
  width: fit-content;
}

.exam-preparation .exam-preparation-container .ep-msg {
  font-size: 16px;
  line-height: 160%;
  text-align: center;
  color: #8D979F;
  width: 650px;
}

@media (max-width: 720px) {
  .exam-preparation .exam-preparation-container .ep-msg {
      width: 98%;
  }
}

.exam-preparation .exam-preparation-container > h1 {
  font-weight: 500;
  margin-top: 5px;
  font-style: var(--font-style);
}

.exam-preparation .exam-preparation-container label {
  font-weight: 400;
  color: #92959A;
  font-style: var(--font-style);
}
`;

export const examPreprationCss = `.exam-preparation-container {
	display: flex;
	flex-direction: column;
	background-color: var(--theme-mode);;
}

.exam-preparation-wrapper {
	margin: auto;
	display: flex;
	flex-direction: column;
}

.exam-preparation-header-img {
	width: 110px;
	height: 70.71px;
	margin: 26px auto 0px;
}

.exam-preparation-header-title {
	font-family: Poppins;
	font-style: normal;
	font-weight: bold;
	font-size: 42px;
	line-height: 63px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #222222;
	margin: 26px auto 0px;
	color: var(--text-color);
	font-style: var(--font-style);
}

.exam-preparation-msg {
	font-family: Poppins;
	font-style: normal;
	font-weight: normal;
	font-size: 16px;
	line-height: 160%;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	width: 650px;
	margin: auto;
	font-style: var(--font-style);
}

.exam-preparation-tnc-block {
	text-align: center;
	display: flex;
	font-size: 15px;
	flex-direction: row;
	margin: 32px auto 0px;
	color: #9DAAB5;
	max-width: 650px;
}

.exam-preparation-tnc-checkbox {
	margin-right: 5px;
	cursor: pointer;
	display: flex;
	align-self: flex-start;
}

.exam-preparation-tnc-txt {
	font-family: Poppins;
	font-style: normal;
	line-height: 21px;
	display: flex;
	align-items: center;
	cursor: pointer;
	font-style: var(--font-style);
}

.exam-preparation-sd-container {
	font-family: Poppins;
	font-style: normal;
	font-weight: normal;
	font-size: 14px;
	line-height: 21px;
	align-items: center;
	color: #9DAAB5;
	margin: 25px auto 0px;
	font-style: var(--font-style);
}

.exam-preparation-sd-link {
	color: var(--theme-color);
	text-decoration: underline;
	cursor: pointer;
}

.exam-preparation-error-msg {
	font-family: Poppins;
	font-style: normal;
	font-weight: normal;
	font-size: 16px;
	line-height: 24px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #E95E5E;
	max-width: 650px;
	margin: auto;
}

.exam-preparation-btn-container {
	margin: 30px auto 30px;
}

.exam-preparation-btn {
	display: flex;
	flex-direction: row;
	justify-content: center;
	align-items: center;
	padding: 11px 32px;
	background: var(--theme-color);
	border-radius: 5px;
	border: 0px;
	color: #ffffff;
	cursor: pointer;
}
`;

export const modalCss = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');

body {
  font-family: 'Poppins', sans-serif;
  font-style: var(--font-style);
}
:root {
  --theme-color: #FF961B;
  --font-style: var(--font-style);
}

.new-spinner {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  z-index: 214748364;
  text-align: center;
}

.new-spinner > div {
  width: 18px;
  height: 18px;
  background-color: white;
  border-radius: 100%;
  display: inline-block;
  animation: sk-bouncedelay 1.4s infinite ease-in-out both;
}

.new-spinner .bounce1 {
  animation-delay: -0.32s;
  background-color: var(--theme-color);;
}

.new-spinner .bounce2 {
  animation-delay: -0.16s;
  background-color: var(--theme-color);;
}

.new-spinner .bounce3 {
  animation-delay: -0.16s;
  background-color: var(--theme-color);;
}

@keyframes sk-bouncedelay {
  0%, 80%, 100% {
      transform: scale(0);
  }
  40% {
      transform: scale(1);
  }
}
.modal {
  display: none;
  position: fixed;
  z-index: 1;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: rgba(10, 12, 16, 0.6);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
}

.modal-content {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: min(880px, calc(100vw - 32px));
  height: min(600px, calc(100vh - 48px));
  position: fixed;
  top: 50%;
  left: 50%;
  z-index: 99999999999999999;
  transform: translate(-50%, -50%);
  background: var(--theme-mode);
  border: 1px solid rgba(127, 127, 127, 0.18);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.35), 0 2px 8px rgba(0, 0, 0, 0.15);
  font-size: 1.1rem;
  padding: 10px 8px 8px 25px;
  overflow: hidden;
  animation: mereos-modal-in 0.22s ease-out;
}

.tab-contents-wrapper {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  padding-right: 17px;
  padding-bottom: 16px;
  scrollbar-width: thin;
  scrollbar-color: rgba(127, 127, 127, 0.55) transparent;
}

.tab-contents-wrapper::-webkit-scrollbar {
  width: 8px;
}

.tab-contents-wrapper::-webkit-scrollbar-track {
  background: transparent;
}

.tab-contents-wrapper::-webkit-scrollbar-thumb {
  background-color: rgba(127, 127, 127, 0.55);
  border-radius: 8px;
}

.tab-contents-wrapper::-webkit-scrollbar-thumb:hover {
  background-color: var(--theme-color);
}

@keyframes mereos-modal-in {
  from { opacity: 0; transform: translate(-50%, calc(-50% + 12px)) scale(0.98); }
  to { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .modal-content {
    animation: none;
  }
}

@media (max-width: 1100px) {
  .modal-content {
    height: calc(100vh - 48px);
    font-size: 1rem;
    padding: 10px 6px 6px 15px;
  }
  .tab-contents-wrapper {
    padding-right: 9px;
  }
}

@media (max-width: 480px) {
  .modal-content {
    width: 100vw;
    height: 100vh;
    height: 100dvh;
    font-size: 0.9rem;
    padding: 8px 4px 4px 10px;
    border: none;
    border-radius: 0;
  }
  .tab-contents-wrapper {
    padding-right: 6px;
  }
}

.close {
  color: #aaa;
  font-size: 28px;
  font-weight: bold;
  display: flex;
  cursor: pointer;
  align-items: end;
  justify-content: end;
  position: absolute;
  right: 13px;
  top: 2px;
}

.close:hover,
.close:focus {
  color: black;
  text-decoration: none;
  cursor: pointer;
}

.tab {
  cursor: pointer;
  padding: 10px;
  display: inline-block;
  font-style:var(--font-style);
}

.tab.active {
  color: var(--theme-color);
}

.tab-content {
  display: none;
}

.tab-content.active {
  display: block;
}

.tabs-container > div{
  white-space: nowrap;
  font-size: 15px;
}

.header {
  position: absolute;
  top: 10px;
  z-index: 2;
  display: flex;
  align-items: self-start;
  justify-content: space-between;
  margin-bottom: 10px;
  width: 95%;
  margin-left: 12px;
}
.help-container{
    position: absolute;
    right: 0;
    top: -16px;
}
.help-btn {
    background: none;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    transition: background-color 0.2s;
    flex-direction: column;
    width: 100%;
    height: 88px;
}
.help-btn p {
    margin: 0 !important;
    font-weight: 600;
    font-size: 14px;
    color: var(--text-color);
    font-style:var(--font-style);
}

.help-dropdown {
    position: absolute;
    top: calc(100% + 8px);
    width: 350px;
    right: 10px;
    background: var(--dropdown-bg, var(--theme-mode));
    border: 1px solid #999;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    z-index: 1000;
    overflow: hidden;
}

.help-dropdown-content {
    padding: 12px;
}

.help-dropdown h3 {
    margin: 0 0 12px 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--text-color);
    font-style:var(--font-style);
}
.help-btn {
    .pvi-instruction-img{
        height: 62px;
    }
}
.video-wrapper {
    position: relative;
    padding-bottom: 56.25%; /* 16:9 aspect ratio */
    height: 0;
    overflow: hidden;
    border-radius: 4px;
    margin-bottom: 12px;
}

.video-wrapper iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: none;
}
.camera-spinner{
  width:350px;
  height:250px;
}
.open-tab-btn {
    width: 100%;
    padding: 10px;
    background-color: var(--theme-mode);
    border: 1px solid #999;
    border-radius: 4px;
    cursor: pointer;
    font-size: 14px;
    font-weight: 500;
    color: var(--text-color);
    transition: all 0.2s;
    font-style:var(--font-style);
}
.live-chat-container{
  position: fixed;
  bottom: 87px;
  right: 33px;
  height: 500px;
  z-index: 99999999;
}



body.modal-active iframe:not(.modal iframe) {
    visibility: hidden !important;
}

body.modal-active embed:not(.modal embed),
body.modal-active object:not(.modal object),
body.modal-active applet:not(.modal applet) {
    visibility: hidden !important;
}

/* Language dropdown (matches the candidate dashboard's LanguageDropdown) */
.language-dropdown-menu {
  position: relative;
  display: inline-block;
  font-style: var(--font-style);
}

.language-dropdown-trigger {
  display: flex;
  align-items: center;
  column-gap: 8px;
  padding: 6px 4px;
  border-radius: 8px;
  cursor: pointer;
  user-select: none;
}

.language-dropdown-trigger:focus-visible {
  outline: 2px solid var(--theme-color);
  outline-offset: 2px;
}

.current-language-flag {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}

.current-language-name {
  color: var(--text-color);
  font-size: 14px;
  white-space: nowrap;
}

.dropdown-caret {
  width: 10px;
  height: 10px;
  margin-left: 2px;
  color: #A7ABB2;
  transition: transform 0.15s ease;
}

.language-dropdown-menu.open .dropdown-caret {
  transform: rotate(180deg);
}

.language-dropdown-panel {
  display: none;
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 1000;
  /* Grows to fit the longest language name (e.g. "Portugiesisch (Brasilien)"). */
  width: max-content;
  min-width: 180px;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;
  padding: 6px;
  background-color: var(--dropdown-bg, var(--theme-mode));
  border: 1px solid rgba(127, 127, 127, 0.25);
  border-radius: 12px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.18);
}

.language-dropdown-menu.open .language-dropdown-panel {
  display: block;
}

.custom-dropdown-item {
  display: flex;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
  padding: 6px 10px;
  margin: 0;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 400;
  color: var(--text-color);
  white-space: nowrap;
  cursor: pointer;
  background-color: transparent;
  transition: background-color 0.15s ease;
}

.custom-dropdown-item:hover,
.custom-dropdown-item:focus-visible {
  background-color: rgba(127, 127, 127, 0.15);
  outline: none;
}

.custom-dropdown-item.selected {
  font-weight: 600;
  background-color: rgba(255, 150, 27, 0.1);
}

@supports (background-color: color-mix(in srgb, red 10%, transparent)) {
  .custom-dropdown-item.selected {
    background-color: color-mix(in srgb, var(--theme-color) 12%, transparent);
  }
}

.language-flag {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  margin-right: 8px;
}

.language-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.language-check {
  color: var(--theme-color);
  font-weight: 700;
  margin-left: 8px;
}

@media screen and (max-width: 500px) {
  .language-dropdown-panel {
    min-width: 160px;
  }
}`;

export const systemRequirementCss = `
.system-requirement-test-screen {
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .system-requirement-test-screen .prompt-image {
    width: 100%;
  }
}

.system-requirement-test-screen .system-requirement-heading {
  font-weight: 600;
  font-size: 32px;
  margin-bottom: 0;
  margin-top: 31px;
  text-align: center;
  margin-top: 40px;
  font-style: var(--font-style);
  color: var(--text-color);
}

.system-requirement-test-screen .container-prompt {
  width: 97%;
}

.system-requirement-test-screen .system-requirement-description {
  font-family: Poppins, sans-serif;
  font-style: normal;
  font-weight: normal;
  font-size: 16px;
  line-height: 160%;
  text-align: center;
  color: #8D979F;
  width: 650px;
  margin: 30px auto 0;
  font-style: var(--font-style);
}

@media (max-width: 720px) {
  .system-requirement-test-screen .system-requirement-description {
    width: 98%;
  }
}

.system-requirement-test-screen .container-box {
  display: flex;
  justify-content: center;
}

.system-requirement-test-screen .container {
  text-align: center;
}

.system-requirement-test-screen .container-top {
  margin: 25px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.system-requirement-test-screen .container-middle {
  display: flex;
  margin: 45px 0 50px;
}

@media (max-width: 720px) {
  .system-requirement-test-screen .container-middle {
    width: 100%;
  }
}

.system-requirement-test-screen .grey-box,
.system-requirement-test-screen .red-box,
.system-requirement-test-screen .green-box {
  border-radius: 4px;
  width: 42%;
  height: 100px;
  display: flex;
  position: relative;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px 0 16px;
}

.system-requirement-test-screen .grey-box {
  border: 2px solid #dbe4eb;
}

.system-requirement-test-screen .red-box {
  border: 2px solid #e95e5e;
  background-color: #f6f6f9;
  cursor: pointer;
}

.system-requirement-test-screen .green-box {
  border: 2px solid #2FCE82;
}

@media (max-width: 720px) {
  .system-requirement-test-screen .grey-box,
  .system-requirement-test-screen .red-box,
  .system-requirement-test-screen .green-box {
    width: 90%;
    margin: 0 auto;
  }
}

.system-requirement-test-screen .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.system-requirement-test-screen .grey-box-left {
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
}

.system-requirement-test-screen label{
  font-style:var(--font-style);
}

.system-requirement-test-screen .grey-box-left img {
  width: 28px;
}

.system-requirement-test-screen .green-box-left {
  display: flex;
  margin-top: 10px;
  margin-right: 5px;
  justify-content: flex-end;
  align-items: flex-start;
}

.system-requirement-test-screen .grey-box-right {
  display: flex;
  justify-content: center;
  gap: 10px;
  align-items: center;
}
.system-requirement-test-screen .grey-box-right label{
  color: var(--text-color);
  font-style: var(--font-style);
}

.system-requirement-test-screen .grey-box-right img {
  width: 42px;
  height: 42px;
}

.system-requirement-test-screen .src-msg {
  font-family: Poppins, sans-serif;
  font-style: normal;
  font-weight: normal;
  font-size: 16px;
  line-height: 160%;
  text-align: center;
  color: #8D979F;
  margin: 30px auto 0;
}

.system-requirement-test-screen .src-msg-link {
  color: var(--primaryColor);
  text-decoration: underline;
  cursor: pointer;
}

.system-requirement-test-screen .box-section {
  display: flex;
  gap: 15px;
  justify-content: center;
  flex-wrap: wrap;
}

@media (max-width: 720px) {
  .system-requirement-test-screen .box-section {
    flex-direction: column;
    width: 100%;
  }
}

.system-requirement-test-screen .button-section {
  display: flex;
  justify-content: center;
  column-gap:10px;
  align-items: center;
}

@media (max-width: 720px) {
  .system-requirement-test-screen .button-section button {
    width: 50% !important;
  }
}

.system-requirement-test-screen .btn-next {
  width: 200px;
  height: 45px;
  background: #F6F6F9;
  border-radius: 5px;
  border: none;
  font-weight: 600;
  font-size: 16px;
  line-height: 24px;
  color: #A7ABB2;
}

.system-requirement-test-screen .img-rotate {
  animation: spin 3s linear infinite;
}

@-moz-keyframes spin {
  100% {
    -moz-transform: rotate(360deg);
  }
}

@-webkit-keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
  }
}

@keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}
`;

export const systemDiagnosticCss =`.system-diagnostic-test-screen {
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .prompt-image {
    width: 100%;
  }
}

.system-diagnostic-test-screen .heading {
  font-weight: 600;
  font-size: 32px;
  margin-bottom: 0;
  margin-top: 31px;
  text-align: center;
  color: var(--text-color);
  font-style:var(--font-style);
}

.system-diagnostic-test-screen .container-prompt {
  width: 97%;
}

.system-diagnostic-test-screen .diagnostic-hint {
  box-sizing: border-box;
  width: fit-content;
  max-width: calc(100% - 32px);
  margin: 8px auto 10px;
  padding: 8px 14px;
  border-radius: 8px;
  border: 1px solid rgba(233, 94, 94, 0.5);
  background: rgba(233, 94, 94, 0.08);
  color: #E95E5E;
  font-size: 14px;
  line-height: 1.5;
  text-align: center;
}

.system-diagnostic-test-screen .diagnostic-hint[hidden] {
  display: none;
}

.system-diagnostic-test-screen .description {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 16px;
  line-height: 160%;
  text-align: center;
  color: #8D979F;
  width: 650px;
  margin: 10px auto 10px;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .description {
    width: 98%;
  }
}

.system-diagnostic-test-screen .container-box {
  display: flex;
  justify-content: center;
}

.system-diagnostic-test-screen .container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.system-diagnostic-test-screen .container-top {
  margin: 10px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.system-diagnostic-test-screen .container-middle {
  display: flex;
  /* flex-direction: column; */
  margin: 10px 0;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .container-middle {
    width: 100%;
  }
}
.system-diagnostic-test-screen label{
font-style:var(--font-style);}
.system-diagnostic-test-screen .grey-box {
  border: 1px solid #f6f6f9;
  border-radius: 4px;
  width: 118px;
  height: 100px;
  display: flex;
  position: relative;
  font-style:var(--font-style);
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .grey-box {
    width: 90%;
    margin: 0 auto;
  }
}

.system-diagnostic-test-screen .grey-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.system-diagnostic-test-screen .grey-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.system-diagnostic-test-screen .grey-box .grey-box-left img {
  width: 21px;
}

.system-diagnostic-test-screen .red-box {
  border: 1px solid #eca9a9;
  background-color: #f6f6f9;
  cursor: pointer;
  border-radius: 4px;
  width: 200px;
  height: 120px;
  display: flex;
  position: relative;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .red-box {
    width: 90%;
    margin: 0 auto;
  }
}

.system-diagnostic-test-screen .red-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.system-diagnostic-test-screen .red-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.system-diagnostic-test-screen .red-box .grey-box-left img {
  width: 28px;
}

.system-diagnostic-test-screen .green-box {
  border: 1px solid #C3E8D6;
  border-radius: 4px;
  width: 200px;
  height: 120px;
  display: flex;
  position: relative;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .green-box {
    width: 90%;
    margin: 0 auto;
  }
}

.system-diagnostic-test-screen .green-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.system-diagnostic-test-screen .green-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.system-diagnostic-test-screen .green-box .grey-box-left img {
  width: 28px;
}

.system-diagnostic-test-screen .green-box-left {
  display: flex;
  margin-top: 10px;
  margin-right: 5px;
  justify-content: flex-end;
  align-items: flex-start;
}

.system-diagnostic-test-screen .grey-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}
.system-diagnostic-test-screen .grey-box-right  img{
    width: 35px;
}

.system-diagnostic-test-screen .grey-box-right  label{
  font-size: 16px;
  color: var(--text-color);
  font-style:var(--font-style);
}

.system-diagnostic-test-screen .box-section {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .box-section {
    flex-direction: column;
    width: 100%;
  }
}

.system-diagnostic-test-screen .button-section {
  display: flex;
  justify-content: center;
  column-gap:10px;
  align-items: center;
}

@media (max-width: 720px) {
  .system-diagnostic-test-screen .button-section button {
    width: 100% !important;
  }
}

.system-diagnostic-test-screen .btn-next {
  width: 200px;
  height: 45px;
  background: #F6F6F9;
  border-radius: 5px;
  border: #F6F6F9;
  font-weight: 600;
  font-size: 16px;
  line-height: 24px;
  color: #A7ABB2;
}

.system-diagnostic-test-screen .img-rotate {
  -webkit-animation: spin 3s linear infinite;
  -moz-animation: spin 3s linear infinite;
  animation: spin 3s linear infinite;
}

@-moz-keyframes spin {
  100% {
    -moz-transform: rotate(360deg);
  }
}

@-webkit-keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
  }
}

@keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}

.orange-hollow-btn{
  border-style: none;
	font-size: 1em;
	color: var(--theme-color);
	font-weight: 500;
	border-radius: 5px;
	padding: 10px 20px;
  background-color: var(--theme-mode);
  font-style: var(--font-style);
  border: 1px solid var(--theme-color);
  cursor: pointer;
	&:disabled {
		color: #A7ABB2 !important;
		border: 1px solid #F6F6F9 !important;
		background-color: transparent !important;
    cursor:not-allowed;
	}
	&:hover {
		box-shadow: 1px 1px 2px rgb(32 33 36 / 28%)
	}

	&:focus {
		outline: none;
	}

	&:disabled {
		background-image: none;
	}

	&:active {
		transform: scale(0.98); 
	}
}

.orange-filled-btn {
	border-style: none;
	font-size: 1em;
  font-style: var(--font-style);
	color: white;
	font-weight: 500;
	border-radius: 5px;
	padding: 10px 20px;
  background-color: var(--theme-color);
  cursor: pointer;
	&:disabled {
		background-color: rgba(from var(--theme-color) r g b / 0.5);
    color: var(--text-color) !important;
    cursor: not-allowed;
	}
	&:hover {
		box-shadow: 1px 1px 2px rgb(32 33 36 / 28%)
	}

	&:focus {
		outline: none;
	}

	&:disabled {
		background-image: none;
	}

	&:active {
		transform: scale(0.98);
	}
}

.orange-filled-btn:disabled,
.orange-hollow-btn:disabled {
	cursor: not-allowed;
}

@supports not (color: rgb(from red r g b)) {
	.orange-filled-btn:disabled,
	.orange-hollow-btn:disabled {
		opacity: 0.5;
	}
}

/* Inline loader shown inside a button while its action runs (e.g. Upload). */
.button-spinner {
	display: inline-block;
	width: 14px;
	height: 14px;
	margin: 0 6px 2px 0;
	vertical-align: middle;
	border: 2px solid currentColor;
	border-right-color: transparent;
	border-radius: 50%;
	box-sizing: border-box;
	animation: mereos-button-spin 0.7s linear infinite;
}

@keyframes mereos-button-spin {
	to { transform: rotate(360deg); }
}

@media (prefers-reduced-motion: reduce) {
	.button-spinner {
		animation-duration: 1.5s;
	}
}`;

export const browserSecurityCss =`.browswer-security-test-screen {
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .prompt-image {
    width: 100%;
  }
}

.browswer-security-test-screen .heading {
  font-weight: 600;
  font-size: 32px;
  margin-bottom: 0;
  margin-top: 23px;
  text-align: center;
  color: var(--text-color);
  font-style:var(--font-style);
}

.browswer-security-test-screen .container-prompt {
  width: 97%;
}

.browswer-security-test-screen .description {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 14px;
  line-height: 160%;
  text-align: center;
  color: #8D979F;
  width: 650px;
  margin: 5px auto 5px;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .description {
    width: 98%;
  }
}

.browswer-security-test-screen .container-box {
  display: flex;
  justify-content: center;
}

.browswer-security-test-screen .container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.browswer-security-test-screen .container-top {
  margin: 5px 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.browswer-security-test-screen .container-middle {
  display: flex;
  flex-direction: column;
  margin: 10px 0 0 0;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .container-middle {
    width: 100%;
  }
}

.browswer-security-test-screen .grey-box {
  border: 1px solid #f6f6f9;
  border-radius: 4px;
  width: 140px;
  height: 100px;
  display: flex;
  position: relative;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .grey-box {
    width: 90%;
    margin: 0 auto;
  }
}

.browswer-security-test-screen .grey-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.browswer-security-test-screen .grey-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.browswer-security-test-screen .grey-box .grey-box-left img {
  width: 21px;
}

.browswer-security-test-screen .red-box {
  border: 1px solid #eca9a9;
  background-color: #f6f6f9;
  cursor: pointer;
  border-radius: 4px;
  width: 200px;
  height: 120px;
  display: flex;
  position: relative;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .red-box {
    width: 90%;
    margin: 0 auto;
  }
}

.browswer-security-test-screen .red-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.browswer-security-test-screen .red-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.browswer-security-test-screen .red-box .grey-box-left img {
  width: 28px;
}

.browswer-security-test-screen .green-box {
  border: 1px solid #C3E8D6;
  border-radius: 4px;
  width: 200px;
  height: 120px;
  display: flex;
  position: relative;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .green-box {
    width: 90%;
    margin: 0 auto;
  }
}

.browswer-security-test-screen .green-box .green-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}

.browswer-security-test-screen .green-box .grey-box-left {
  display: flex;
  margin-top: 7px;
  margin-right: 7px;
  justify-content: flex-end;
  align-items: flex-start;
  position: absolute;
  right: 0px;
}

.browswer-security-test-screen .green-box .grey-box-left img {
  width: 28px;
}

.browswer-security-test-screen .green-box-left {
  display: flex;
  margin-top: 10px;
  margin-right: 5px;
  justify-content: flex-end;
  align-items: flex-start;
}

.browswer-security-test-screen .grey-box-right {
  width: 200px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
  margin: auto;
  align-items: center;
}
.browswer-security-test-screen .grey-box-right  img{
    width: 35px;
}

.browswer-security-test-screen .grey-box-right  label{
  font-size: 16px;
  color: var(--text-color);
  font-style:var(--font-style);
}

.browswer-security-test-screen .box-section {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
  margin: 0 auto;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .box-section {
    flex-direction: column;
    width: 100%;
  }
}

.browswer-security-test-screen .button-section {
  display: flex;
  justify-content: center;
  align-items: center;
  column-gap:15px;
  width: 76%;
  margin: 15px auto 0px auto;
}

@media (max-width: 720px) {
  .browswer-security-test-screen .button-section button {
    width: 50% !important;
  }
}

.browswer-security-test-screen .btn-next {
  width: 200px;
  height: 45px;
  background: #F6F6F9;
  border-radius: 5px;
  border: #F6F6F9;
  font-weight: 600;
  font-size: 16px;
  line-height: 24px;
  color: #A7ABB2;
}

.browswer-security-test-screen .img-rotate {
  -webkit-animation: spin 3s linear infinite;
  -moz-animation: spin 3s linear infinite;
  animation: spin 3s linear infinite;
}

@-moz-keyframes spin {
  100% {
    -moz-transform: rotate(360deg);
  }
}

@-webkit-keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
  }
}

@keyframes spin {
  100% {
    -webkit-transform: rotate(360deg);
    transform: rotate(360deg);
  }
}

.orange-hollow-btn{
  border-style: none;
	font-size: 1em;
	color: var(--theme-color);
	font-weight: 500;
	border-radius: 5px;
	padding: 10px 20px;
  background-color: var(--theme-mode);
  font-style: var(--font-style);
  border: 1px solid var(--theme-color);
  cursor: pointer;
	&:disabled {
		color: #A7ABB2 !important;
		border: 1px solid #F6F6F9 !important;
		background-color: transparent !important;
    cursor:not-allowed;
	}
	&:hover {
		box-shadow: 1px 1px 2px rgb(32 33 36 / 28%)
	}

	&:focus {
		outline: none;
	}

	&:disabled {
		background-image: none;
	}

	&:active {
		transform: scale(0.98); 
	}
}
.browser-prompt-image{
    width: 330px;
    height: 198px;
    object-fit: contain;
}
.orange-filled-btn {
	border-style: none;
	font-size: 1em;
  font-style: var(--font-style);
	color: white;
	font-weight: 500;
	border-radius: 5px;
	padding: 10px 20px;
  background-color: var(--theme-color);
  cursor: pointer;
	&:disabled {
		background-color: rgba(from var(--theme-color) r g b / 0.5);
    color: var(--text-color) !important;
    cursor: not-allowed;
	}
	&:hover {
		box-shadow: 1px 1px 2px rgb(32 33 36 / 28%)
	}

	&:focus {
		outline: none;
	}

	&:disabled {
		background-image: none;
	}

	&:active {
		transform: scale(0.98); 
	}
}`;

export const preValidationCss = `.pvi-container {
  display: flex;
  flex-direction: column;
  margin: auto;
}
.prevalidation-placeholder{
    width: 400px;
    height: 250px;
    filter: var(--filter-color);
    object-fit: contain;
}
.ivsf-container{
  margin-top: -15px;
}
.pvi-wrapper {
  margin: auto;
  display: flex;
  flex-direction: column;
}

.pvi-header-img {
  margin: 0px auto 0px;
  height: 250px;
  position: relative;
}
.lighting-status{
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 0px;
  font-size: 11px;
  color: white;
  position: absolute;
  top: 7px;
  left: 6px;
  padding: 3px;
  border-radius: 5px;
}
.pvi-instruction-img{
  width: 40px;
  height: 40px;
}
.pvi-webcam-skeleton {
  width: 327px;
  max-width: 100%;
  height: 245px;
}
.pvi-check-steps {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0;
  box-sizing: border-box;
  height: 37px;
  margin: 0;
  padding: 4px;
  flex-shrink: 0;
  border-radius: 999px;
  background: var(--theme-mode, #fff);
  border: 1px solid #ccd5e2;
}
.pvi-check-step {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0 14px;
  height: 100%;
  border-radius: 999px;
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-size: 12px;
  font-weight: 500;
  line-height: 1.2;
  color: var(--text-color);
  opacity: 0.6;
  background: transparent;
  transition: background 0.2s ease, color 0.2s ease, box-shadow 0.2s ease, opacity 0.2s ease;
}
.pvi-check-step__indicator {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ccd5e2;
  flex-shrink: 0;
  transition: background 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}
.pvi-check-step__connector {
  width: 20px;
  height: 2px;
  margin: 0 2px;
  border-radius: 1px;
  background: #ccd5e2;
  flex-shrink: 0;
}
.pvi-check-step--active {
  color: #ffffff;
  opacity: 1;
  background: var(--theme-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
}
.pvi-check-step--active .pvi-check-step__indicator {
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.35);
  animation: pvi-step-pulse 1.4s ease-in-out infinite;
}
.pvi-check-step--complete {
  color: #0f766e;
  opacity: 1;
  background: rgba(20, 184, 166, 0.12);
}
.pvi-check-step--complete .pvi-check-step__indicator {
  background: #14b8a6;
  box-shadow: 0 0 0 3px rgba(20, 184, 166, 0.2);
}
.pvi-check-step--pending {
  opacity: 0.55;
}
@keyframes pvi-step-pulse {
  0%, 100% {
    transform: scale(1);
    opacity: 1;
  }
  50% {
    transform: scale(1.15);
    opacity: 0.85;
  }
}
@media (prefers-reduced-motion: reduce) {
  .pvi-check-step--active .pvi-check-step__indicator {
    animation: none;
  }
}
.multi-device-block {
  margin: auto;
  gap: 10px;
  display: flex;
  margin-top: 30px;
  justify-content: center;
}
.multi-device-block select {
  padding: 10px;
  border: 1px solid lightgray;
  border-radius: 5px;
  width: 100%;
}

.multi-device-block label {
  font-size: 13px;
  font-style:var(--font-style);
}
.camera-container{
}
.camera-container select{
  font-style: var(--font-style);
  background-color:var(--theme-mode);
  color: var(--text-color);
}
.microphone-container{
}
.microphone-container select{
  font-style: var(--font-style);
  background-color:var(--theme-mode);
  color: var(--text-color);
}
.pvi-header-title {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: bold;
  font-size: 26px;
  display: flex;
  align-items: center;
  text-align: center;
  color: #222222;
  margin: 0px auto 0px;
  color: var(--text-color);
}
.my-recorded-video{
  height: 245px;
}
.pvi-msg {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 16px;
  line-height: 160%;
  display: flex;
  align-items: center;
  text-align: center;
  color: #8D979F;
  margin: 0px auto 0px;
}

.pvi-instructions-container {
  display: flex;
  flex-direction: row;
  margin: 10px auto 0px;
}

.pvi-instructions-img {
  height: 48px;
  width: 48px;
  border-radius: 0px;
}

.pvi-instruction-txt {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  color: var(--text-color);
  font-weight: 500;
  font-size: 13px;
  line-height: 24px;
  display: flex;
  align-items: center;
  margin: 0px 15px 0px 5px;
}

.pvi-query-msg {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 14px;
  line-height: 21px;
  display: flex;
  align-items: center;
  text-align: center;
  margin: 9px auto 0px;
  cursor: pointer;
  margin-bottom:10px;
  color: #8D979F;
}

.pvi-btn-container {
  margin: 0px 0px 0px;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
}

.pvi-btn {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 11px 32px;
  background: #0087FD;
  border-radius: 5px;
  border: 0px;
  color: #ffffff;
  margin: auto;
  cursor: pointer;
}

@media (max-width: 720px) {
  .pvi-header-img {
    height: 180px;
    overflow: hidden;
  }
  .my-recorded-video {
    width: 100%;
    max-height: 100%;
  }
  .pvi-instructions-container {
    flex-wrap: wrap;
    justify-content: center;
    row-gap: 8px;
  }
  .multi-device-block {
    flex-wrap: wrap;
  }
  .camera-container, .microphone-container {
    width: 100% !important;
  }
  .pvi-btn-container {
    flex-wrap: wrap;
    row-gap: 10px;
    margin-bottom: 15px;
  }
}
`;

export const identityStepsCss = `.ivs-container {
  margin: auto;
  display: flex;
  flex-direction: column;
}
.steps-container{
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}
@media (max-width: 720px) {
  .ivs-container {
      overflow: auto;
      width: 98%;
  }
}

.ivs-header-img {
  width: 411px;
  height: 230px;
  border-radius: 5px;
  margin: 30px auto 0;
}

.ivs-instructions-container {
  text-align: center;
  display: flex;
  flex-direction: row;
  margin: 20px auto 0;
}

.ivs-instruction {
  display: flex;
  flex-direction: row;
}

.ivs-instruction-step-container {
  margin: 6px 10px 0 5px;
}

.ivs-instruction-step {
  display: flex;
  align-items: center;
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 13px;
  line-height: 19px;
  color: #B7C5D1;
}

.ivs-instruction-txt {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: 500;
  font-size: 14px;
  line-height: 24px;
  display: flex;
  white-space: nowrap;
  align-items: center;
  color: var(--text-color);
  border-bottom: 3.5px solid var(--text-color);
  border-radius: 1px;
  padding-bottom: 10px;
}

.ivs-instruction-txt-orange {
  font-family: Poppins, sans-serif;
  white-space: nowrap;
  font-style: var(--font-style);
  font-weight: 500;
  font-size: 14px;
  line-height: 24px;
  display: flex;
  align-items: center;
  color: var(--theme-color);
  border-bottom: 3.5px solid var(--theme-color);
  border-radius: 1px;
  padding-bottom: 10px;
}

.ivs-btn-container {
  margin: 35px 0 auto;
}

.ivs-query-msg {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 14px;
  line-height: 21px;
  display: flex;
  align-items: center;
  text-align: center;
  color: #8D979F;
  margin: 16px auto 0;
}

.ivs-btn {
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  padding: 11px 32px;
  background: #0087FD;
  border-radius: 5px;
  border: 0;
  color: #ffffff;
  margin: auto;
  cursor: pointer;
}
`;

export const IdentityVerificationScreenOneCss = `.ivso-container {
  margin-left: auto;
  display: flex;
  font-family: 'Poppins', sans-serif;
  justify-content: center;
	flex-direction: column;
}

.ivso-first-wrapper {
	display: flex;
	flex-direction: column;
}
.ivso-webcam-container{
	display: flex;
	align-items: center;
	justify-content: center;
}
.ivso-header-title {
	font-family: Poppins;
	color: var(--text-color);
	font-style: var(--font-style);
	font-weight: bold;
	font-size: 32px;
	display: flex;
	align-items: center;
	text-align: center;
	margin: 0px auto 7px;
}

.ivso-msg {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 16px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	margin: 15px auto 7px;
}

.ivso-header-img-container {
	position: relative;
	margin: 0px auto 0px;
}
.ivso-captured-img{
	width: 350px;
	height: 274px;
	object-fit: cover;
}

.ivso-header-img {
	height: 300px;
	border-radius: 5px;
}

.ivso-header-img-result {
	position: absolute;
	top: 15px;
	right: 15px;
	height: 20px;
}

.ivso-screen-grid {
	position: absolute;
	right: -169px;
	top: 37px;
	height: 195px;
}
.ivso-webcam-container video{
	object-fit: cover;
}
@media (max-width: 720px) {
	.ivso-header-img-container {
		width: 98%;
	}

	.ivso-header-img-container video {
		width: 98%;
	}

	.ivso-header-img {
		width: 98%;
		object-fit: cover;
	}

	.ivso-screen-grid {
		left: 15px;
		top: 50px;
		width: 90%;
	}
}

.ivso-instructions-container {
	text-align: center;
	display: flex;
	flex-direction: row;
	margin: 20px auto 0px;
}

.ivso-instructions-img {
	height: 48px;
	width: 48px;
	border-radius: 0px;
}

.ivso-instruction-step-container {
	margin: 0px 25px 0px 5px;
}

.ivso-instruction-step {
	display: flex;
	align-items: center;
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 13px;
	line-height: 19px;
	color: #B7C5D1;
}

.ivso-instruction-txt {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: 500;
	font-size: 16px;
	line-height: 24px;
	display: flex;
	align-items: center;
	color: #222222;
}

.ivso-btn-container {
	margin: 10px auto 0px;
	display: flex;
	flex-direction: row;
	column-gap: 20px;
}

.ivso-query-msg {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 14px;
	line-height: 21px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	margin: 0px auto 0px;
}

.ivso-retake-btn,
.ivso-btn {
	display: flex;
	flex-direction: row;
	justify-content: center;
	align-items: center;
	padding: 11px 32px;
	border-radius: 5px;
	color: #ffffff;
	margin: auto;
	cursor: pointer;
}

.ivso-retake-btn {
	background: #0087FD;
	border: 0px;
}

.ivso-btn {
	background: #0087FD;
	border: 0px;
}
`;

export const IdentityVerificationScreenTwoCss = `
.ivst-container {
    margin: auto;
}

.ivst-wrapper {
    display: flex;
    flex-direction: column;
}

.ivst-header-img-container {
    position: relative;
    margin: 10px auto 0px;
}

@media (max-width: 720px) {
    .ivst-header-img-container {
        width: 98%;
    }
    .ivst-header-img-container video {
        width: 98%;
    }
}

.ivst-header-img {
    height: 280px;
    border-radius: 5px;
}

@media (max-width: 720px) {
    .ivst-header-img {
        width: 100%;
        object-fit: cover;
    }
}

.ivst-header-img-result {
    position: absolute;
    top: 15px;
    right: 15px;
    height: 20px;
}

@media (max-width: 720px) {
    .ivst-header-img-result {
        top: 28px;
    }
}

.ivst-screen-grid {
    position: absolute;
    left: 19px;
    top: 37px;
    height: 187px;
}

@media (max-width: 720px) {
    .ivst-screen-grid {
        width: 85%;
    }
}

.step-2-header-title {
    font-family: Poppins;
    font-style: var(--font-style);
    color: var(--text-color);
    font-weight: bold;
    font-size: 35px;
    display: flex;
    align-items: center;
    text-align: center;
    margin: 5px auto 0px;
}

.ivst-msg {
    font-family: Poppins;
    font-style: var(--font-style);
    font-weight: normal;
    font-size: 15px;
    display: flex;
    align-items: center;
    text-align: center;
    color: #8D979F;
    margin: 0px auto 0px;
}

.ivst-instructions-container {
    text-align: center;
    display: flex;
    flex-direction: row;
    margin: 20px auto 0px;
}

.ivst-instructions-img {
    height: 48px;
    width: 48px;
    border-radius: 0px;
}

.ivst-instruction-step-container {
    margin: 0px 25px 0px 5px;
}

.ivst-instruction-step {
    display: flex;
    align-items: center;
    font-family: Poppins;
    font-style: var(--font-style);
    font-weight: normal;
    font-size: 13px;
    line-height: 19px;
    color: #B7C5D1;
}

.ivst-instruction-txt {
    font-family: Poppins;
    font-style: var(--font-style);
    font-weight: 500;
    font-size: 16px;
    line-height: 24px;
    display: flex;
    align-items: center;
    color: #222222;
}

.ivst-btn-container {
    display: flex;
    justify-content: center;
    gap: 20px;
    margin: 20px auto 0px;
}

@media (max-width: 720px) {
    .ivst-btn-container {
        flex-direction: column;
        margin: 30px 0 0 0;
    }
}

.ivst-query-msg {
    font-size: 14px;
    line-height: 21px;
    text-align: center;
    color: #8D979F;
    margin: 6px auto 0px;
    font-style: var(--font-style);
    max-width: 600px;
}
.first-header-msg {
    font-family: Poppins;
    font-style: var(--font-style);
    font-weight: normal;
    font-size: 16px;
    line-height: 160%;
    display: flex;
    align-items: center;
    text-align: center;
    color: #8D979F;
    margin: 0px auto 0px;
}
.ivst-header-title {
    font-weight: bold;
    font-size: 32px;
    display: flex;
    align-items: center;
    text-align: center;
    color: var(--text-color);
    margin: 0px auto 0px;
}

.ivst-file {
    text-decoration: underline;
    color: var(--theme-color); /* Assuming $primaryColor is defined in colors.scss */
    cursor: pointer;
}
`;

export const IdentityVerificationScreenThreeCss = `.ivst-container {
  display: flex;
  flex-direction: column;
}

.ivst-container #audio-wavesform-canvas {
  width: 100%;
  max-width: 100%;
  margin: 0 auto;
}

.ivst-container .ivst-mic-placeholder {
  position: relative;
  width: 100%;
  max-width: 800px;
  /* Sized by its content: a fixed 4:1 shape got too short on narrower windows and clipped the icon. */
  min-height: 180px;
  margin: 24px auto 20px;
  box-sizing: border-box;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px 36px;
  text-align: center;
  overflow: hidden;
}

.ivst-container .ivst-mic-placeholder-wave {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 3px;
  height: 12px;
  opacity: 0.35;
  pointer-events: none;
}

.ivst-container .ivst-mic-placeholder-wave span {
  flex: 1;
  border-radius: 2px 2px 0 0;
  background: var(--theme-color, #FF961B);
}

.ivst-container .ivst-mic-placeholder-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 56px;
  height: 56px;
  margin-bottom: 18px;
  border-radius: 50%;
  color: #E95E5E;
  background: rgba(233, 94, 94, 0.12);
  box-shadow: 0 0 0 8px rgba(233, 94, 94, 0.06);
}

.ivst-container .ivst-mic-placeholder-title {
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--text-color);
}

.ivst-container .ivst-mic-placeholder-text {
  margin-top: 6px;
  font-family: Poppins, sans-serif;
  font-style: var(--font-style);
  font-size: 13px;
  line-height: 1.5;
  color: #8D979F;
}

@media (max-width: 720px) {
  .ivst-container #audio-wavesform-canvas {
      width: 100%;
      height: 150px;
  }
  .ivst-container .ivst-mic-placeholder {
      min-height: 160px;
      margin: 16px auto;
      padding: 20px 12px 32px;
  }
  .ivst-container .ivst-mic-placeholder-badge {
      width: 44px;
      height: 44px;
      margin-bottom: 8px;
  }
  .ivst-container .ivst-mic-placeholder-title {
      font-size: 14px;
  }
}

.ivst-container .recording-text {
  text-align: center;
  font-size: 18px;
  color: var(--theme-color); /* $primaryColor */
  text-transform: capitalize;
}

.ivst-container .ivst-wrapper {
  margin: auto;
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .ivst-container .ivst-wrapper {
      margin: 0;
  }
}

.ivst-container .ivst-header-img {
  width: 411px;
  height: 230px;
  border-radius: 5px;
  margin: 30px auto 0px;
}

.ivst-container .ivst-header-title {
  font-weight: bold;
  font-size: 35px;
  display: flex;
  align-items: center;
  text-align: center;
  color: var(--text-color);
  margin: 15px auto 0px;
}

.ivst-container .ivst-query-msg {
  color: #8d979f;
  font-size: 16px;
  margin-top: 14px;
  margin-bottom: 0px;
  text-align: center;
  font-style: var(--font-style);
}

.ivst-container .mic-checking-txt {
  text-align: center;
  font-size: 16px;
}

.ivst-container .audio-timer {
  text-align: center;
  font-size: 16px;
}

.ivst-container .audio-timer span {
  color: var(--theme-color); /* $primaryColor */
  font-size: 17px;
  font-weight: 500;
}

.ivst-container .error-msg {
  color: red;
  font-size: 16px;
  margin-top: 14px;
  margin-bottom: 0px;
  text-align: center;
}

.ivst-container .audio-test-msg {
  font-size: 15px;
  display: flex;
  align-items: center;
  text-align: center;
  color: #8d979f;
  margin: 15px auto 0px;
  font-style: var(--font-style);
}

.ivst-container .ivst-instructions-container {
  text-align: center;
  display: flex;
  flex-direction: row;
  margin: 20px auto 0px;
}

.ivst-container .ivst-instructions-img {
  height: 48px;
  width: 48px;
  border-radius: 0px;
}

.ivst-container .ivst-instruction-step-container {
  margin: 0px 25px 0px 5px;
}

.ivst-container .ivst-instruction-step {
  display: flex;
  align-items: center;
  font-size: 13px;
  line-height: 19px;
  color: #b7c5d1;
  font-style:var(--font-style);
}

.ivst-container .volum-checker {
  text-align: center;
  color: red;
  font-size: 16px;
}

.ivst-container .ivst-instruction-txt {
  font-weight: 500;
  font-size: 16px;
  line-height: 24px;
  display: flex;
  align-items: center;
  color: #222222;
}

.ivst-container .ivst-btn-container {
  display: flex;
  margin: 20px auto 0px;
  gap: 20px;
}

@media (max-width: 720px) {
  .ivst-container .ivst-btn-container {
      flex-direction: column;
      margin: 0;
  }
}

.ivst-container .ivst-audio-text {
  padding: 10px 20px;
  background-color: var(--theme-mode);
  color: var(--text-color);
	border: 1px solid white;
  font-weight: 500;
  font-size: 16px;
  line-height: 140%;
  margin: auto;
  border-radius: 5px;
  margin: 20px auto 10px;
}
`;

export const IdentityVerificationScreenFourCss = `.screen-four-container {
	margin: auto;
}
.camera-error-icon{
  width: 200px;
}
.room-scan-wrapper {
	display: flex;
	flex-direction: column;
}

.ivsf-header-img-container {
	position: relative;
	margin: 0px auto 0px;
}

@media(max-width:720px) {
	.ivsf-header-img-container {
		width: 98%;
	}
	.ivsf-header-img-container video {
		width: 98%;
	}
	.my-recorded-video {
		width: 98%;
		margin: 0;
	}
}

.my-recorded-video2 {
	width: 400px;
	height: 250px;
}

.ivsf-header-img {
	height: 300px;
	width: 400px;
	border-radius: 5px;
}

.ivsf-recording-badge-container {
	position: absolute;
	right: 10px;
	top: 10px;
	background-color: #E95E5E;
	border-radius: 5px;
	color: #ffffff;
	display: flex;
	align-items: center;
	padding: 5px 10px;
	text-transform: lowercase;
}

.ivsf-recording-timer {
	margin-left: 6px;
	font-variant-numeric: tabular-nums;
}

.ivsf-recording-dot {
	font-size: 20px;
	margin-right: 5px;
	width: 8px;
}

.ivsf-recording-badge {
	font-size: 12px;
}

.room-scan-header-title {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: bold;
	font-size: 34px;
	display: flex;
	align-items: center;
	text-align: center;
	color: var(--text-color);
	margin: 20px auto 0px !important;
}

.ivsf-msg {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 15px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	margin: 0px auto 10px !important;
}

.ivsf-instructions-container {
	text-align: center;
	display: flex;
	flex-direction: row;
	margin: 20px auto 0px;
}

.ivsf-instructions-img {
	height: 48px;
	width: 48px;
	border-radius: 0px;
}

.ivsf-instruction-step-container {
	margin: 0px 25px 0px 5px;
}

.ivsf-instruction-step {
	display: flex;
	align-items: center;
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 13px;
	line-height: 19px;
	color: #B7C5D1;
}

.ivsf-instruction-txt {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: 500;
	font-size: 16px;
	line-height: 24px;
	display: flex;
	align-items: center;
	color: #222222;
}

.ivsf-btn-container {
	display: flex;
	margin: 15px auto 0px !important;
	gap: 20px;
}

@media(max-width:720px) {
	.ivsf-btn-container {
		flex-direction: column;
		margin: 30px 0 0 0;
	}
}

.ivsf-query-msg {
	font-family: Poppins;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 14px;
	line-height: 21px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	margin: 0px auto 0px !important;
}

.ivsf-btn {
	display: flex;
	flex-direction: row;
	justify-content: center;
	align-items: center;
	padding: 11px 32px;
	background: #0087FD;
	border-radius: 5px;
	border: 0px;
	color: #ffffff;
	margin: auto;
	cursor: pointer;
}
`;

export const MobileProctoringCss = `.mobile-conection-container {
  display: flex;
  flex-direction: column;
}
.button-loader {
    display: flex;
    align-items: center;
    gap: 8px;
}

.spinner-small {
    width: 16px;
    height: 16px;
    border: 2px solid #ffffff;
    border-top: 2px solid transparent;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}
.ivsf-wrapper {
  margin: auto;
  display: flex;
  flex-direction: column;
}

@media (max-width: 720px) {
  .ivsf-wrapper {
    margin: 0;
  }
}

.mobile-connection-banner {
  margin: 10px auto 5px;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
}

.mobile-connection-banner .banner-image {
  width: 400px;
  height: 240px;
  object-fit: cover;  
  border-radius: 5px;
}

.mobile-connection-banner .banner-info-box {
  background: #e5f3ff;
  width: 272px;
  position: absolute;
  padding: 10px;
  border-radius: 10px;
  right: -198px;
  top: 12%;
}

.mobile-connection-banner .banner-info-box .title {
  display: flex;
  align-items: center;
  gap: 9px;
}

.mobile-connection-banner .banner-info-box .title p {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 0;
  margin-top: 0;
    font-style:var(--font-style);
}

.mobile-connection-banner .banner-info-box .desc {
  font-size: 13px;
  color: #8D979F;
  margin-left: 8px;
}

.bottom-desc {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #8D979F;
  width: 53%;
  margin-left: auto;
  font-size: 14px;
  text-align: center;
  margin-right: auto;
}

.bottom-desc p {
  width: 884px;
  font-style:var(--font-style);
}

.example-text {
  color: #8d979f;
  font-size: 15px;
  font-style:var(--font-style);
}

.bottom-desc-remote {
  width: 700px;
  text-align: start;
  display: flex;
  column-gap: 13px;
  justify-content: center;
  color: #8d979f;
  font-style:var(--font-style);
}

.bottom-desc-remote input {
  accent-color: var(--theme-color);
}
.bottom-desc-remote span{
  margin: 0;
  font-size: 15px;
  cursor:pointer;
  font-style:var(--font-style);
}
.qr-code-container {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  flex-direction: column;
  row-gap: 10px;
  margin-top: 30px;
}
.qr-code-container canvas{
  width: 200px !important;
  height: 200px !important;
}
.qr-code-container .qr-code {
  background: #F4F7F9;
  padding: 10px;
  border: 0;
}

.qr-code-container .qr-code svg {
  height: 167px !important;
  max-width: 168px !important;
  width: 167px !important;    
}

.remote-mobile-video {
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  row-gap: 10px;
  margin-top: 10px;
  position: relative;
}

.remote-mobile-video img {
  width: 350px;
  height: 235px;
  object-fit: cover;
  border-radius: 8px;
}

.remote-mobile-video div video {
  width: 350px;
  height: 235px;
  object-fit: cover;
  border-radius: 8px;
}

.ivsf-header-img {
  height: 300px;
  border-radius: 5px;
  margin: 30px auto 0px;
  font-style:var(--font-style);
}

@media (max-width: 720px) {
  .ivsf-header-img {
    width: 100%;
  }
}

.mobile-header-title {
  font-family: Poppins;
  font-style: var(--font-style);
  font-weight: bold;
  font-size: 35px;
  display: flex;
  align-items: center;
  text-align: center;
  color: var(--text-color);
  margin: 15px auto 0px;
}

.ivsf-msg {
  font-family: Poppins;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 16px;
  line-height: 160%;
  display: flex;
  align-items: center;
  text-align: center;
  color: #8D979F;
  margin: 10px auto 0px;
}

.ivsf-instructions-container {
  text-align: center;
  display: flex;
  flex-direction: row;
  margin: 20px auto 0px;
}

.ivsf-instructions-container .ivsf-instructions-img {
  height: 48px;
  width: 48px;
  border-radius: 0px;
}

.ivsf-instruction-step-container {
  margin: 0px 25px 0px 5px;
}

.ivsf-instruction-step {
  display: flex;
  align-items: center;
  font-family: Poppins;
  font-style: var(--font-style);
  font-weight: normal;
  font-size: 13px;
  line-height: 19px;
  color: #B7C5D1;
}

.ivsf-instruction-txt {
  font-family: Poppins;
  font-style: var(--font-style);
  font-weight: 500;
  font-size: 16px;
  line-height: 24px;
  display: flex;
  align-items: center;
  color: #222222;
}

.mobile-btn-container {
  display: flex;
  justify-content: center;
  margin: 0px auto 0px;
  gap: 20px;
}

@media (max-width: 720px) {
  .ivsf-btn-container {
    margin: 19px 0 0 0;
    flex-direction: column;
  }
}

.ivsf-query-msg {
  font-size: 14px;
  margin: 20px auto 0px;
  color: #8D979F;
}

.ivsf-multi-screen-notice {
  max-width: 480px;
  margin: 12px auto 0px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgb(233 162 59 / 12%);
  color: #E9A23B;
  font-family: Poppins;
  font-size: 13px;
  line-height: 19px;
  text-align: center;
}

.mobile-broadcastin-container{
  display: flex;
  align-items: center;
  column-gap: 19px;
}
.remote-mobile-video{
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  row-gap: 10px;  
}
.video-loader{
  position: relative;
}
.spinner {
  position: absolute;
  left: 50%;
  top: -115px;
  transform: translate(-50%, -50%);
  z-index: 214748364;
  text-align: center;
}

.spinner > div {
  width: 18px;
  height: 18px;
  background-color: white;
  border-radius: 100%;
  display: inline-block;
  animation: sk-bouncedelay 1.4s infinite ease-in-out both;
}

.spinner .bounce1 {
  animation-delay: -0.32s;
  background-color: var(--theme-color);;
}

.spinner .bounce2 {
  animation-delay: -0.16s;
  background-color: var(--theme-color);;
}

.spinner .bounce3 {
  animation-delay: -0.16s;
  background-color: var(--theme-color);;
}

@keyframes sk-bouncedelay {
  0%, 80%, 100% {
      transform: scale(0);
  }
  40% {
      transform: scale(1);
  }
}
`;

export const IdentityVerificationScreenFiveCss = `.screen-share-container {
	display: flex;
	flex-direction: column;
}

.screen-wrapper {
	margin: auto;
	display: flex;
	flex-direction: column;
}

@media (max-width: 720px) {
	.screen-wrapper {
		margin: 0;
		/* The language selector and Need Help sit absolutely over the top of the modal. */
		padding-top: 64px;
	}
}

.screen-share-dummy {
	/* Shrinks on short windows so the step fits without a scrollbar. */
	height: clamp(150px, 33vh, 260px);
	display: flex;
	border-radius: 5px;
	align-items: center;
	justify-content: center;
	margin-top: 4px;
	margin-bottom: 0;
  filter:var(--filter-color);
}

@media (max-width: 720px) {
	.screen-share-dummy {
		width: 100%;
		height: auto;
		max-height: 33vh;
		object-fit: contain;
	}
}

.ivsf-header-titles {
	font-family: Poppins, sans-serif;
	font-style: var(--font-style);
	font-weight: bold;
	font-size: 35px;
	display: flex;
	align-items: center;
	text-align: center;
	color: var(--text-color);
	margin: 12px auto 0;
}

.screen-desc {
	font-family: Poppins, sans-serif;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 15px;
	display: flex;
	align-items: center;
	text-align: center;
	color: #8D979F;
	margin: 6px auto 0;
}

.ivsf-instructions-container {
	text-align: center;
	display: flex;
	flex-direction: row;
	margin: 20px auto 0;
}

.ivsf-instructions-img {
	height: 48px;
	width: 48px;
	border-radius: 0;
}

.ivsf-instruction-step-container {
	margin: 0 25px 0 5px;
}

.ivsf-instruction-step {
	display: flex;
	align-items: center;
	font-family: Poppins, sans-serif;
	font-style: var(--font-style);
	font-weight: normal;
	font-size: 13px;
	line-height: 19px;
	color: #B7C5D1;
}

.ivsf-instruction-txt {
	font-family: Poppins, sans-serif;
	font-style: var(--font-style);
	font-weight: 500;
	font-size: 16px;
	line-height: 24px;
	display: flex;
	align-items: center;
	color: #222222;
}

.ivsf-btn-container {
	display: flex;
	justify-content: center;
	margin: 24px auto 28px;
	gap: 20px;
}

@media (max-width: 720px) {
	.ivsf-btn-container {
		margin: 19px 0 0 0;
		flex-direction: column;
	}
}

/* Scoped + !important: another screen's .ivsf-query-msg forces margin 0 !important in the same shadow root. */
.screen-share-container .ivsf-query-msg {
	font-size: 14px;
	max-width: 760px;
	margin: 22px auto 0 !important;
	color: #8D979F;
}

@media (max-width: 720px) {
	.screen-share-container .ivsf-header-titles {
		font-size: 24px;
		justify-content: center;
	}

	.screen-share-container .screen-desc {
		font-size: 13px;
		justify-content: center;
		padding: 0 8px;
	}

	.screen-share-container .steps-container {
		flex-wrap: wrap;
		row-gap: 8px;
	}

	.screen-share-container .ivsf-query-msg {
		font-size: 13px;
		margin: 14px auto 0 !important;
		padding: 0 8px;
		text-align: center;
	}

	.screen-share-container .ivsf-btn-container {
		align-items: center;
		margin: 16px auto 20px;
	}
}
`;

export const spinner = `.spinner {
    position: relative;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
    z-index: 214748364;
    text-align: center;
}

.spinner > div {
    width: 18px;
    height: 18px;
    background-color: white;
    border-radius: 100%;
    display: inline-block;
    animation: sk-bouncedelay 1.4s infinite ease-in-out both;
}

.spinner .bounce1 {
    animation-delay: -0.32s;
    background-color: var(--theme-color);;
}

.spinner .bounce2 {
    animation-delay: -0.16s;
    background-color: var(--theme-color);;
}

.spinner .bounce3 {
    animation-delay: -0.16s;
    background-color: var(--theme-color);;
}

@keyframes sk-bouncedelay {
    0%, 80%, 100% {
        transform: scale(0);
    }
    40% {
        transform: scale(1);
    }
}
`;

export const startRecordingCSS =`
.local-video-container {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 120px;
  height: auto;
  border: 1px solid #ccc;
  border-radius: 4px;
  overflow: hidden;
  background-color: #f0f0f0;
}
  
body{
  position: relative;
}

.local-video-container video {
  width: 100%;
  height: auto;
  display: block;
}
.remote-video{
  display: flex;
  justify-content: center;
}
.remote-video .video-attached{
  display: block;
  width: 100%;
  height: auto;
}

/* Camera box: same design as dashboard-candidate's VideoRecordingContainer */
.user-videos-remote{
  display: flex;
  position: fixed;
  top: 20px;
  left: 20px;
  column-gap: 10px;
  flex-direction: column;
  box-sizing: border-box;
  width: 200px;
  padding: 8px;
  background: var(--video-style);
  border-radius: 10px;
  z-index: 9999999;
  cursor: move;
}

.user-videos-remote .user-video-header{
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 22px;
  margin-bottom: 8px;
}
.user-videos-remote .user-video-header .recording-heading{
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.3;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-color);
  font-style: var(--font-style);
}

/* "REC" pill: sizes to its text so longer translations aren't cut off */
.recording-badge-container-header {
  flex: 0 1 auto;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 65%;
  height: 20px;
  padding: 0 8px;
  box-sizing: border-box;
  border-radius: 999px;
  background-color: #e5484d;
  color: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 15%);
  white-space: nowrap;
  overflow: hidden;
}
.recording-badge-container-header::before {
  content: '';
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fff;
  animation: recording-badge-pulse 1.6s ease-in-out infinite;
}
.recording-badge-container-header .ivsf-recording-dot {
  display: none;
}
@keyframes recording-badge-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.35; transform: scale(0.8); }
}
@media (prefers-reduced-motion: reduce) {
  .recording-badge-container-header::before {
    animation: none;
  }
}

.permission-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  /* Above the integrator's own page loaders, one below the help chat so candidates can still reach it. */
  z-index: 2147483646;
  animation: fadeIn 0.3s ease-out;
}

.permission-modal {
  background: white;
  border-radius: 12px;
  padding: 0;
  max-width: 500px;
  width: 90%;
  max-height: 90vh;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
  animation: slideIn 0.3s ease-out;
  position: relative;
}

.permission-modal-header {
  background: var(--theme-color);
  color: white;
  padding: 15px;
  text-align: center;
  position: relative;
  border-radius: 10px 10px 0px 0px;
}

.permission-modal-header::before {
  content: '📹';
  font-size: 37px;
  display: block;
  margin-bottom: 8px;
  animation: pulse 2s infinite;
}

.permission-modal-header h3 {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  font-style:var(--font-style);
}

.permission-modal-body {
  padding: 20px 15px;
  background-color:var(--theme-mode);
  border-radius: 0px 0px 10px 10px;
}

.permission-instructions p {
  color: #333;
  font-size: 16px;
  line-height: 1.6;
  margin: 0 0 20px 0;
  font-style:var(--font-style);
}

.permission-instructions p:first-of-type {
  font-weight: 500;
  color: var(--text-color);
}

.permission-instructions ol {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 15px 15px 15px 30px;
  margin: 15px 0;
  border-left: 4px solid #ff6b6b;
}

.permission-instructions ol li {
  color: #2c3e50;
  font-size: 15px;
  line-height: 1.8;
  margin-bottom: 8px;
  position: relative;
}

.permission-instructions ol li::marker {
  font-weight: bold;
  color: #ff6b6b;
}

.browser-instructions {
  background: #fff3cd;
  border: 1px solid #ffeaa7;
  border-radius: 8px;
  padding: 16px;
  margin: 16px 0;
}

.browser-instructions h4 {
  margin: 0 0 12px 0;
  color: #856404;
  font-size: 16px;
  font-style:var(--font-style);
}

.browser-instructions ul {
  margin: 0;
  padding-left: 20px;
  color: #856404;
}

.browser-instructions ul li {
  margin-bottom: 4px;
  font-size: 14px;
}

.permission-modal-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-top: 24px;
}

.permission-btn {
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 16px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s ease;
  text-decoration: none;
  display: inline-block;
  text-align: center;
  min-width: 120px;
}


.permission-modal-close {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: background 0.3s ease;
}

.permission-modal-close:hover {
  background: rgba(255, 255, 255, 0.3);
}

/* Animations */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes slideIn {
  from { 
    opacity: 0;
    transform: translateY(-50px) scale(0.9);
  }
  to { 
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

/* Mobile Responsive */
@media (max-width: 768px) {
  .permission-modal {
    width: 95%;
    margin: 20px;
  }

  .permission-modal-buttons {
    flex-direction: column;
  }

  .permission-btn {
    width: 100%;
  }
}
.recording-badge-container-header .recording-text{
  margin: 0;
  min-width: 0;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.user-videos-remote #user-video-element {
  border-radius: 8px;
}

.user-videos-remote .btn-container{
  display: flex;
  justify-content: center;
  align-items: center;
  column-gap: 11px;
  padding-bottom: 10px;
}

.user-videos-remote .btn-container .arrow-icon-btn{
  border: 2px solid var(--primary-color);
  padding: 6px;
  width: 40px;
  height: auto;
  border-radius: 6px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}
.user-videos-remote .btn-container .arrow-icon-btn .bottom-icon{
  transform: rotate(180deg);
}

/* Footer Styles */
.webcam-footer-wrapper {
  flex-shrink: 0;
  padding: 8px;
  border-top: 1px solid #d1d9e6;
}

/* Controls overlaid on the bottom of the video: − left, + right (pause in between) */
.user-view-footer {
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  column-gap: 12px;
  z-index: 1000000000;
}

.zoom-btns {
  width: 24px;
  height: 24px;
  padding: 0;
  border-radius: 50%;
  border: none;
  background: rgb(0 0 0 / 15%);
  color: white;
  font-size: 18px;
  font-weight: bold;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s ease;
}

.zoom-btns:hover {
  background: rgb(0 0 0 / 40%);
}

.zoom-btns:active {
  background: rgb(0 0 0 / 50%);
}

.zoom-btns:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pause-resume-btn {
  height: 32px;
  padding: 0 12px;
  border-radius: 6px;
  border: 1px solid #ccd5e2;
  background: white;
  color: #333;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.pause-resume-btn:hover {
  background: #f5f5f5;
  border-color: #999;
}

.pause-resume-btn:active {
  background: #e9e9e9;
}

.user-view-footer .pause-resume-btn {
  height: 24px;
  padding: 0 10px;
  border: none;
  border-radius: 12px;
  background: rgb(0 0 0 / 15%);
  color: white;
  font-size: 11px;
}

.user-view-footer .pause-resume-btn:hover {
  background: rgb(0 0 0 / 40%);
}

.user-view-footer .pause-resume-btn:active {
  background: rgb(0 0 0 / 50%);
}

.pause-resume-btn--standalone {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 9999;
  height: 36px;
  padding: 0 16px;
  border: none;
  border-radius: 8px;
  box-shadow: 1px 1px 5px 1px #f1f1f1;
  background: var(--theme-color);
  color: #ffffff;
}

.pause-resume-btn--standalone:hover {
  background: var(--theme-color);
  box-shadow: 1px 1px 2px rgb(32 33 36 / 28%);
}

.pause-resume-btn--standalone:active {
  background: var(--theme-color);
  opacity: 0.9;
}

.recording-badge-container-header--paused {
  background-color: #64748b;
}
.recording-badge-container-header--paused::before {
  animation: none;
  opacity: 0.8;
}

.pause-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.85);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 999999999;
  backdrop-filter: blur(5px);
}

.pause-modal {
  background-color: var(--theme-mode);
  border-radius: 12px;
  width: 90%;
  max-width: 420px;
  padding: 32px 24px;
  text-align: center;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
}

.pause-modal-icon {
  font-size: 48px;
  margin-bottom: 20px;
  color:var(--text-color);
}

.pause-modal-title {
  margin: 0 0 16px 0;
  color: var(--text-color);
  font-size: 22px;
  font-weight: 600;
  font-style: var(--font-style);
}

.pause-modal-message {
  margin: 0 0 28px 0;
  color: var(--text-color);
  font-size: 15px;
  line-height: 1.6;
  font-style: var(--font-style);
}

.pause-modal-button {
  width: 100%;
}
`;


export const permissionModalStyle = `
.permission-modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 2147483646;
}

.permission-modal {
    background: white;
    border-radius: 8px;
    width: 90%;
    max-width: 500px;
    max-height: 90vh;
    overflow-y: auto;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.permission-modal-header {
    padding: 20px 24px;
    border-bottom: 1px solid #e5e7eb;
    display: flex;
    justify-content: space-between;
    align-items: center;
}

.permission-modal-header h3 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
    color: #111827;
}

.permission-modal-close {
    background: none;
    border: none;
    font-size: 24px;
    cursor: pointer;
    color: #6b7280;
    padding: 0;
    line-height: 1;
}

.permission-modal-close:hover {
    color: #111827;
}

.permission-modal-body {
    padding: 24px;
}

.permission-instructions p {
    margin: 0 0 16px;
    color: #374151;
    line-height: 1.5;
}

.permission-instructions ol,
.permission-instructions ul {
    margin: 0 0 20px;
    padding-left: 20px;
}

.permission-instructions li {
    margin-bottom: 8px;
    color: #4b5563;
    line-height: 1.5;
}

.browser-instructions {
    background-color: #f9fafb;
    padding: 16px;
    border-radius: 6px;
    margin: 16px 0;
}

.browser-instructions h4 {
    margin: 0 0 12px;
    font-size: 14px;
    font-weight: 600;
    color: #111827;
}

.browser-instructions ul {
    margin: 0;
}

.browser-instructions li {
    margin-bottom: 8px;
    font-size: 13px;
}

.browser-instructions strong {
    color: #111827;
    font-weight: 600;
}

.permission-modal-buttons {
    display: flex;
    justify-content: flex-end;
    margin-top: 20px;
}

.orange-filled-btn {
    background-color: #f97316;
    color: white;
    border: none;
    padding: 10px 20px;
    border-radius: 6px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
}

.orange-filled-btn:hover {
    background-color: #ea580c;
}

.orange-filled-btn:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(249, 115, 22, 0.5);
}
`;