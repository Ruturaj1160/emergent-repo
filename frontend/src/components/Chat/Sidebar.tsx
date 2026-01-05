import React from 'react';
import {
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  IconButton,
  Typography,
  Button,
  Tooltip,
  Menu,
  MenuItem,
  Divider,
  CircularProgress,
  alpha,
} from '@mui/material';
import {
  Add,
  Menu as MenuIcon,
  Delete,
  Logout,
  LightMode,
  DarkMode,
  MoreVert,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { conversationsApi } from '../../api/conversations';
import { useUIStore } from '../../stores/uiStore';
import { useAuthStore } from '../../stores/authStore';
import { useNavigate } from 'react-router-dom';
import type { Conversation } from '../../types';

const DRAWER_WIDTH = 280;

interface SidebarProps {
  onNewChat: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ onNewChat }) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const toggleSidebar = useUIStore((state) => state.toggleSidebar);
  const currentConversationId = useUIStore((state) => state.currentConversationId);
  const setCurrentConversationId = useUIStore((state) => state.setCurrentConversationId);
  const darkMode = useUIStore((state) => state.darkMode);
  const toggleDarkMode = useUIStore((state) => state.toggleDarkMode);
  const clearAuth = useAuthStore((state) => state.clearAuth);
  const user = useAuthStore((state) => state.user);
  
  const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
  const [selectedConv, setSelectedConv] = React.useState<string | null>(null);

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: conversationsApi.getAll,
  });

  const deleteMutation = useMutation({
    mutationFn: conversationsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      if (selectedConv === currentConversationId) {
        setCurrentConversationId(null);
      }
      handleMenuClose();
    },
  });

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>, convId: string) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setSelectedConv(convId);
  };

  const handleMenuClose = () => {
    setMenuAnchor(null);
    setSelectedConv(null);
  };

  const handleDelete = () => {
    if (selectedConv) {
      deleteMutation.mutate(selectedConv);
    }
  };

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const drawer = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
      }}
      data-testid="sidebar"
    >
      <Box sx={{ p: 2 }}>
        <Button
          fullWidth
          variant="outlined"
          startIcon={<Add />}
          onClick={onNewChat}
          sx={{
            borderRadius: 2,
            py: 1.5,
            textTransform: 'none',
            fontWeight: 600,
          }}
          data-testid="new-chat-button"
        >
          New Chat
        </Button>
      </Box>

      <Divider />

      <Box sx={{ flex: 1, overflow: 'auto', px: 1 }}>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress size={32} />
          </Box>
        ) : (
          <List data-testid="conversations-list">
            {conversations?.map((conv: Conversation) => (
              <ListItem
                key={conv.id}
                disablePadding
                secondaryAction={
                  <IconButton
                    edge="end"
                    size="small"
                    onClick={(e) => handleMenuOpen(e, conv.id)}
                    data-testid={`conversation-menu-button-${conv.id}`}
                  >
                    <MoreVert fontSize="small" />
                  </IconButton>
                }
                sx={{ mb: 0.5 }}
              >
                <ListItemButton
                  selected={currentConversationId === conv.id}
                  onClick={() => setCurrentConversationId(conv.id)}
                  sx={{
                    borderRadius: 2,
                    '&.Mui-selected': {
                      bgcolor: (theme) => alpha(theme.palette.primary.main, 0.15),
                      '&:hover': {
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.2),
                      },
                    },
                  }}
                  data-testid={`conversation-item-${conv.id}`}
                >
                  <ListItemText
                    primary={conv.title}
                    primaryTypographyProps={{
                      noWrap: true,
                      fontWeight: currentConversationId === conv.id ? 600 : 400,
                      fontSize: '0.95rem',
                    }}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </Box>

      <Divider />

      <Box sx={{ p: 2 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Tooltip title={darkMode ? 'Light Mode' : 'Dark Mode'}>
            <IconButton onClick={toggleDarkMode} data-testid="theme-toggle-button">
              {darkMode ? <LightMode /> : <DarkMode />}
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Logout">
            <IconButton onClick={handleLogout} color="error" data-testid="logout-button">
              <Logout />
            </IconButton>
          </Tooltip>
        </Box>
        
        {user && (
          <Typography variant="body2" color="text.secondary" noWrap data-testid="user-email">
            {user.email}
          </Typography>
        )}
      </Box>
    </Box>
  );

  return (
    <>
      <IconButton
        onClick={toggleSidebar}
        sx={{
          position: 'fixed',
          top: 16,
          left: sidebarOpen ? DRAWER_WIDTH + 16 : 16,
          zIndex: 1300,
          bgcolor: 'background.paper',
          boxShadow: 2,
          '&:hover': {
            bgcolor: 'background.paper',
          },
          transition: 'left 0.3s',
        }}
        data-testid="sidebar-toggle-button"
      >
        <MenuIcon />
      </IconButton>

      {!sidebarOpen && (
        <Box
          sx={{
            position: 'fixed',
            bottom: 16,
            left: 16,
            zIndex: 1300,
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <Tooltip title={darkMode ? 'Light Mode' : 'Dark Mode'} placement="right">
            <IconButton
              onClick={toggleDarkMode}
              sx={{
                bgcolor: 'background.paper',
                boxShadow: 2,
                '&:hover': { bgcolor: 'background.paper' },
              }}
              data-testid="theme-toggle-button-floating"
            >
              {darkMode ? <LightMode /> : <DarkMode />}
            </IconButton>
          </Tooltip>
          
          <Tooltip title="Logout" placement="right">
            <IconButton
              onClick={handleLogout}
              color="error"
              sx={{
                bgcolor: 'background.paper',
                boxShadow: 2,
                '&:hover': { bgcolor: alpha('#f44336', 0.1) },
              }}
              data-testid="logout-button-floating"
            >
              <Logout />
            </IconButton>
          </Tooltip>
        </Box>
      )}

      <Drawer
        variant="persistent"
        open={sidebarOpen}
        sx={{
          width: DRAWER_WIDTH,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: 'none',
          },
        }}
      >
        {drawer}
      </Drawer>

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleMenuClose}
      >
        <MenuItem onClick={handleDelete} data-testid="delete-conversation-button">
          <Delete fontSize="small" sx={{ mr: 1 }} />
          Delete
        </MenuItem>
      </Menu>
    </>
  );
};

export default Sidebar;