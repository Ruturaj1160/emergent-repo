import React, { useEffect, useRef } from 'react';
import {
  Box,
  Container,
  Typography,
  CircularProgress,
  alpha,
  Fade,
} from '@mui/material';
import { SmartToy } from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { conversationsApi } from '../../api/conversations';
import { chatApi } from '../../api/chat';
import { useUIStore } from '../../stores/uiStore';
import Message from './Message';
import ChatInput from './ChatInput';
import Sidebar from './Sidebar';
import { Message as MessageType } from '../../types';

const DRAWER_WIDTH = 280;

const ChatInterface: React.FC = () => {
  const queryClient = useQueryClient();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const currentConversationId = useUIStore((state) => state.currentConversationId);
  const setCurrentConversationId = useUIStore((state) => state.setCurrentConversationId);
  const isStreaming = useUIStore((state) => state.isStreaming);
  const streamingContent = useUIStore((state) => state.streamingContent);
  const setIsStreaming = useUIStore((state) => state.setIsStreaming);
  const setStreamingContent = useUIStore((state) => state.setStreamingContent);
  const appendStreamingContent = useUIStore((state) => state.appendStreamingContent);
  const resetStreamingContent = useUIStore((state) => state.resetStreamingContent);

  const { data: messages, isLoading: messagesLoading } = useQuery({
    queryKey: ['messages', currentConversationId],
    queryFn: () => conversationsApi.getMessages(currentConversationId!),
    enabled: !!currentConversationId,
  });

  const createConversationMutation = useMutation({
    mutationFn: conversationsApi.create,
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      setCurrentConversationId(data.id);
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent]);

  const handleNewChat = () => {
    createConversationMutation.mutate({ title: 'New Chat' });
  };

  const handleSendMessage = async (content: string) => {
    if (!currentConversationId) {
      return;
    }

    try {
      setIsStreaming(true);
      resetStreamingContent();
      
      // Optimistically add user message
      const userMessage: MessageType = {
        id: `temp-${Date.now()}`,
        role: 'user',
        content,
        created_at: new Date().toISOString(),
      };
      
      queryClient.setQueryData(
        ['messages', currentConversationId],
        (old: MessageType[] = []) => [...old, userMessage]
      );

      await chatApi.streamMessage(
        currentConversationId,
        content,
        (chunk) => {
          appendStreamingContent(chunk);
        },
        (messageId) => {
          setIsStreaming(false);
          queryClient.invalidateQueries({ queryKey: ['messages', currentConversationId] });
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          resetStreamingContent();
        },
        (error) => {
          console.error('Streaming error:', error);
          setIsStreaming(false);
          resetStreamingContent();
        }
      );
    } catch (error) {
      console.error('Error sending message:', error);
      setIsStreaming(false);
      resetStreamingContent();
    }
  };

  return (
    <Box sx={{ display: 'flex', height: '100vh' }} data-testid="chat-interface">
      <Sidebar onNewChat={handleNewChat} />
      
      <Box
        sx={{
          flexGrow: 1,
          ml: sidebarOpen ? `${DRAWER_WIDTH}px` : 0,
          transition: 'margin-left 0.3s',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          bgcolor: 'background.default',
        }}
      >
        {!currentConversationId ? (
          <Box
            sx={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              px: 3,
            }}
            data-testid="welcome-screen"
          >
            <Fade in timeout={800}>
              <Box sx={{ textAlign: 'center' }}>
                <SmartToy
                  sx={{
                    fontSize: 80,
                    color: 'primary.main',
                    mb: 3,
                  }}
                />
                <Typography
                  variant="h3"
                  sx={{
                    fontWeight: 700,
                    mb: 2,
                    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  ChatGPT Clone
                </Typography>
                <Typography
                  variant="h6"
                  color="text.secondary"
                  sx={{ mb: 4, maxWidth: 600 }}
                >
                  Start a conversation by creating a new chat. Ask me anything!
                </Typography>
              </Box>
            </Fade>
          </Box>
        ) : (
          <>
            <Box
              sx={{
                flex: 1,
                overflowY: 'auto',
                pt: 10,
                pb: 3,
              }}
              data-testid="messages-container"
            >
              <Container maxWidth="md">
                {messagesLoading ? (
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                    <CircularProgress />
                  </Box>
                ) : (
                  <>
                    {messages?.map((message) => (
                      <Message key={message.id} message={message} />
                    ))}
                    
                    {isStreaming && streamingContent && (
                      <Message
                        message={{
                          id: 'streaming',
                          role: 'assistant',
                          content: streamingContent,
                          created_at: new Date().toISOString(),
                        }}
                        isStreaming
                      />
                    )}
                    
                    <div ref={messagesEndRef} />
                  </>
                )}
              </Container>
            </Box>

            <Container maxWidth="md" sx={{ pb: 2 }}>
              <ChatInput
                onSendMessage={handleSendMessage}
                disabled={!currentConversationId}
              />
            </Container>
          </>
        )}
      </Box>
    </Box>
  );
};

export default ChatInterface;