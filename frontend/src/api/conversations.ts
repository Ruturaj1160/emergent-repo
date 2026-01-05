import { apiClient } from './client';
import type { Conversation, ConversationCreate, Message } from '../types';

export const conversationsApi = {
  getAll: async (): Promise<Conversation[]> => {
    const response = await apiClient.get('/conversations');
    return response.data;
  },
  
  getById: async (id: string): Promise<Conversation> => {
    const response = await apiClient.get(`/conversations/${id}`);
    return response.data;
  },
  
  create: async (data: ConversationCreate): Promise<Conversation> => {
    const response = await apiClient.post('/conversations', data);
    return response.data;
  },
  
  update: async (id: string, data: { title: string }): Promise<Conversation> => {
    const response = await apiClient.patch(`/conversations/${id}`, data);
    return response.data;
  },
  
  delete: async (id: string): Promise<void> => {
    await apiClient.delete(`/conversations/${id}`);
  },
  
  getMessages: async (conversationId: string): Promise<Message[]> => {
    const response = await apiClient.get(`/conversations/${conversationId}/messages`);
    return response.data;
  },
};