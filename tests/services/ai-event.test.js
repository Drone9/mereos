import axios from '../../src/utils/axios';
import { createAiEvent } from '../../src/services/ai-event.services'; // Adjust the path as needed

jest.mock('../../src/utils/axios', () => {
  return {
      post: jest.fn(),
      put: jest.fn(),
      get: jest.fn(),
      delete: jest.fn()
  };
});

describe('AI Events API', () => {
    beforeEach(() => {
        localStorage.setItem('token', 'test-token');
    });

    afterEach(() => {
        jest.clearAllMocks();
        localStorage.removeItem('token');
    });

    describe('createAiEvent', () => {
        it('should call axios.post with correct URL, data, and headers', async () => {
            const data = { key: 'value' };
            const response = { data: 'response' };
            axios.post.mockResolvedValue(response);

            const result = await createAiEvent(data);

            expect(axios.post).toHaveBeenCalledWith('/sessions/candidate_ai_event/', data, {
                headers: {
                    token: 'test-token',
                },
            });
            expect(result).toEqual(response);
        });

        it('should handle error correctly', async () => {
            const data = { key: 'value' };
            const errorMessage = 'Network Error';
            axios.post.mockRejectedValue(new Error(errorMessage));

            try {
                await createAiEvent(data);
            } catch (error) {
                expect(error.message).toBe(errorMessage);
            }

            expect(axios.post).toHaveBeenCalledWith('/sessions/candidate_ai_event/', data, {
                headers: {
                    token: 'test-token',
                },
            });
        });
    });
});
