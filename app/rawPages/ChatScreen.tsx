import { useChatSocket } from "@/store/ChatSocketContext";
import { ms, s, vs } from "@/utils/scale";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useRef, useState } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";

interface ChatMessage {
  senderId: string;
  senderType: string;
  receiverId: string;
  receiverType: string;
  message: string;
  createdAt?: string;
  isRead?: boolean;
}

export default function ChatScreen() {
  // const params = useLocalSearchParams();
  const {
    messages,
    sendMessage,
    fetchChatHistory,
    markAsRead,
    userId,
    senderType,
    isConnected,
    setActiveChat,
  } = useChatSocket();

  const [inputText, setInputText] = useState("");
  const [receiverId, setReceiverId] = useState<string | null>(null);
  const flatListRef = useRef<FlatList>(null);

  const receiverType = "User" as const;
  const receiverName = "Admin";
  const receiverImage = "";

  // Get createdBy from SecureStore
  useEffect(() => {
    const getCreatedBy = async () => {
      try {
        const createdBy = await SecureStore.getItemAsync("createdBy");
        if (createdBy) {
          setReceiverId(createdBy);
        }
      } catch (error) {
        console.error("Error getting createdBy from SecureStore:", error);
      }
    };
    getCreatedBy();
  }, []);

  // Load chat history when component mounts and set active chat
  useEffect(() => {
    if (receiverId && receiverType && isConnected) {
      // Guard in case context is stale during hot reload
      if (typeof setActiveChat === "function") {
        setActiveChat({ otherUserId: receiverId, otherUserType: receiverType });
      }
      fetchChatHistory(receiverId, receiverType);
      markAsRead(receiverId, receiverType);
    }
    return () => {
      if (typeof setActiveChat === "function") setActiveChat(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [receiverId, receiverType, isConnected]);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const formatTime = (dateString?: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isSelf = item.senderId === userId;
    return (
      <View style={styles.messageWrapper}>
        <View
          style={[
            styles.messageContainer,
            isSelf ? styles.selfMessage : styles.otherMessage,
          ]}
        >
          <Text style={styles.messageText}>{item.message}</Text>
          <View style={styles.messageFooter}>
            {isSelf && item.isRead && (
              <Ionicons name="checkmark-done" size={ms(12)} color="#69417E" />
            )}
            <Text style={styles.messageTime}>{formatTime(item.createdAt)}</Text>
          </View>
        </View>
      </View>
    );
  };

  const handleSendMessage = () => {
    if (inputText.trim() && receiverId && receiverType) {
      const messageData = {
        senderId: userId,
        senderType: senderType,
        receiverId: receiverId,
        receiverType: receiverType,
        message: inputText.trim(),
      } as const;

      sendMessage(messageData);
      setInputText("");
      flatListRef.current?.scrollToEnd({ animated: true });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>

          {receiverImage && (
            <Image
              source={{ uri: receiverImage }}
              style={styles.headerAvatar}
            />
          )}

          <View style={styles.headerContent}>
            <Text style={styles.headerTitle}>{receiverName}</Text>
            <View style={styles.headerSubtitleContainer}>
              <View
                style={[
                  styles.connectionDot,
                  { backgroundColor: isConnected ? "#4CAF50" : "#F44336" },
                ]}
              />
              <Text style={styles.headerSubtitle}>
                {isConnected ? "Online" : "Connecting..."}
              </Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item, index) =>
            `${item.senderId}-${item.receiverId}-${item.createdAt ?? index}`
          }
          contentContainerStyle={styles.messageList}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />

        {/* Input Container */}
        <View style={styles.inputContainer}>
          <TouchableOpacity style={styles.attachButton}>
            <Ionicons name="attach" size={ms(20)} color="#69417E" />
          </TouchableOpacity>
          <TextInput
            style={styles.input}
            placeholder="Start typing..."
            placeholderTextColor="#999"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              inputText.trim() ? styles.sendButtonActive : {},
            ]}
            onPress={handleSendMessage}
            disabled={!inputText.trim()}
          >
            <Ionicons
              name="send"
              size={ms(23)}
              color={inputText.trim() ? "#69417E" : "#ccc"}
            />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  keyboardContainer: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: s(16),
    paddingVertical: vs(12),
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E5E5",
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  backButton: {
    width: s(34),
    height: s(34),
    borderRadius: s(22),
    backgroundColor: "rgba(243, 243, 243, 1)",
    borderColor: "rgba(243, 243, 243, 1)",
    borderWidth: 0.3,
    justifyContent: "center",
    alignItems: "center",
    marginRight: s(20),
  },
  headerAvatar: {
    width: s(36),
    height: s(36),
    borderRadius: s(18),
    marginRight: s(12),
  },
  headerContent: { flex: 1, alignItems: "center" },
  headerTitle: {
    marginRight: s(40),
    fontSize: ms(18),
    fontWeight: "600",
    color: "#1A1A1A",
    fontFamily: "InterSemiBold",
  },
  headerSubtitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: s(40),
    marginTop: vs(2),
  },
  connectionDot: {
    width: s(6),
    height: s(6),
    borderRadius: s(3),
    marginRight: s(4),
  },
  headerSubtitle: {
    fontSize: ms(12),
    color: "#666",
    fontFamily: "InterMedium",
  },
  messageList: {
    flexGrow: 1,
    paddingHorizontal: s(16),
    paddingVertical: vs(8),
  },
  messageWrapper: { marginVertical: vs(4) },
  messageContainer: {
    maxWidth: "75%",
    borderRadius: ms(16),
    paddingHorizontal: s(12),
    paddingVertical: vs(8),
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  selfMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#F0E6D6",
    borderBottomRightRadius: ms(4),
  },
  otherMessage: {
    alignSelf: "flex-start",
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: ms(4),
    borderWidth: 1,
    borderColor: "#E5E5E5",
  },
  messageText: {
    fontSize: ms(14),
    color: "#1A1A1A",
    lineHeight: ms(20),
    fontFamily: "Inter18Regular",
    marginBottom: vs(4),
  },
  messageFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    marginTop: vs(2),
  },
  messageTime: {
    fontSize: ms(10),
    color: "#999",
    marginLeft: s(4),
    fontFamily: "InterMedium",
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: s(16),
    paddingVertical: vs(12),
    backgroundColor: "#fff",
    borderTopWidth: 1,
    borderTopColor: "#E5E5E5",
  },
  attachButton: { padding: s(8), marginRight: s(8) },
  input: {
    flex: 1,
    minHeight: vs(40),
    maxHeight: vs(100),
    paddingHorizontal: s(16),
    paddingVertical: vs(10),
    backgroundColor: "rgba(236, 240, 240, 1)",
    borderRadius: ms(20),
    fontSize: ms(14),
    color: "#1A1A1A",
    fontFamily: "Inter18Regular",
    textAlignVertical: "center",
  },
  sendButton: { padding: s(10), marginLeft: s(10) },
  sendButtonActive: { borderRadius: ms(20) },
});
