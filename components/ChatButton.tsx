import { useChatSocket } from "@/store/ChatSocketContext";
import { ms, s } from "@/utils/scale";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

interface ChatButtonProps {
  style?: any;
  size?: "small" | "medium" | "large";
  showBadge?: boolean;
}

export const ChatButton: React.FC<ChatButtonProps> = ({
  style,
  size = "medium",
  showBadge = true,
}) => {
  const { unreadCount, isConnected } = useChatSocket();

  const handlePress = () => {
    router.push("/rawPages/ConversationsScreen");
  };

  const getSize = () => {
    switch (size) {
      case "small":
        return { width: s(40), height: s(40), iconSize: 20 };
      case "large":
        return { width: s(60), height: s(60), iconSize: 28 };
      default:
        return { width: s(50), height: s(50), iconSize: 24 };
    }
  };

  const { width, height, iconSize } = getSize();

  return (
    <TouchableOpacity
      style={[
        styles.chatButton,
        { width, height, borderRadius: width / 2 },
        !isConnected && styles.disconnected,
        style,
      ]}
      onPress={handlePress}
      activeOpacity={0.8}
    >
      <Ionicons
        name="chatbubbles"
        size={iconSize}
        color={isConnected ? "#fff" : "#ccc"}
      />

      {showBadge && unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  chatButton: {
    backgroundColor: "#69417E",
    justifyContent: "center",
    alignItems: "center",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  disconnected: {
    backgroundColor: "#ccc",
  },
  badge: {
    position: "absolute",
    top: -s(4),
    right: -s(4),
    backgroundColor: "#FF4444",
    borderRadius: s(10),
    minWidth: s(20),
    height: s(20),
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: s(4),
    borderWidth: 2,
    borderColor: "#fff",
  },
  badgeText: {
    color: "#fff",
    fontSize: ms(10),
    fontWeight: "600",
    fontFamily: "InterSemiBold",
  },
});
