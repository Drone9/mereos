import axios from '../utils/axios.js';
import { authenticatedRequest } from '../utils/functions.js';

export const createEvent = async (data) => {
	return authenticatedRequest(config => 
		axios.post(`/sessions/candidate_event/`, data,config)
	);
};

export const bulkRegisterEvents = async (data) => {
	return authenticatedRequest(config => 
		axios.post(`/sessions/candidate_bulk_events/`,data,config)
	);
};