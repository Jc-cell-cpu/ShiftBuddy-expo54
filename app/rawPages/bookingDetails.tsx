/* eslint-disable @typescript-eslint/no-unused-vars */
// bookingdetails.tsx (updated merge)
import { addSlotTrack, getSlotDetails, getTrackMaster } from "@/api/client";
import BeautifulAlert from "@/components/BeautifulAlert";
import BiometricAuth from "@/components/BiometricAuth";
import BookingDetailsSkeleton from "@/components/BookingDetailsSkeleton";
import DocumentUploadModal from "@/components/DocumentUploadModal";
import FeedbackModal from "@/components/FeedbackModal";
import LoadingScreen from "@/components/LoadingScreen";
import PDFViewerModal from "@/components/PDFViewerModal";
import ProfileCard from "@/components/ProfileCard";
import SlideToConfirmButton from "@/components/SliderButton";
import VerticalJourneyStepper from "@/components/VerticalJourneyStepper";
import { useJourneyStore } from "@/store/useJourneyStore";
import { ms, s, vs } from "@/utils/scale";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import * as DocumentPicker from "expo-document-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  FlatList,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Document {
  name: string;
  date: string;
  type: "pdf";
  uri?: string;
}

const tabs = [
  "Booking",
  "Medical info",
  "Documents",
  "Contact",
  "Progress Note",
] as const;

