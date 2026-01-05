import { create } from 'zustand';

interface UIState {
  sidebarOpen: boolean;
  currentConversationId: string | null;
  inputValue: string;
  darkMode: boolean;
  isStreaming: boolean;
  streamingContent: string;
  
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setCurrentConversationId: (id: string | null) => void;
  setInputValue: (value: string) => void;
  toggleDarkMode: () => void;
  setIsStreaming: (streaming: boolean) => void;
  setStreamingContent: (content: string) => void;
  appendStreamingContent: (chunk: string) => void;
  resetStreamingContent: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  currentConversationId: null,
  inputValue: '',
  darkMode: false,
  isStreaming: false,
  streamingContent: '',
  
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setCurrentConversationId: (id) => set({ currentConversationId: id }),
  setInputValue: (value) => set({ inputValue: value }),
  toggleDarkMode: () => set((state) => ({ darkMode: !state.darkMode })),
  setIsStreaming: (streaming) => set({ isStreaming: streaming }),
  setStreamingContent: (content) => set({ streamingContent: content }),
  appendStreamingContent: (chunk) => set((state) => ({ 
    streamingContent: state.streamingContent + chunk 
  })),
  resetStreamingContent: () => set({ streamingContent: '' }),
}));