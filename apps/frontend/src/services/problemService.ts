import api from '@/lib/api';

export interface Problem {
  id: string;
  slug: string;
  title: string;
  description: string;
  difficulty: string;
  category: string[];
  tags: string[];
  examples: any;
  constraints?: string;
  hints?: string[];
  starterCode: any;
  testCases?: any[];
  userProgress?: any;
}

export const problemService = {
  getAll: async (params?: any) => {
    const response = await api.get('/problems', { params });
    return response.data;
  },

  getBySlug: async (slug: string) => {
    const response = await api.get(`/problems/${slug}`);
    return response.data;
  },

  getCategories: async () => {
    const response = await api.get('/problems/categories');
    return response.data;
  },

  getTags: async () => {
    const response = await api.get('/problems/tags');
    return response.data;
  },

  create: async (data: any) => {
    const response = await api.post('/problems', data);
    return response.data;
  },

  update: async (id: string, data: any) => {
    const response = await api.patch(`/problems/${id}`, data);
    return response.data;
  },

  delete: async (id: string) => {
    const response = await api.delete(`/problems/${id}`);
    return response.data;
  },
};