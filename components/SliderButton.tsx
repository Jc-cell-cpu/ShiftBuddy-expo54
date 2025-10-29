import Arrowii from "@/assets/arrowii.svg";
import { ms, s, vs } from "@/utils/scale";
import React from "react";
import { Dimensions, StyleSheet } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "react-native-vector-icons/Ionicons";

const { width: SCREEN_WIDTH } = Dimensions.get("window"); // Get the screen width

const SLIDER_SIZE = ms(50); // Size of the slider button
const HORIZONTAL_PADDING = s(20); // Horizontal padding for the button
const BUTTON_WIDTH = SCREEN_WIDTH - HORIZONTAL_PADDING * 2; // Width of the button
// const THRESHOLD = BUTTON_WIDTH - SLIDER_SIZE - s(2); // Threshold for completion
const TRIGGER_PERCENTAGE = 0.88; // 88%
const THRESHOLD = (BUTTON_WIDTH - SLIDER_SIZE) * TRIGGER_PERCENTAGE;

interface Props {
  onComplete: () => void;
  label: string;
  disabled?: boolean;
} // Define the props for the component

export default function SlideToConfirmButton({
  onComplete,
  label,
  disabled = false,
}: Props) {
  const translateX = useSharedValue(0);
  const labelOpacity = useSharedValue(1);
  const labelScale = useSharedValue(1);
  const sliderRotate = useSharedValue(0);
  const backgroundColorValue = useSharedValue(0);

  const hexToRgb = (hex: string) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b };
  };

  const startColor = hexToRgb("#6F3F89");
  const endColor = hexToRgb("#4A2A66");

  const panGesture = Gesture.Pan()
    .onStart(() => {
      if (disabled) return;
    })
    .onUpdate((event) => {
      if (disabled) return;
      const newTranslateX = Math.max(
        0,
        Math.min(event.translationX, BUTTON_WIDTH - SLIDER_SIZE)
      );
      translateX.value = newTranslateX;

      labelOpacity.value = withTiming(1 - newTranslateX / THRESHOLD, {
        duration: 200,
        easing: Easing.linear,
      });
      labelScale.value = withTiming(1 - 0.3 * (newTranslateX / THRESHOLD), {
        duration: 200,
        easing: Easing.linear,
      });

      backgroundColorValue.value = newTranslateX / THRESHOLD;
    })
    .onEnd(() => {
      if (disabled) return;
      if (translateX.value >= THRESHOLD) {
        runOnJS(onComplete)();
      }

      translateX.value = withSpring(0, { stiffness: 100, damping: 10 });
      labelOpacity.value = withTiming(1, { duration: 300 });
      labelScale.value = withTiming(1, { duration: 300 });
      backgroundColorValue.value = withTiming(0, { duration: 300 });
    })
    .enabled(!disabled);

  const animatedSliderStyle = useAnimatedStyle(() => ({
    // transform: [
    //   { translateX: translateX.value },
    //   { rotate: `${sliderRotate.value}deg` },
    // ],
    transform: [{ translateX: translateX.value }],
  }));

  const animatedLabelStyle = useAnimatedStyle(() => ({
    opacity: labelOpacity.value,
    transform: [{ scale: labelScale.value }],
  }));

  const animatedContainerStyle = useAnimatedStyle(() => {
    const fraction = backgroundColorValue.value;
    const r = Math.round(startColor.r + fraction * (endColor.r - startColor.r));
    const g = Math.round(startColor.g + fraction * (endColor.g - startColor.g));
    const b = Math.round(startColor.b + fraction * (endColor.b - startColor.b));
    return {
      backgroundColor: `rgb(${r}, ${g}, ${b})`,
    };
  });

  return (
    <Animated.View
      style={[
        styles.container,
        animatedContainerStyle,
        disabled ? styles.containerDisabled : null,
      ]}
    >
      <Animated.Text style={[styles.label, animatedLabelStyle]}>
        {disabled ? "Unavailable for this date" : label}
      </Animated.Text>
      <GestureDetector gesture={panGesture}>
        <Animated.View
          style={[
            styles.slider,
            animatedSliderStyle,
            disabled ? styles.sliderDisabled : null,
          ]}
        >
          {disabled ? (
            <Ionicons name="lock-closed" size={ms(22)} color="#6F3F89" />
          ) : (
            <Arrowii width={ms(24)} height={ms(24)} />
          )}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: SLIDER_SIZE + vs(12),
    width: BUTTON_WIDTH,
    borderRadius: SLIDER_SIZE,
    justifyContent: "center",
    paddingHorizontal: s(6),
    overflow: "hidden",
    marginTop: vs(20),
  },
  containerDisabled: {
    backgroundColor: "#6F3F89", // light gray
    borderWidth: 1,
    borderColor: "#D1D5DB",
  },
  label: {
    position: "absolute",
    alignSelf: "center",
    color: "#fff",
    fontWeight: "600",
    fontSize: ms(16),
  },
  slider: {
    width: SLIDER_SIZE,
    height: SLIDER_SIZE,
    borderRadius: SLIDER_SIZE / 2,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  sliderDisabled: {
    backgroundColor: "#F3F4F6", // gray-100
    borderWidth: 1,
    borderColor: "#E5E7EB", // gray-200
  },
});
