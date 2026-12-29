import axiosInstance from '../utils/axios';
import { authenticatedRequest } from '../utils/functions';

export const uploadFileInS3Folder = async (data) => {
	const formData = new FormData();
	formData.append('files', data.file, `${Date.now()}`);
	formData.append('folder_name',data.folderName);

	return authenticatedRequest(config => {
		const uploadConfig = {
			...config,
			headers: {
				...config.headers,
				'Content-Type': 'multipart/form-data',
			}
		};
    
		return axiosInstance.post(`/general/candidate_upload_file/`, formData, uploadConfig);
	});
};

export const getCandidateUploadIntent = async (data) => {
	return authenticatedRequest(config =>
		axiosInstance.post('/general/candidate_upload_intent/', {
			folder_name: data.folderName,
			filename: data.fileName,
			content_type: data.contentType,
			file_type: data.fileType
		}, config)
	);
};

export const confirmCandidateUploadComplete = async (data) => {
	return authenticatedRequest(config =>
		axiosInstance.post('/general/candidate_upload_complete/', {
			file_key: data.fileKey,
			folder_name: data.folderName,
			file_type: data.fileType
		}, config)
	);
};

export const userRekognitionInfo = async (data) => {
	return authenticatedRequest(config => 
		axiosInstance.post('/general/candidate_rekognition/',data,config)
	);
};
