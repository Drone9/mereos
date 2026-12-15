import axios from 'axios';
import { BASE_URL, CONTENT_TYPE } from './constant';

const createTokenExpiredError = () => ({
	type: 'error',
	message: 'token_expired_login_again_to_perform_this_action',
	code: 40023,
	details: 'Authentication token has expired'
});

const callbackKeys = [
	'globalCallback',
	'startRecordingCallBack',
	'stopRecordingCallBack',
	'stopPrecheckCallBack'
];

export const notifyTokenExpired = () => {
	const errorObj = createTokenExpiredError();
	// The callbacks live on window.mereos; reading them from window meant 40023 never reached
	// the integrator. One integrator function can be stored under several keys: call it once.
	const notified = new Set();

	callbackKeys.forEach(callbackKey => {
		const callback = window.mereos?.[callbackKey];
		if (typeof callback !== 'function' || notified.has(callback)) return;
		notified.add(callback);
		try {
			callback(errorObj);
		} catch (error) {
			console.error('Token-expired callback threw', error);
		}
	});
};

const axiosInstance = axios.create({
	baseURL: BASE_URL,
	headers: {
		'content-type': CONTENT_TYPE.JSON,
	},
});

axiosInstance.interceptors.response.use(
	response => response,
	error => {
		if (error.response && error.response.status === 401) {
			localStorage.removeItem('mereosToken');
			notifyTokenExpired();
		}
		return Promise.reject(error);
	}
);

export default axiosInstance;