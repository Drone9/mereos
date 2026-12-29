import axiosInstance from '../utils/axios';
import { authenticatedRequest } from '../utils/functions';

export const getRecordingSid = async (data) => {
	return authenticatedRequest(config => 
		axiosInstance.post('/twilio/get_SID/',data,config)
	);
};

export const getCreateRoom = async (data) => {
	return authenticatedRequest(config => 
		axiosInstance.post('/twilio/candidate_get_create_room/',data,config)
	);
};


export const fetchIceServers = async () => {
	return authenticatedRequest(config => 
		axiosInstance.get('/twilio/fetch_ice_servers/',config)
	);
};


export const getRoomToken = async (params) => {
	return authenticatedRequest(config => 
		axiosInstance.get('/twilio/candidate_room_token/',config),
	params
	);
};