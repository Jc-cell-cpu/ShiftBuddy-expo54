# Chat System Setup Guide

## Overview

This chat system allows real-time communication between your mobile app users and admin users through Socket.IO. It's designed to work seamlessly with your existing JWT authentication system.

## Features

- Real-time messaging with Socket.IO
- JWT-based authentication
- Message read receipts
- Online/offline status
- Unread message counts
- Conversation list
- Auto-reconnection
- Secure token storage with Expo SecureStore

## Setup Instructions

### 1. Environment Configuration

Update your `.env` file with your socket server URL:

```env
EXPO_PUBLIC_SOCKET_URL=http://13.62.45.50:4001
```

### 2. Socket Server Requirements

Your socket server should handle these events:

**Client Events (sent from app):**

- `register` - Register user with userId and senderType
- `init` - Initialize and fetch conversations
- `loadChat` - Load chat history for specific conversation
- `sendMessage` - Send a new message
- `markAsRead` - Mark messages as read

**Server Events (received by app):**

- `connect` - Connection established
- `disconnect` - Connection lost
- `conversationList` - List of conversations with unread counts
- `receiveMessage` - New message received
- `messageSent` - Confirmation of sent message
- `messagesRead` - Messages marked as read
- `chatHistory` - Chat history with pagination

### 3. Usage Examples

#### Basic Chat Button

```tsx
import { ChatButton } from "@/components/ChatButton";

// In your component
<ChatButton size="medium" showBadge={true} />;
```

#### Floating Chat Button

```tsx
import { FloatingChatButton } from "@/components/FloatingChatButton";

// In your screen
<View style={{ flex: 1 }}>
  {/* Your screen content */}
  <FloatingChatButton bottom={20} right={20} />
</View>;
```

#### Direct Navigation to Chat

```tsx
import { router } from "expo-router";

// Navigate to conversations list
router.push("/rawPages/ConversationsScreen");

// Navigate directly to specific chat
router.push({
  pathname: "/rawPages/ChatScreen",
  params: {
    receiverId: "admin-user-id",
    receiverType: "User",
    receiverName: "Admin Support",
    receiverImage: "https://example.com/avatar.jpg",
  },
});
```

#### Using Chat Context

```tsx
import { useChatSocket } from "@/store/ChatSocketContext";

function MyComponent() {
  const {
    conversations,
    unreadCount,
    messages,
    isConnected,
    sendMessage,
    fetchConversations,
  } = useChatSocket();

  // Your component logic
}
```

### 4. Authentication Integration

The chat system automatically:

- Retrieves JWT tokens from Expo SecureStore
- Decodes user information (userId, role)
- Handles token refresh/logout scenarios
- Reconnects when authentication changes

### 5. Message Format

```typescript
interface Message {
  senderId: string;
  senderType: string;
  receiverId: string;
  receiverType: string;
  message: string;
  createdAt?: string;
  isRead?: boolean;
}
```

### 6. Conversation Format

```typescript
interface Conversation {
  userId: string;
  userType: string;
  isUnread: boolean;
  isOnline: boolean;
  name: string;
  profileImage: string;
  latestMessage: string;
  latestMessageTime: string;
}
```

## Troubleshooting

### Connection Issues

1. Verify `EXPO_PUBLIC_SOCKET_URL` is correct
2. Check if socket server is running
3. Ensure JWT token is valid
4. Check network connectivity

### Messages Not Appearing

1. Verify user is registered with socket
2. Check if receiverId and receiverType are correct
3. Ensure chat history is loaded
4. Check socket connection status

### Authentication Problems

1. Verify JWT token is stored in SecureStore
2. Check token expiration
3. Ensure role_code is correctly set in JWT
4. Verify token format matches expected structure

## File Structure

```
store/
  ChatSocketContext.tsx     # Main chat context and socket management
app/rawPages/
  ConversationsScreen.tsx   # List of conversations
  ChatScreen.tsx           # Individual chat screen
components/
  ChatButton.tsx           # Reusable chat button
  FloatingChatButton.tsx   # Floating action button for chat
```

## Integration with Admin Panel

This mobile chat system is designed to work with your existing admin panel chat system. Ensure both systems:

- Use the same socket server
- Follow the same message/conversation formats
- Handle the same socket events
- Use compatible authentication methods
