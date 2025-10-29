import { useChatSocket } from "@/store/ChatSocketContext";
import { ms, s, vs } from "@/utils/scale";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  FlatList,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";

export default function ConversationsScreen() {
  const { conversations, unreadCount, fetchConversations, isConnected } =
    useChatSocket();

  useEffect(() => {
    if (isConnected) {
      fetchConversations();
    }
  }, [isConnected]);

  const renderConversation = ({ item }: { item: any }) => {
    const handlePress = () => {
      router.push({
        pathname: "/rawPages/ChatScreen",
        params: {
          receiverId: item.userId,
          receiverType: item.userType,
          receiverName: item.name,
          receiverImage: item.profileImage,
        },
      });
    };

    return (
      <TouchableOpacity style={styles.conversationItem} onPress={handlePress}>
        <View style={styles.avatarContainer}>
          {item.profileImage ? (
            <Image source={{ uri: item.profileImage }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {item.name.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          {item.isOnline && <View style={styles.onlineIndicator} />}
        </View>

        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={styles.conversationName} numberOfLines={1}>
              {item.name}
            </Text>
            <Text style={styles.conversationTime}>
              {item.latestMessageTime}
            </Text>
          </View>

          <View style={styles.conversationFooter}>
            <Text
              style={[
                styles.latestMessage,
                item.isUnread && styles.unreadMessage,
              ]}
              numberOfLines={1}
            >
              {item.latestMessage || "No messages yet"}
            </Text>
            {item.isUnread && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>•</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="chatbubbles-outline" size={64} color="#ccc" />
      <Text style={styles.emptyStateTitle}>No conversations yet</Text>
      <Text style={styles.emptyStateSubtitle}>
        Your conversations with admin will appear here
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="transparent"
        translucent
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#000" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Messages</Text>
          <View style={styles.connectionStatus}>
            <View
              style={[
                styles.connectionDot,
                { backgroundColor: isConnected ? "#4CAF50" : "#F44336" },
              ]}
            />
            <Text style={styles.connectionText}>
              {isConnected ? "Connected" : "Connecting..."}
            </Text>
          </View>
        </View>
        {unreadCount > 0 && (
          <View style={styles.unreadCountBadge}>
            <Text style={styles.unreadCountText}>{unreadCount}</Text>
          </View>
        )}
      </View>

      {/* Conversations List */}
      <FlatList
        data={conversations}
        renderItem={renderConversation}
        keyExtractor={(item) => `${item.userId}-${item.userType}`}
        contentContainerStyle={styles.conversationsList}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmptyState}
        refreshing={false}
        onRefresh={fetchConversations}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8F9FA",
  },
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
  headerContent: {
    flex: 1,
    alignItems: "center",
  },
  headerTitle: {
    fontSize: ms(18),
    fontWeight: "600",
    color: "#1A1A1A",
    fontFamily: "InterSemiBold",
  },
  connectionStatus: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: vs(2),
  },
  connectionDot: {
    width: s(6),
    height: s(6),
    borderRadius: s(3),
    marginRight: s(4),
  },
  connectionText: {
    fontSize: ms(10),
    color: "#666",
    fontFamily: "InterMedium",
  },
  unreadCountBadge: {
    backgroundColor: "#FF4444",
    borderRadius: s(12),
    minWidth: s(24),
    height: s(24),
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: s(6),
  },
  unreadCountText: {
    color: "#fff",
    fontSize: ms(12),
    fontWeight: "600",
    fontFamily: "InterSemiBold",
  },
  conversationsList: {
    flexGrow: 1,
    paddingVertical: vs(8),
  },
  conversationItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: s(16),
    paddingVertical: vs(12),
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  avatarContainer: {
    position: "relative",
    marginRight: s(12),
  },
  avatar: {
    width: s(48),
    height: s(48),
    borderRadius: s(24),
  },
  avatarPlaceholder: {
    width: s(48),
    height: s(48),
    borderRadius: s(24),
    backgroundColor: "#69417E",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: ms(18),
    fontWeight: "600",
    fontFamily: "InterSemiBold",
  },
  onlineIndicator: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: s(12),
    height: s(12),
    borderRadius: s(6),
    backgroundColor: "#4CAF50",
    borderWidth: 2,
    borderColor: "#fff",
  },
  conversationContent: {
    flex: 1,
  },
  conversationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: vs(4),
  },
  conversationName: {
    fontSize: ms(16),
    fontWeight: "600",
    color: "#1A1A1A",
    fontFamily: "InterSemiBold",
    flex: 1,
    marginRight: s(8),
  },
  conversationTime: {
    fontSize: ms(12),
    color: "#666",
    fontFamily: "InterMedium",
  },
  conversationFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  latestMessage: {
    fontSize: ms(14),
    color: "#666",
    fontFamily: "Inter18Regular",
    flex: 1,
    marginRight: s(8),
  },
  unreadMessage: {
    fontWeight: "600",
    color: "#1A1A1A",
  },
  unreadBadge: {
    width: s(8),
    height: s(8),
    borderRadius: s(4),
    backgroundColor: "#69417E",
  },
  unreadBadgeText: {
    fontSize: ms(8),
    color: "#69417E",
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: s(32),
    paddingTop: vs(100),
  },
  emptyStateTitle: {
    fontSize: ms(18),
    fontWeight: "600",
    color: "#1A1A1A",
    fontFamily: "InterSemiBold",
    marginTop: vs(16),
    marginBottom: vs(8),
  },
  emptyStateSubtitle: {
    fontSize: ms(14),
    color: "#666",
    fontFamily: "Inter18Regular",
    textAlign: "center",
    lineHeight: ms(20),
  },
});
