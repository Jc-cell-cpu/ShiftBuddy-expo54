import { ms, s, vs } from "@/utils/scale";
import React from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";

interface BeautifulAlertProps {
  visible: boolean;
  title: string;
  message: string;
  type?: "error" | "success" | "warning" | "info";
  onClose: () => void;
  showIcon?: boolean;
}

const BeautifulAlert: React.FC<BeautifulAlertProps> = ({
  visible,
  title,
  message,
  type = "info",
  onClose,
  showIcon = true,
}) => {
  const scaleValue = React.useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    if (visible) {
      Animated.spring(scaleValue, {
        toValue: 1,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    } else {
      Animated.timing(scaleValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, scaleValue]);

  const getIconConfig = () => {
    switch (type) {
      case "error":
        return { name: "close-circle", color: "#EF4444", bgColor: "#FEF2F2" };
      case "success":
        return {
          name: "checkmark-circle",
          color: "#10B981",
          bgColor: "#F0FDF4",
        };
      case "warning":
        return { name: "warning", color: "#F59E0B", bgColor: "#FFFBEB" };
      default:
        return {
          name: "information-circle",
          color: "#3B82F6",
          bgColor: "#EFF6FF",
        };
    }
  };

  const iconConfig = getIconConfig();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.alertContainer,
            { transform: [{ scale: scaleValue }] },
          ]}
        >
          {showIcon && (
            <View
              style={[
                styles.iconContainer,
                { backgroundColor: iconConfig.bgColor },
              ]}
            >
              <Ionicons
                name={iconConfig.name as any}
                size={s(32)}
                color={iconConfig.color}
              />
            </View>
          )}

          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>

          <TouchableOpacity style={styles.button} onPress={onClose}>
            <Text style={styles.buttonText}>OK</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: s(20),
  },
  alertContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: ms(20),
    padding: s(24),
    alignItems: "center",
    maxWidth: s(320),
    width: "100%",
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  iconContainer: {
    width: s(64),
    height: s(64),
    borderRadius: s(32),
    justifyContent: "center",
    alignItems: "center",
    marginBottom: vs(16),
  },
  title: {
    fontSize: ms(18),
    fontFamily: "InterSemiBold",
    color: "#1F2937",
    textAlign: "center",
    marginBottom: vs(8),
  },
  message: {
    fontSize: ms(14),
    fontFamily: "InterRegular",
    color: "#6B7280",
    textAlign: "center",
    lineHeight: ms(20),
    marginBottom: vs(24),
  },
  button: {
    backgroundColor: "#69417E",
    paddingHorizontal: s(32),
    paddingVertical: vs(12),
    borderRadius: ms(25),
    minWidth: s(100),
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: ms(16),
    fontFamily: "InterMedium",
    textAlign: "center",
  },
});

export default BeautifulAlert;
