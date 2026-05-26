import api from '@/lib/api';

export interface Submission {
  id: string;
  problemId: string;
  code: string;
  language: string;
  status: string;
  runtime?: number;
  memory?: number;
  testsPassed: number;
  testsTotal: number;
  errorMsg?: string;
  submittedAt: string;
}

export const submissionService = {
  submit: async (data: { problemId: string; code: string; language: string }) => {
    const response = await api.post('/submissions', data);
    return response.data;
  },

  getAll: async (problemId?: string) => {
    const response = await api.get('/submissions', {
      params: problemId ? { problemId } : {},
    });
    return response.data;
  },

  getOne: async (id: string) => {
    const response = await api.get(`/submissions/${id}`);
    return response.data;
  },

  getStats: async () => {
    const response = await api.get('/submissions/stats');
    return response.data;
  },
};