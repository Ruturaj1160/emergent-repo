import { useAuthStore } from '../stores/authStore';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001/api';

export const chatApi = {
  streamMessage: async (
    conversationId: string,
    content: string,
    onChunk: (chunk: string) => void,
    onDone: (messageId: string) => void,
    onError: (error: string) => void
  ) => {
    const token = useAuthStore.getState().token;
    
    const response = await fetch(`${API_URL}/chat/${conversationId}/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({ content }),
    });
    
    if (!response.ok) {
      throw new Error('Failed to start streaming');
    }
    
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    
    if (!reader) {
      throw new Error('No reader available');
    }
    
    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;
        
        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              
              if (data.content && !data.done) {
                onChunk(data.content);
              } else if (data.done) {
                onDone(data.id);
              } else if (data.error) {
                onError(data.error);
              }
            } catch (e) {
              console.error('Failed to parse SSE data:', e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  },
};