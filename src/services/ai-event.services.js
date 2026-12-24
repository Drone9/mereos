import axios from '../utils/axios.js';
import { authenticatedRequest } from '../utils/functions.js';

export const createAiEvent = async (data) => {
	return authenticatedRequest(config => 
		axios.post(`/sessions/candidate_ai_event/`, data,config)
	);
};

export const bulkRegisterAIEvents = async (data) => {
	return authenticatedRequest(config => 
		axios.post(`/sessions/candidate_bulk_ai_events/`,data,config)
	);
};