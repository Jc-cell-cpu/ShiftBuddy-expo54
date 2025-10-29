/* eslint-disable react-hooks/exhaustive-deps */
import { DefaultEventsMap } from "@socket.io/component-emitter";
import * as SecureStore from "expo-secure-store";
import { jwtDecode } from "jwt-decode";
import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import Toast from "react-native-toast-message";
import { io, Socket } from "socket.io-client";

export interface Message {
  senderId: string;
  senderType: string;
  receiverId: string;
  receiverType: string;
  message: string;
  createdAt?: string;
  isRead?: boolean;
}

export interface Conversation {
  userId: string;
  userType: string;
  isUnread: boolean;
  isOnline: boolean;
  name: string;
  profileImage: string;
  latestMessage: string;
  latestMessageTime: string;
}

interface ConversationListPayload {
  unreadCount: number;
  data: Conversation[];
}

interface ChatSocketContextType {
  socket: Socket<DefaultEventsMap, DefaultEventsMap> | null;
  userId: string;
  senderType: string;
  conversations: Conversation[];
  unreadCount: number;
  messages: Message[];
  currentPage: number;
  totalPages: number;
  isConnected: boolean;
  // Active chat being viewed, used to auto-refresh on conversationList
  activeChat: { otherUserId: string; otherUserType: string } | null;
  setActiveChat: (
    chat: { otherUserId: string; otherUserType: string } | null
  ) => void;
  fetchConversations: () => void;
  fetchChatHistory: (
    receiverId: string,
    receiverType: string,
    page?: number
  ) => void;
  sendMessage: (messageData: Omit<Message, "createdAt" | "isRead">) => void;
  markAsRead: (receiverId: string, receiverType: string) => void;
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
}

const ChatSocketContext = createContext<ChatSocketContextType | undefined>(
  undefined
);

// Replace with your actual socket URL
// const SOCKET_URL = "https://18.61.61.223";
const SOCKET_URL = "https://carer.sambhavnaclinic.com";

