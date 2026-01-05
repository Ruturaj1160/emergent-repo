import React from 'react';
import { Box, Paper, Typography, Avatar, alpha } from '@mui/material';
import { Person, SmartToy } from '@mui/icons-material';
import ReactMarkdown from 'react-markdown';
import type { Message as MessageType } from '../../types';

interface MessageProps {
  message: MessageType;
  isStreaming?: boolean;
}

const Message: React.FC<MessageProps> = ({ message, isStreaming }) => {
  const isUser = message.role === 'user';

  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: isUser ? 'flex-end' : 'flex-start',
        mb: 3,
        animation: isStreaming ? 'fadeIn 0.3s ease-in' : 'none',
        '@keyframes fadeIn': {
          from: { opacity: 0, transform: 'translateY(10px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
      }}
      data-testid={`message-${message.id}`}
    >
      <Box
        sx={{
          display: 'flex',
          flexDirection: isUser ? 'row-reverse' : 'row',
          maxWidth: '85%',
          gap: 2,
        }}
      >
        <Avatar
          sx={{
            bgcolor: isUser ? 'primary.main' : 'secondary.main',
            width: 40,
            height: 40,
          }}
          data-testid={`message-avatar-${message.role}`}
        >
          {isUser ? <Person /> : <SmartToy />}
        </Avatar>

        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            bgcolor: isUser
              ? (theme) => alpha(theme.palette.primary.main, 0.1)
              : 'background.paper',
            border: (theme) => `1px solid ${alpha(theme.palette.divider, 0.1)}`,
            borderRadius: 3,
            position: 'relative',
          }}
          data-testid={`message-content-${message.role}`}
        >
          {isUser ? (
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
              {message.content}
            </Typography>
          ) : (
            <Box
              sx={{
                '& p': { margin: 0, marginBottom: 1 },
                '& p:last-child': { marginBottom: 0 },
                '& code': {
                  bgcolor: (theme) => alpha(theme.palette.text.primary, 0.1),
                  px: 0.5,
                  py: 0.25,
                  borderRadius: 0.5,
                  fontSize: '0.9em',
                  fontFamily: 'monospace',
                },
                '& pre': {
                  bgcolor: (theme) => alpha(theme.palette.text.primary, 0.05),
                  p: 2,
                  borderRadius: 2,
                  overflow: 'auto',
                  '& code': {
                    bgcolor: 'transparent',
                    p: 0,
                  },
                },
                '& ul, & ol': {
                  pl: 3,
                  my: 1,
                },
                '& blockquote': {
                  borderLeft: (theme) => `4px solid ${theme.palette.primary.main}`,
                  pl: 2,
                  my: 1,
                  fontStyle: 'italic',
                },
              }}
            >
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </Box>
          )}
          
          {isStreaming && (
            <Box
              sx={{
                display: 'inline-block',
                width: 8,
                height: 16,
                bgcolor: 'primary.main',
                animation: 'blink 1s infinite',
                ml: 0.5,
                '@keyframes blink': {
                  '0%, 100%': { opacity: 1 },
                  '50%': { opacity: 0 },
                },
              }}
              data-testid="streaming-cursor"
            />
          )}
        </Paper>
      </Box>
    </Box>
  );
};

export default Message;