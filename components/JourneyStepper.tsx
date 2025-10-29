import { useJourneyStore } from "@/store/useJourneyStore";
import { ms, s, vs } from "@/utils/scale";
import Ionicons from "@expo/vector-icons/Ionicons";
import React from "react";
import { StyleSheet, View } from "react-native";
import StepIndicator from "react-native-step-indicator";

const fallbackLabels = ["Step 1", "Step 2", "Step 3"];

const JourneyStepper: React.FC = () => {
  const { steps, currentStep } = useJourneyStore();
  const labels = steps.map((s) => s.trackName);
  const customStyles = {
    stepIndicatorSize: s(34),
    currentStepIndicatorSize: s(34),
    separatorStrokeWidth: 6,
    currentStepStrokeWidth: 3,
    stepStrokeWidth: 2,
    stepStrokeCurrentColor: "#FFFFFF",
    stepStrokeFinishedColor: "#FFFFFF",
    stepStrokeUnFinishedColor: "#FFFFFF",
    separatorFinishedColor: "#69417E",
    separatorUnFinishedColor: "#FFFFFF",
    stepIndicatorFinishedColor: "#69417E",
    stepIndicatorUnFinishedColor: "#FFFFFF",
    stepIndicatorCurrentColor: "#FFFFFF",
    // Hide step numbers safely
    stepIndicatorLabelFontSize: 1,
    stepIndicatorLabelCurrentColor: "transparent",
    stepIndicatorLabelFinishedColor: "transparent",
    stepIndicatorLabelUnFinishedColor: "transparent",
    labelFontSize: ms(5),
    labelFontFamily: "InterMedium",
    labelColor: "#000",
    currentStepLabelColor: "#000",
  };

  const renderStepIndicator = ({ stepStatus }: any) => {
    const isCompleted = stepStatus === "finished";

    return (
      <View
        style={{
          width: s(28),
          height: s(28),
          //   borderRadius: isCompleted ? s(14) : s(14),
          //   borderWidth: isCompleted ? s(2) : 0,
          //   borderColor: isCompleted ? "#FFFFFF" : "#FFFFFF",
          backgroundColor: isCompleted ? "#69417E" : "#FFFFFF",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        {isCompleted && <Ionicons name="checkmark" size={16} color="#FFFFFF" />}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StepIndicator
        stepCount={labels.length}
        currentPosition={steps.filter((s) => s.isCompleted).length}
        customStyles={customStyles}
        labels={labels}
        renderStepIndicator={({ position }) => {
          const step = steps[position];
          return (
            <View
              style={{
                width: s(28),
                height: s(28),
                backgroundColor: step?.isCompleted ? "#69417E" : "#FFFFFF",
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {step?.isCompleted && (
                <Ionicons name="checkmark" size={16} color="#FFFFFF" />
              )}
            </View>
          );
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: vs(16),
    paddingHorizontal: s(1),
    backgroundColor: "transparent",
  },
});

export default JourneyStepper;