export const ChatSocketProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [messages, setMessages] = useState<Message[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [activeChat, setActiveChat] = useState<{
    otherUserId: string;
    otherUserType: string;
  } | null>(null);
  const socketRef = useRef<Socket<DefaultEventsMap, DefaultEventsMap> | null>(
    null
  );
  const [accessToken, setAccessToken] = useState<string | undefined>(undefined);
  const [userId, setUserId] = useState<string>("");
  const [senderType, setSenderType] = useState<string>("");

  // Get token from SecureStore
  const getTokenFromStorage = async () => {
    try {
      const token = await SecureStore.getItemAsync("accessToken");
      return token;
    } catch (error) {
      console.error("Error getting token from SecureStore:", error);
      return null;
    }
  };

  // Initialize token and user info
  useEffect(() => {
    const initializeAuth = async () => {
      const token = await getTokenFromStorage();
      if (token) {
        setAccessToken(token);
        try {
          const decoded: any = jwtDecode(token);
          setUserId(decoded?.id || "");
          setSenderType(decoded?.role_code === "A" ? "User" : "Carrier");
        } catch (error) {
          console.error("Error decoding token:", error);
        }
      }
    };

    initializeAuth();
  }, []);

  const connectSocket = (
    token: string,
    userIdParam: string,
    senderTypeParam: string
  ) => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    console.log("🔑 Using token:", token);
    console.log("🔌 Connecting to socket:", SOCKET_URL);
    const socket = io(SOCKET_URL, {
      path: "/socket.io",
      transports: ["polling", "websocket"],
      auth: { token }, // 👈 this is the only place backend checks
      query: { "x-client-type": "app" }, // keep clientType if needed
      timeout: 30000,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      forceNew: true,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("✅ Socket Connected:", socket.id);
      setIsConnected(true);
      socket.emit("register", {
        userId: userIdParam,
        senderType: senderTypeParam,
      });
      fetchConversations();
    });

    socket.on("disconnect", (reason) => {
      console.log("❌ Socket Disconnected:", reason);
      setIsConnected(false);
    });

    socket.io.on("reconnect_attempt", (attempt) => {
      console.log("↩️ Reconnect attempt:", attempt);
    });

    socket.io.on("reconnect_error", (err) => {
      console.log("⚠️ Reconnect error:", err?.message || err);
    });

    socket.io.on("reconnect_failed", () => {
      console.log("⛔ Reconnect failed");
    });

    // Debug: log all inbound socket events (helps identify actual event names)
    socket.onAny((event, ...args) => {
      try {
        console.log("🛰️ socket event:", event);
      } catch {}
    });

    socket.on("connect_error", (err) => {
      console.error("❌ Connection failed:", err?.message || err);
      setIsConnected(false);
    });

    socket.on("conversationList", (payload: ConversationListPayload) => {
      console.log("📋 Received conversations:", payload);
      setConversations(payload.data);
      setUnreadCount(payload.unreadCount);

      // Show a compact toast if there are new unread messages and user isn't on the active chat
      const hasUnread = payload.unreadCount > 0;
      if (hasUnread && !activeChat) {
        Toast.show({
          type: "info",
          text1: "New messages",
          text2: `You have ${payload.unreadCount} unread message(s)`,
          position: "top",
          visibilityTime: 2000,
        });
      }

      // If user is viewing a chat, refresh its history to display new inbound immediately
      if (activeChat) {
        socket.emit("loadChat", {
          userId: userIdParam,
          senderType: senderTypeParam,
          otherUserId: activeChat.otherUserId,
          otherUserType: activeChat.otherUserType,
          page: 1,
          limit: 50,
        });
      }
    });

    socket.on("receiveMessage", (message: Message) => {
      console.log("📨 Received message:", message);
      // Avoid duplicate render if server also emits messageSent to sender
      if (message.senderId === userIdParam) return;
      setMessages((prev) => {
        const exists = prev.some((m: any) =>
          m?._id && message && (message as any)?._id
            ? m._id === (message as any)._id
            : m.senderId === message.senderId &&
              m.receiverId === message.receiverId &&
              m.message === message.message &&
              m.createdAt === message.createdAt
        );
        return exists ? prev : [...prev, message];
      });

      // Show an in-app notification if user isn't on this chat
      const isViewingThisChat =
        !!activeChat &&
        ((activeChat.otherUserId === message.senderId &&
          activeChat.otherUserType === message.senderType) ||
          (activeChat.otherUserId === message.receiverId &&
            activeChat.otherUserType === message.receiverType));
      if (!isViewingThisChat) {
        Toast.show({
          type: "info",
          text1: "New message",
          text2: message.message?.slice(0, 80) || "",
          position: "top",
          visibilityTime: 2500,
        });
      }

      fetchConversations();
    });

    socket.on("messageSent", (message: Message) => {
      console.log("✅ Message sent:", message);
      setMessages((prev) => [...prev, message]);
    });

    socket.on("messagesRead", ({ byUserId, byUserType }) => {
      console.log("👁️ Messages read by:", byUserId, byUserType);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.receiverId === byUserId && msg.receiverType === byUserType
            ? { ...msg, isRead: true }
            : msg
        )
      );
    });

    socket.on("chatHistory", ({ currentPage, totalPages, messages }) => {
      console.log("📚 Chat history received:", {
        currentPage,
        totalPages,
        messagesCount: messages.length,
      });
      setCurrentPage(currentPage);
      setTotalPages(totalPages);
      // Merge history with existing messages without duplicating
      setMessages((prev) => {
        const map = new Map<string, any>();
        const keyOf = (m: any) =>
          m?._id ?? `${m.senderId}-${m.receiverId}-${m.createdAt}-${m.message}`;
        [...prev, ...messages].forEach((m: any) => map.set(keyOf(m), m));
        // Sort chronologically by createdAt or timestamp
        const merged = Array.from(map.values()).sort((a: any, b: any) => {
          const ta = new Date(a.createdAt || a.timestamp || 0).getTime();
          const tb = new Date(b.createdAt || b.timestamp || 0).getTime();
          return ta - tb;
        });
        return merged;
      });
    });
  };

  const disconnectSocket = () => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      setIsConnected(false);
      console.log("🔌 Socket disconnected");
    }
  };

  // Connect when token and user info are available
  useEffect(() => {
    if (accessToken && userId && senderType) {
      connectSocket(accessToken, userId, senderType);
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [accessToken, userId, senderType]);

  // Listen for token changes (for logout/login scenarios)
  useEffect(() => {
    const checkTokenChanges = async () => {
      const currentToken = await getTokenFromStorage();
      if (currentToken !== accessToken) {
        if (currentToken) {
          setAccessToken(currentToken);
          try {
            const decoded: any = jwtDecode(currentToken);
            setUserId(decoded?.id || "");
            setSenderType(decoded?.role_code === "A" ? "User" : "Carrier");
          } catch (error) {
            console.error("Error decoding token:", error);
          }
        } else {
          setAccessToken(undefined);
          setUserId("");
          setSenderType("");
        }
      }
    };

    const interval = setInterval(checkTokenChanges, 2000); // Check every 2 seconds
    return () => clearInterval(interval);
  }, [accessToken]);

  const fetchConversations = () => {
    if (socketRef.current && userId && senderType) {
      socketRef.current.emit("init", { userId, senderType });
    }
  };

  const fetchChatHistory = (
    receiverId: string,
    receiverType: string,
    page = 1
  ) => {
    if (!receiverId || !socketRef.current || !userId || !senderType) return;

    // Keep active chat in sync even if caller didn't set it
    setActiveChat?.({ otherUserId: receiverId, otherUserType: receiverType });

    // Do NOT clear messages; it can race with live receiveMessage events
    socketRef.current.emit("loadChat", {
      userId,
      senderType,
      otherUserId: receiverId,
      otherUserType: receiverType,
      page,
      limit: 50,
    });
  };

  const sendMessage = (messageData: Omit<Message, "createdAt" | "isRead">) => {
    if (!socketRef.current) {
      console.log("⚠️ No socket instance when trying to send", messageData);
      return;
    }
    console.log("📤 Emitting sendMessage:", messageData);
    try {
      // Use timeout+ack to detect server handling
      // Emit without expecting an ack; server already emits `messageSent`
      socketRef.current.emit("sendMessage", messageData);
    } catch (e) {
      console.error("❌ sendMessage emit failed:", e);
    }
  };

  const markAsRead = (receiverId: string, receiverType: string) => {
    if (socketRef.current && userId && senderType) {
      socketRef.current.emit("markAsRead", {
        userId,
        senderType,
        otherUserId: receiverId,
        otherUserType: receiverType,
      });
    }
  };

  return (
    <ChatSocketContext.Provider
      value={{
        socket: socketRef.current,
        userId,
        senderType,
        conversations,
        unreadCount,
        messages,
        currentPage,
        totalPages,
        isConnected,
        activeChat,
        setActiveChat,
        fetchConversations,
        fetchChatHistory,
        sendMessage,
        markAsRead,
        setMessages,
      }}
    >
      {children}
    </ChatSocketContext.Provider>
  );
};

export const useChatSocket = () => {
  const context = useContext(ChatSocketContext);
  if (!context) {
    throw new Error("useChatSocket must be used within a ChatSocketProvider");
  }
  return context;
};