const BookingDetails: React.FC = () => {
  const { id, slotStatusLabel } = useLocalSearchParams();

  // Debug the extracted parameters
  console.log("🔍 URL Parameters extracted:", {
    id,
    slotStatusLabel,
    slotStatusLabelType: typeof slotStatusLabel,
  });

  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Journey store
  const {
    odometerUploaded,
    destinationReached,
    imageUploaded,
    consentFormUploaded,
    treatmentStarted,
    progressNoteUploaded,
    feedbackSubmitted,
    currentStep,
    steps,
    setOdometerUploaded,
    setDestinationReached,
    setImageUploaded,
    setConsentFormUploaded,
    setTreatmentStarted,
    setProgressNoteUploaded,
    setFeedbackSubmitted,
    setCurrentStep,
    refreshSlotTrack,
  } = useJourneyStore();

  // States
  const [loading, setLoading] = useState(true);
  const [slotDetails, setSlotDetails] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("Booking");
  const [refreshingStepper, setRefreshingStepper] = useState(false);

  const [documentViewerVisible, setDocumentViewerVisible] = useState(false);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);

  const [selectedDocumentIndex, setSelectedDocumentIndex] = useState(0);
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  const [documents, setDocuments] = useState<Document[]>([]);
  const [progressNoteText, setProgressNoteText] = useState("");
  const [uploadedDocUrl, setUploadedDocUrl] = useState<string | null>(null);
  const [showOpenSection, setShowOpenSection] = useState(false);
  const [hasActiveJourney, setHasActiveJourney] = useState(false);

  const tabScrollViewRef = useRef<ScrollView>(null);
  const lastScrollY = useRef(0);
  const buttonOpacity = useRef(new Animated.Value(1)).current;

  const [trackMaster, setTrackMaster] = useState<any>(null);

  const fetchTrackMaster = async () => {
    try {
      const res = await getTrackMaster(); // <- your API call
      setTrackMaster(res.data);
    } catch (err) {
      console.error("❌ fetchTrackMaster failed:", err);
    }
  };

  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: "error" | "success" | "warning" | "info";
  }>({
    visible: false,
    title: "",
    message: "",
    type: "info",
  });

  const showAlert = (
    title: string,
    message: string,
    type: "error" | "success" | "warning" | "info" = "info"
  ) => {
    setAlertConfig({
      visible: true,
      title,
      message,
      type,
    });
  };

  const hideAlert = () => {
    setAlertConfig((prev) => ({ ...prev, visible: false }));
  };

  useEffect(() => {
    fetchTrackMaster(); // no args
  }, []);

  const hideSlider = () => {
    Animated.timing(buttonOpacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const showSlider = () => {
    Animated.timing(buttonOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  // Fetch slot details
  useEffect(() => {
    const fetchSlotDetails = async () => {
      try {
        setLoading(true);
        const res = await getSlotDetails(id as string);
        setSlotDetails(res.data);

        // map API docs if exist
        if (res.data?.documents) {
          const { medicalDoc = [], complianceDoc = [] } = res.data.documents;
          const apiDocs: Document[] = [
            ...medicalDoc.map((url: string, index: number) => ({
              name: `Medical Document ${index + 1}`,
              uri: url,
              date: new Date().toISOString().split("T")[0],
              type: "pdf" as const,
            })),
            ...complianceDoc.map((url: string, index: number) => ({
              name: `Compliance Document ${index + 1}`,
              uri: url,
              date: new Date().toISOString().split("T")[0],
              type: "pdf" as const,
            })),
          ];
          setDocuments(apiDocs);
        }
      } catch (err) {
        console.error("Failed to fetch slot details:", err);
        showAlert("Error", "Unable to fetch booking details.");
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchSlotDetails();
  }, [id]);

  // Check if this slot has an active journey and refresh journey data
  useEffect(() => {
    const checkActiveJourney = async () => {
      if (!id) return;

      try {
        // Check if this slot is the active journey
        const activeJourneySlotId = await SecureStore.getItemAsync(
          "activeJourneySlotId"
        );
        const isActiveJourney = activeJourneySlotId === id;
        setHasActiveJourney(isActiveJourney);

        // Only refresh journey data for today's slots that are the active journey
        // This prevents old booking details from affecting the home page journey stepper
        const slotDate = dayjs(slotDetails?.startDate);
        const isSlotToday = slotDate.isSame(dayjs(), "day");

        if (isActiveJourney && isSlotToday) {
          console.log(
            "📌 This is today's active journey slot, refreshing data..."
          );
          await refreshSlotTrack(id as string);
          setShowOpenSection(true);
        } else {
          console.log("⚠️ Not refreshing journey data - conditions not met", {
            isActiveJourney,
            isSlotToday,
            slotStatusLabel,
            slotDate: slotDate.format("YYYY-MM-DD"),
            today: dayjs().format("YYYY-MM-DD"),
            id: id as string,
            activeJourneySlotId,
          });
        }
      } catch (err) {
        console.error("❌ Failed to check active journey:", err);
      }
    };

    checkActiveJourney();
  }, [id, refreshSlotTrack]);

  // inside BookingDetails component
  const getModalConfig = () => {
    // Step 0: Started Journey - Upload Odometer Photo
    if (currentStep === 0) {
      return {
        modalType: "odometer" as const,
        title: "Upload Odometer Photo",
        subtitle:
          "Take a clear photo of your vehicle's odometer showing the current mileage.",
        showKilometerField: true,
        showProgressNoteField: false,
        allowedTypes: ["image/*"],
        buttonLabel: "Click to Upload",
      };
    }
    // Step 1: Reached - Destination Photo
    else if (currentStep === 1) {
      return {
        modalType: "destination" as const,
        title: "Destination Reached",
        subtitle: "Take a photo to confirm you have reached the destination.",
        showKilometerField: true,
        showProgressNoteField: false,
        allowedTypes: ["image/*"],
        buttonLabel: "Click to Upload",
      };
    }
    // Step 2: Start Treatment - Upload Consent Form
    else if (currentStep === 2) {
      return {
        modalType: "consent" as const,
        title: "Upload Consent Form",
        subtitle: "Please upload the signed consent form to begin treatment.",
        showKilometerField: false,
        showProgressNoteField: false,
        allowedTypes: ["image/*"],
        buttonLabel: "Click to Upload",
      };
    }
    // Step 3: Progress Report - Progress Note
    else if (currentStep === 3) {
      return {
        modalType: "progress_note" as const,
        title: "Progress Note",
        subtitle:
          "Write a progress note about the treatment and optionally attach supporting documents.",
        showKilometerField: false,
        showProgressNoteField: true,
        allowedTypes: ["*/*"],
        buttonLabel: "Optional: Attach Document",
      };
    }
    // Default/Other
    return {
      modalType: "other" as const,
      title: "Upload Document",
      subtitle: "Please upload the required document.",
      showKilometerField: false,
      showProgressNoteField: false,
      allowedTypes: ["*/*"],
      buttonLabel: "Click to Upload",
    };
  };

  const modalConfig = getModalConfig();

  // Auto-scroll tabs
  useEffect(() => {
    const index = tabs.indexOf(activeTab);
    if (tabScrollViewRef.current && index >= 0) {
      tabScrollViewRef.current.scrollTo({ x: index * s(90), animated: true });
    }
  }, [activeTab]);

  // Hide/show button on scroll (restore old animated version)
  const handleScroll = (event: any) => {
    const currentY = event.nativeEvent.contentOffset.y;
    if (currentY > lastScrollY.current && currentY > 4) {
      Animated.timing(buttonOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else if (currentY < lastScrollY.current) {
      Animated.timing(buttonOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
    lastScrollY.current = currentY;
  };

  // Swipe between tabs
  const onSwipeGesture = (event: any) => {
    if (event.nativeEvent.state === State.END) {
      const dx = event.nativeEvent.translationX;
      const velocity = event.nativeEvent.velocityX;
      const currentIndex = tabs.indexOf(activeTab);

      const isSwipeLeft = dx < -50 || (dx < -20 && velocity < -500);
      const isSwipeRight = dx > 50 || (dx > 20 && velocity > 500);

      if (isSwipeLeft && currentIndex < tabs.length - 1) {
        setActiveTab(tabs[currentIndex + 1]);
        setShowOpenSection(false);
        showSlider(); // 👈 force show
      } else if (isSwipeRight && currentIndex > 0) {
        setActiveTab(tabs[currentIndex - 1]);
        setShowOpenSection(false);
        showSlider(); // 👈 force show
      }
    }
  };

  // Document viewer
  const openDocumentViewer = (index: number) => {
    const doc = documents[index];
    if (!doc.uri) {
      showAlert("Error", "No file available for this document.");
      return;
    }
    setSelectedDocumentIndex(index);
    setIsAuthenticating(true);
  };
  const handleAuthComplete = (success: boolean) => {
    setIsAuthenticating(false);
    if (success) setDocumentViewerVisible(true);
  };
  const closeDocumentViewer = () => setDocumentViewerVisible(false);

  // Upload flow
  const handleDocumentUpload = async (
    result: DocumentPicker.DocumentPickerResult
  ) => {
    if (!result.canceled && result.assets.length > 0) {
      // Step 0: Started Journey - Upload Odometer Photo
      if (currentStep === 0) {
        setOdometerUploaded(true);
        setCurrentStep(1);
      }
      // Step 1: Reached - Destination Photo
      else if (currentStep === 1) {
        setDestinationReached(true);
        setImageUploaded(true);
        setCurrentStep(2);
      }
      // Step 2: Start Treatment - Upload Consent Form
      else if (currentStep === 2) {
        setConsentFormUploaded(true);
        setTreatmentStarted(true);
        setCurrentStep(3);
      }
      // Step 3: Progress Report - Progress Note
      else if (currentStep === 3) {
        setProgressNoteUploaded(true);
        setCurrentStep(4);
      }
    }
  };

  if (loading) return <BookingDetailsSkeleton />;
  if (!slotDetails)
    return (
      <View style={styles.centered}>
        <Text>No details found.</Text>
      </View>
    );

  const {
    personalInfo,
    medicalInfo,
    relationInfo,
    address,
    startDate,
    startTime,
    endTime,
    duration,
  } = slotDetails;

  return (
    <View style={styles.container}>
      {/* Loading overlay while stepper refreshes after upload */}
      {refreshingStepper && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(255,255,255,0.85)",
            zIndex: 9999,
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <LoadingScreen size="sm" />
        </View>
      )}
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={s(24)} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
      </View>

      {/* Profile */}
      <ProfileCard
        name={personalInfo?.name}
        gender={personalInfo?.gender}
        age={
          personalInfo?.dob
            ? (
                new Date().getFullYear() -
                new Date(personalInfo.dob).getFullYear()
              ).toString()
            : "N/A"
        }
        date={new Date(startDate).toDateString()}
        time={`${startTime} - ${endTime}`}
        avatarUrl={personalInfo?.profileImage}
        email={personalInfo?.email}
        phoneNumber={personalInfo?.mobileNumber}
        locationUrl={personalInfo?.locationUrl || address?.locationUrl}
        address={
          address
            ? `${address.street}, ${address.suburb}, ${address.state} - ${address.postCode}`
            : undefined
        }
        onOpenPress={() => setShowOpenSection((prev) => !prev)}
        showOpenSection={showOpenSection}
        hasActiveJourney={hasActiveJourney}
        currentStep={currentStep}
        totalSteps={5}
        statusName={
          (slotDetails?.slotStatus?.statusName ??
            slotDetails?.slotStatusLabel ??
            "") as string
        }
      />

      {/* Tabs */}
      <View style={styles.tabContainer}>
        <ScrollView
          ref={tabScrollViewRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabRow}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab}
              onPress={() => {
                setActiveTab(tab);
                setShowOpenSection(false);
                showSlider();
              }}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
            >
              <Text
                style={[
                  styles.tabText,
                  activeTab === tab && styles.activeTabText,
                ]}
              >
                {tab}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {showOpenSection ? (
        <ScrollView
          style={styles.scrollViewTrack}
          contentContainerStyle={{ paddingBottom: vs(100) }}
          showsVerticalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
        >
          <View
            style={{
              backgroundColor: "#FFF9FF",
              marginHorizontal: -s(10), // 👈 reduced margin so it shifts more left
              padding: s(14),
              borderRadius: s(10),
              marginTop: vs(8),
            }}
          >
            {/* Header Row */}
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: vs(8),
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: ms(14), fontFamily: "InterMedium" }}>
                  Track Treatment -{" "}
                  <Text
                    style={{
                      fontSize: ms(14),
                      color: "#666",
                      fontFamily: "InterVariable",
                    }}
                  >
                    {slotDetails._id}
                  </Text>
                </Text>
                {hasActiveJourney && (
                  <Text
                    style={{
                      fontSize: ms(12),
                      color: "#4CAF50",
                      fontFamily: "InterMedium",
                      marginTop: vs(2),
                    }}
                  >
                    🟢 Active Journey ({currentStep}/5 steps completed)
                  </Text>
                )}
              </View>

              {/* Close button - always show when section is open */}
              <TouchableOpacity
                onPress={() => setShowOpenSection(false)}
                style={{
                  padding: s(4),
                  borderRadius: s(4),
                }}
              >
                <Ionicons name="close" size={20} color="#666" />
              </TouchableOpacity>
            </View>

            {/* Sub text */}
            <Text
              style={{
                fontSize: ms(13),
                color: "#666",
                marginBottom: -vs(8),
                fontFamily: "InterVariable",
              }}
            >
              Treatment status
            </Text>

            {/* Stepper */}
            <VerticalJourneyStepper />
          </View>
        </ScrollView>
      ) : (
        // Tab Content
        <PanGestureHandler
          onHandlerStateChange={onSwipeGesture}
          activeOffsetX={[-30, 30]}
        >
          <View style={styles.contentBox}>
            {activeTab === "Booking" && (
              <ScrollView
                style={styles.scrollView}
                contentContainerStyle={{ paddingBottom: vs(100) }}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                <Text style={styles.label}>Scheduled Visit Time</Text>
                <Text style={styles.value}>
                  {new Date(startDate).toDateString()} ({startTime} - {endTime})
                </Text>
                <Text style={styles.label}>Duration</Text>
                <Text style={styles.value}>{duration}</Text>
                <Text style={styles.label}>Client Notes</Text>
                <Text style={styles.value}>
                  {personalInfo?.clientNotes || "N/A"}
                </Text>
              </ScrollView>
            )}

            {activeTab === "Medical info" && (
              <ScrollView
                style={styles.scrollView}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                <Text style={styles.label}>Diagnoses</Text>
                <Text style={styles.value}>
                  {medicalInfo?.diagnoses || "N/A"}
                </Text>
                <Text style={styles.label}>Allergies</Text>
                <Text style={styles.value}>
                  {medicalInfo?.allergy?.join(", ") || "N/A"}
                </Text>
              </ScrollView>
            )}

            {activeTab === "Documents" && (
              <ScrollView
                style={styles.scrollView}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                {documents.map((doc, index) => (
                  <View
                    key={index}
                    style={{
                      marginBottom: vs(24),
                      borderBottomWidth: 0.5,
                      borderBottomColor: "#E0E0E0",
                      paddingBottom: vs(16),
                    }}
                  >
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <Text style={styles.value}>{doc.name}</Text>
                      <TouchableOpacity
                        onPress={() =>
                          doc.uri
                            ? openDocumentViewer(index)
                            : showAlert("Error", `No file for "${doc.name}"`)
                        }
                      >
                        <Ionicons name="eye" size={s(20)} color="#4D61E2" />
                      </TouchableOpacity>
                    </View>
                    <Text
                      style={[
                        styles.label,
                        { fontSize: ms(14), color: "#666" },
                      ]}
                    >
                      {doc.date}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}

            {activeTab === "Contact" && (
              <ScrollView
                style={styles.scrollView}
                onScroll={handleScroll}
                scrollEventThrottle={16}
              >
                <Text style={styles.label}>Family Member/Carer Name</Text>
                <Text style={styles.value}>
                  {relationInfo?.relativeName || "N/A"}
                </Text>
                <Text style={styles.label}>Contact Number & Relation</Text>
                <Text style={styles.value}>
                  {relationInfo?.relativeNumber} (
                  {relationInfo?.relativeRelation})
                </Text>
                <Text style={styles.label}>Address</Text>
                <Text style={styles.value}>
                  {address?.street}, {address?.suburb}, {address?.state} -{" "}
                  {address?.postCode}
                </Text>
              </ScrollView>
            )}

            {activeTab === "Progress Note" && (
              <FlatList
                style={styles.scrollView}
                contentContainerStyle={{ paddingBottom: vs(100) }}
                onScroll={handleScroll}
                scrollEventThrottle={16}
                data={slotDetails?.progressNotes || []}
                keyExtractor={(_, i) => i.toString()}
                renderItem={({ item }) => (
                  <View
                    style={{
                      marginBottom: vs(20),
                      borderBottomWidth: 0.5,
                      borderBottomColor: "#E0E0E0",
                      paddingBottom: vs(16),
                    }}
                  >
                    <Text style={styles.value}>{item.date}</Text>
                    <Text style={styles.value}>{item.note}</Text>
                  </View>
                )}
              />
            )}
          </View>
        </PanGestureHandler>
      )}

      {/* PDF Viewer */}
      <PDFViewerModal
        visible={documentViewerVisible}
        onClose={closeDocumentViewer}
        documentUri={documents[selectedDocumentIndex]?.uri ?? ""}
        documentName={documents[selectedDocumentIndex]?.name || "Document"}
      />
      {isAuthenticating && (
        <BiometricAuth onAuthComplete={handleAuthComplete} />
      )}

      {/* Upload Modal */}
      <DocumentUploadModal
        visible={uploadModalVisible}
        onClose={() => {
          setUploadModalVisible(false);
          setUploadedDocUrl(null);
        }}
        modalType={modalConfig.modalType}
        title={modalConfig.title}
        subtitle={modalConfig.subtitle}
        showKilometerField={modalConfig.showKilometerField}
        showProgressNoteField={modalConfig.showProgressNoteField}
        progressNoteValue={progressNoteText}
        onProgressNoteChange={setProgressNoteText}
        allowedTypes={modalConfig.allowedTypes}
        buttonLabel={uploadedDocUrl ? "Submit" : modalConfig.buttonLabel}
        slotId={slotDetails._id}
        trackId={(trackMaster as any)?.[currentStep]?._id} // ✅ correct trackId
        kilometerValue={
          currentStep === 0 || currentStep === 1
            ? "123km"
            : currentStep === 2
            ? "NA"
            : undefined
        }
        onUpload={(url) => {
          console.log("📂 Uploaded doc URL:", url);
          setUploadedDocUrl(url); // ✅ switch button to "Submit"
        }}
        onSubmit={async () => {
          if (!uploadedDocUrl) return;

          setRefreshingStepper(true);
          try {
            console.log("📌 Calling addSlotTrack with:", {
              slotId: slotDetails._id,
              trackId: (trackMaster as any)?.[currentStep]?._id,
              docId: uploadedDocUrl,
              note:
                modalConfig.modalType === "odometer" ||
                modalConfig.modalType === "destination"
                  ? "123km"
                  : modalConfig.modalType === "consent"
                  ? "NA"
                  : progressNoteText,
            });

            // ✅ Call addSlotTrack
            await addSlotTrack({
              slotId: slotDetails._id,
              trackId: (trackMaster as any)?.[currentStep]?._id,
              docId: uploadedDocUrl,
              note:
                modalConfig.modalType === "odometer" ||
                modalConfig.modalType === "destination"
                  ? "123km"
                  : modalConfig.modalType === "consent"
                  ? "NA"
                  : progressNoteText,
              rating: "",
            });

            console.log("✅ add_slot_track success");

            // ✅ Refresh journey tracker
            await useJourneyStore.getState().refreshSlotTrack(slotDetails._id);

            // Rely on unified store refresh to update steps/currentStep
            // Avoid extra fetch + manual setCurrentStep to prevent flicker/regressions

            // Store active journey slot ID when odometer is uploaded (journey starts)
            if (currentStep === 0 && modalConfig.modalType === "odometer") {
              await SecureStore.setItemAsync(
                "activeJourneySlotId",
                slotDetails._id
              );
              console.log("📌 Stored active journey slot ID:", slotDetails._id);
            }

            // Update flags
            if (!odometerUploaded) setOdometerUploaded(true);
            else if (!destinationReached) {
              setDestinationReached(true);
              setImageUploaded(true);
            } else if (!consentFormUploaded) {
              setConsentFormUploaded(true);
              setTreatmentStarted(true);
            } else if (!progressNoteUploaded) {
              setProgressNoteUploaded(true);
            } else if (!feedbackSubmitted) {
              setFeedbackSubmitted(true);
            }

            // Close modal
            setUploadModalVisible(false);
            setUploadedDocUrl(null);
          } catch (err) {
            console.error("❌ Failed to add slot track:", err);
            showAlert("Error", "Could not update slot tracking.");
          } finally {
            setRefreshingStepper(false);
          }
        }}
        onSubmissionComplete={() => {
          // Always redirect to home after success modal closes (auto or manual)
          router.replace("/home/homePage");
        }}
      />

      {/* Feedback Modal */}
      <FeedbackModal
        visible={feedbackModalVisible}
        onClose={() => setFeedbackModalVisible(false)}
        onSubmit={async (rating: number, review: string) => {
          try {
            // Prepare feedback data
            const feedbackData = {
              note: review,
              rating: rating.toString(),
            };

            console.log("📝 Submitting feedback:", feedbackData);

            // Submit feedback via addSlotTrack API
            if (!trackMaster || !trackMaster[4]) {
              throw new Error("Track master data not loaded");
            }

            await addSlotTrack({
              slotId: slotDetails._id,
              trackId: trackMaster[4]._id, // Step 4: Feedback & Completed
              note: feedbackData.note,
              rating: feedbackData.rating,
            });

            console.log("✅ Feedback submitted successfully");

            // Update local state
            setFeedbackSubmitted(true);
            setCurrentStep(5); // Journey completed

            // Refresh journey tracker
            await useJourneyStore.getState().refreshSlotTrack(slotDetails._id);

            // Clear active journey slot ID when journey is completed
            await SecureStore.deleteItemAsync("activeJourneySlotId");
            console.log(
              "📌 Journey completed - cleared active journey slot ID"
            );
          } catch (error) {
            console.error("❌ Failed to submit feedback:", error);
            throw error; // Re-throw to let FeedbackModal handle the error
          }
        }}
      />

      {/* Slide-to-confirm button */}
      <Animated.View
        style={[
          styles.loginButton,
          { opacity: buttonOpacity, bottom: insets.bottom + vs(16) },
        ]}
      >
        <SlideToConfirmButton
          label={
            currentStep === 0
              ? "Start Journey"
              : currentStep === 1
              ? "Reach Destination"
              : currentStep === 2
              ? "Start Treatment"
              : currentStep === 3
              ? "Write Progress Note"
              : currentStep === 4
              ? "Share Feedback"
              : "Journey Complete"
          }
          disabled={(() => {
            // Debug all the values first
            console.log("🔍 Raw data check:", {
              slotDetails: slotDetails ? "EXISTS" : "NULL",
              slotDetailsKeys: slotDetails ? Object.keys(slotDetails) : "N/A",
              slotStatusFromDetails: slotDetails?.slotStatusLabel,
              slotStatusFromParams: slotStatusLabel,
              slotStatusAlternative: slotDetails?.slotStatus,
              startDate: slotDetails?.startDate,
            });

            // If slotDetails not loaded yet, disable button
            if (!slotDetails) {
              console.log("❌ SlotDetails not loaded yet, disabling button");
              return true;
            }

            // Check if status allows journey - enable for both 'pending' and 'in_progress'
            // Handle URL parameter edge cases (might be array)
            const normalizedStatusLabel = Array.isArray(slotStatusLabel)
              ? slotStatusLabel[0]
              : slotStatusLabel;

            const statusFromParams =
              typeof normalizedStatusLabel === "string"
                ? normalizedStatusLabel.toLowerCase().trim()
                : "";
            const statusFromDetails =
              slotDetails?.slotStatusLabel?.toLowerCase?.();
            const statusAlternative = slotDetails?.slotStatus?.toLowerCase?.();

            // Enable button for both 'pending' and 'in_progress' statuses
            const statusChecks = {
              paramsInProgress: statusFromParams === "in_progress",
              paramsPending: statusFromParams === "pending",
              detailsInProgress: statusFromDetails === "in_progress",
              detailsPending: statusFromDetails === "pending",
              altInProgress: statusAlternative === "in_progress",
              altPending: statusAlternative === "pending",
            };

            const isValidStatus =
              statusChecks.paramsInProgress ||
              statusChecks.paramsPending ||
              statusChecks.detailsInProgress ||
              statusChecks.detailsPending ||
              statusChecks.altInProgress ||
              statusChecks.altPending;

            console.log("🔍 Status check breakdown:", {
              statusFromParams,
              statusFromDetails,
              statusAlternative,
              statusChecks,
              isValidStatus,
            });

            // More robust date comparison
            if (!slotDetails?.startDate) {
              console.log("❌ No startDate found, disabling button");
              return true;
            }

            // Use dayjs to handle different date formats and timezones properly
            const slotMoment = dayjs(slotDetails.startDate);
            const todayMoment = dayjs();

            // Compare only the date part, ignoring time and timezone
            const isToday = slotMoment.isSame(todayMoment, "day");

            // Final button state logic - Enable for today's bookings
            // For now, enable for today's date regardless of status to fix immediate issue
            // TODO: Add proper status validation once API status format is confirmed
            const shouldDisable = !isToday;

            // Alternative logic for when status validation is working:
            // const shouldEnableForActiveJourney = hasActiveJourney && isToday;
            // const shouldEnableForStatus = isValidStatus && isToday;
            // const shouldDisable = !(shouldEnableForActiveJourney || shouldEnableForStatus);

            console.log("🔍 Button state check:", {
              originalStartDate: slotDetails.startDate,
              slotDate: slotMoment.format("YYYY-MM-DD"),
              today: todayMoment.format("YYYY-MM-DD"),
              isToday,
              statusFromParams,
              statusFromDetails,
              statusAlternative,
              isValidStatus,
              hasActiveJourney,
              shouldDisable,
              buttonEnabled: !shouldDisable,
              logic: "Enabled for today's date only (temporary fix)",
            });

            return shouldDisable;
          })()}
          onComplete={() => {
            if (currentStep < 4) {
              setUploadModalVisible(true);
            } else if (currentStep === 4) {
              setFeedbackModalVisible(true);
            }
          }}
        />
      </Animated.View>

      <BeautifulAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: s(16),
    marginTop: vs(25),
  },
  headerTitle: { fontFamily: "InterSemiBold", fontSize: ms(18) },
  backButton: {
    width: s(34),
    height: s(34),
    borderRadius: s(22),
    backgroundColor: "#fafcff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: s(12),
  },
  tabContainer: {
    backgroundColor: "rgba(241, 230, 255, 0.2)",
    borderRadius: s(9),
    marginHorizontal: s(8),
    height: vs(49),
  },
  tabRow: { flexDirection: "row", marginTop: vs(13), paddingHorizontal: s(16) },
  tab: {
    paddingVertical: vs(3),
    paddingHorizontal: s(8),
    marginRight: s(1),
    borderBottomWidth: 2,
    borderColor: "transparent",
  },
  activeTab: { borderColor: "#4D61E2" },
  tabText: { fontSize: ms(14), color: "#888" },
  activeTabText: { color: "#4D61E2", fontWeight: "600" },
  contentBox: { flex: 1, marginTop: vs(4) },
  scrollView: {
    backgroundColor: "#FDF9FF",
    borderRadius: s(16),
    padding: s(20),
  },
  scrollViewTrack: {
    backgroundColor: "#FDF9FF",
    borderRadius: s(16),
    padding: s(20),
  },
  label: {
    fontSize: ms(14),
    fontWeight: "600",
    color: "#888",
    marginTop: vs(10),
  },
  value: { fontSize: ms(14), color: "#333", marginTop: vs(4) },
  loginButton: {
    position: "absolute",
    bottom: vs(42),
    left: s(18),
    right: s(18),
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  journeyCompleteModal: {
    backgroundColor: "#FDF9FF",
    borderRadius: s(16),
    padding: s(32),
    margin: s(20),
    alignItems: "center",
  },
  journeyCompleteTitle: {
    fontSize: ms(20),
    marginTop: vs(16),
    marginBottom: vs(12),
  },
  journeyCompleteButton: {
    backgroundColor: "#4D61E2",
    borderRadius: s(8),
    paddingVertical: vs(14),
    paddingHorizontal: s(32),
    marginTop: vs(16),
  },
  journeyCompleteButtonText: { color: "#FFF", fontSize: ms(16) },
});

export default BookingDetails;
