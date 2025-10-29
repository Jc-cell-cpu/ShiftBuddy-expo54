import { s, vs } from "@/utils/scale";
import React from "react";
import { StyleSheet, View } from "react-native";
import { ChatButton } from "./ChatButton";

interface FloatingChatButtonProps {
  bottom?: number;
  right?: number;
}

export const FloatingChatButton: React.FC<FloatingChatButtonProps> = ({
  bottom = vs(20),
  right = s(20),
}) => {
  return (
    <View style={[styles.container, { bottom, right }]}>
      <ChatButton size="large" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    zIndex: 1000,
  },
});
