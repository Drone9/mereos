import axios from '../../src/utils/axios';
import { createEvent } from '../../src/services/event.service';

jest.mock('../../src/utils/axios', () => {
  return {
      post: jest.fn(),
      put: jest.fn(),
      get: jest.fn(),
      delete: jest.fn()
  };
});

describe('Events API', () => {
    beforeEach(() => {
        localStorage.setItem('token', 'test-token');
    });

    afterEach(() => {
        jest.clearAllMocks();
        localStorage.removeItem('token');
    });

    describe('createEvent', () => {
        it('should call axios.post with correct URL, data, and headers', async () => {
            const data = { key: 'value' };
            const response = { data: 'response' };
            axios.post.mockResolvedValue(response);

            const result = await createEvent(data);

            expect(axios.post).toHaveBeenCalledWith('/sessions/candidate_event/', data, {
                headers: {
                    Authorization: 'Basic test-token',
                },
            });
            expect(result).toEqual(response);
        });

        it('should handle error correctly', async () => {
            const data = { key: 'value' };
            const errorMessage = 'Network Error';
            axios.post.mockRejectedValue(new Error(errorMessage));

            try {
                await createEvent(data);
            } catch (error) {
                expect(error.message).toBe(errorMessage);
            }

            expect(axios.post).toHaveBeenCalledWith('/sessions/candidate_event/', data, {
                headers: {
                    Authorization: 'Basic test-token',
                },
            });
        });
    });
});
