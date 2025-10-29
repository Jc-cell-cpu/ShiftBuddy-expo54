import { getSlotTrack } from "@/api/client";
import * as SecureStore from "expo-secure-store";
import { create } from "zustand";



const MASTER_STEPS = [
  { _id: "68920544b767a146e3b129c5", trackName: "Started Journey" },
  { _id: "68920680b767a146e3b129c6", trackName: "Reached" },
  { _id: "68920696b767a146e3b129c7", trackName: "Start Treatment" },
  { _id: "689206b1b767a146e3b129c8", trackName: "Progress Report" },
  { _id: "689206c8b767a146e3b129c9", trackName: "Feedback & Completed" },
];
interface JourneyState {
  steps: { _id: string; trackName: string; isCompleted: boolean }[];
  currentStep: number;

  // Flags
  odometerUploaded: boolean;
  destinationReached: boolean;
  imageUploaded: boolean;
  consentFormUploaded: boolean;
  treatmentStarted: boolean;
  progressNoteUploaded: boolean;
  feedbackSubmitted: boolean;

  // Actions
  setCurrentStep: (step: number) => void;
  setOdometerUploaded: (value: boolean) => void;
  setDestinationReached: (value: boolean) => void;
  setImageUploaded: (value: boolean) => void;
  setConsentFormUploaded: (value: boolean) => void;
  setTreatmentStarted: (value: boolean) => void;
  setProgressNoteUploaded: (value: boolean) => void;
  setFeedbackSubmitted: (value: boolean) => void;
  progressToNextStep: () => void;

  resetJourney: () => Promise<void>;
  refreshSlotTrack: (slotId: string) => Promise<void>;
}

export const useJourneyStore = create<JourneyState>((set, get) => ({
   steps: MASTER_STEPS.map(step => ({ ...step, isCompleted: false })),
  currentStep: 0,

  // Flags
  odometerUploaded: false,
  destinationReached: false,
  imageUploaded: false,
  consentFormUploaded: false,
  treatmentStarted: false,
  progressNoteUploaded: false,
  feedbackSubmitted: false,

  // Setters
  setCurrentStep: (step) => set({ currentStep: step }),
  setOdometerUploaded: (value) => set({ odometerUploaded: value }),
  setDestinationReached: (value) => set({ destinationReached: value }),
  setImageUploaded: (value) => set({ imageUploaded: value }),
  setConsentFormUploaded: (value) => set({ consentFormUploaded: value }),
  setTreatmentStarted: (value) => set({ treatmentStarted: value }),
  setProgressNoteUploaded: (value) => set({ progressNoteUploaded: value }),
  setFeedbackSubmitted: (value) => set({ feedbackSubmitted: value }),
  progressToNextStep: () => set((state) => ({ currentStep: state.currentStep + 1 })),

  // Reset (only for manual reset or when journey is completed)
  resetJourney: async () => {
    // Clear the active journey slot ID
    await SecureStore.deleteItemAsync("activeJourneySlotId");
    console.log("📌 Manually cleared active journey slot ID");
    
    set({
      currentStep: 0,
      steps: MASTER_STEPS.map(step => ({ ...step, isCompleted: false })),
      odometerUploaded: false,
      destinationReached: false,
      imageUploaded: false,
      consentFormUploaded: false,
      treatmentStarted: false,
      progressNoteUploaded: false,
      feedbackSubmitted: false,
    });
  },

  // Unified refresh method
refreshSlotTrack: async (slotId: string) => {
  try {
    // console.log("🔄 Refreshing slot track for ID:", slotId);
    const res = await getSlotTrack(slotId);
    // console.log("📡 API Response:", JSON.stringify(res, null, 2));
    // console.log("📡 API Response data type:", typeof res.data);
    // console.log("📡 API Response data length:", res.data?.length);
    // console.log("📡 API Response data content:", res.data);

    // // Check if res.data exists and is an array
    // if (!res.data || !Array.isArray(res.data)) {
    //   console.log("⚠️ API response data is not an array or is empty:", res.data);
    //   // Set empty steps if no data
    //   const orderedSteps = MASTER_STEPS.map((step) => ({
    //     ...step,
    //     isCompleted: false,
    //   }));
      
    //   set({
    //     steps: orderedSteps,
    //     currentStep: 0,
    //   });
    //   return;
    // }

    // ✅ Deduplicate by trackId._id (the actual track step ID)
    const completedIds = new Set(res.data.map((t: any) => t.trackId._id));
    // console.log("✅ Completed track IDs:", Array.from(completedIds));

    // ✅ Merge with static master
    const orderedSteps = MASTER_STEPS.map((step) => ({
      ...step,
      isCompleted: completedIds.has(step._id),
    }));
    // console.log("📋 Ordered steps:", orderedSteps);

    // ✅ Count how many steps completed (from API)
    const computedCurrent = orderedSteps.filter((s) => s.isCompleted).length;
    // Prevent regressions due to eventual consistency or empty responses
    const prevCurrent = get().currentStep;
    const nextCurrent = Math.max(prevCurrent, computedCurrent);

    // Merge steps so we never un-complete a previously completed step locally
    const mergedSteps = orderedSteps.map((s, idx) => ({
      ...s,
      isCompleted: idx < nextCurrent ? true : s.isCompleted,
    }));

    // ✅ If journey has started, store the active slot ID
    if (nextCurrent > 0) {
      await SecureStore.setItemAsync("activeJourneySlotId", slotId);
      console.log("📌 Journey active - stored slot ID:", slotId);
    }

    // ✅ If all steps are completed, clear the active journey
    if (nextCurrent === MASTER_STEPS.length) {
      await SecureStore.deleteItemAsync("activeJourneySlotId");
      console.log("🎉 Journey completed - cleared active slot ID");
    }

    set({
      steps: mergedSteps,
      currentStep: nextCurrent,
    });
    
    // console.log("✅ Journey store updated successfully");
  } catch (err) {
    console.error("❌ Failed to refresh slot track:", err);
    // console.error("❌ Error details:", err);
  }
},

}));
