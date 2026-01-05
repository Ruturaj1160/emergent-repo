import React, { useState, type KeyboardEvent } from 'react';
import { Box, TextField, IconButton, Paper, alpha } from '@mui/material';
import { Send, Stop } from '@mui/icons-material';
import { useUIStore } from '../../stores/uiStore';

interface ChatInputProps {
  onSendMessage: (content: string) => void;
  disabled?: boolean;
}

const ChatInput: React.FC<ChatInputProps> = ({ onSendMessage, disabled }) => {
  const [input, setInput] = useState('');
  const isStreaming = useUIStore((state) => state.isStreaming);

  const handleSend = () => {
    if (input.trim() && !isStreaming) {
      onSendMessage(input.trim());
      setInput('');
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderTop: (theme) => `1px solid ${alpha(theme.palette.divider, 0.1)}`,
        bgcolor: 'background.default',
      }}
      data-testid="chat-input-container"
    >
      <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
        <TextField
          fullWidth
          multiline
          maxRows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Send a message..."
          disabled={disabled || isStreaming}
          variant="outlined"
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: 'background.paper',
              borderRadius: 3,
            },
          }}
          data-testid="chat-input-field"
        />
        
        <IconButton
          color="primary"
          onClick={handleSend}
          disabled={!input.trim() || disabled || isStreaming}
          sx={{
            bgcolor: 'primary.main',
            color: 'white',
            width: 48,
            height: 48,
            '&:hover': {
              bgcolor: 'primary.dark',
            },
            '&.Mui-disabled': {
              bgcolor: (theme) => alpha(theme.palette.primary.main, 0.3),
              color: (theme) => alpha(theme.palette.common.white, 0.5),
            },
          }}
          data-testid="chat-send-button"
        >
          {isStreaming ? <Stop /> : <Send />}
        </IconButton>
      </Box>
    </Paper>
  );
};

export default ChatInput;