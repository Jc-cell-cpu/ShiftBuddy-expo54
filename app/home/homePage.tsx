/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { getAttendance, getCarrierSlots } from "@/api/client";
import AComplete from "@/assets/AComplete.svg";
import SOS from "@/assets/SOS.svg";
import Selfi from "@/assets/Selfi.svg";
import Star from "@/assets/Star.svg";
import BeautifulAlert from "@/components/BeautifulAlert";
import CalendarComponent from "@/components/CalendarComponent";
import JourneyStepper from "@/components/JourneyStepper";
import { useJourneyStore } from "@/store/useJourneyStore";
import { ms, s, vs } from "@/utils/scale";
import { handleScrollDirection } from "@/utils/tabBarVisibility";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient";
import {
  useFocusEffect,
  useLocalSearchParams,
  useNavigation,
  useRouter,
} from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useState } from "react";
import {
  Clipboard,
  Image,
  Linking,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";
import { SvgUri } from "react-native-svg";

// Sanitize phone number to remove non-digit characters except '+'
const sanitizePhoneNumber = (phoneNumber: string): string => {
  return phoneNumber.replace(/[^+\d]/g, "");
};

const Home = () => {
  const router = useRouter();
  const params = useLocalSearchParams();
  const navigation = useNavigation();
  const [isCalendarExpanded, setIsCalendarExpanded] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(true);
  const [firstName, setFirstName] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const selectedDateString = selectedDate.toISOString().split("T")[0];
  const [attendanceStatus, setAttendanceStatus] = useState<{
    hasLogin: boolean;
    hasLogout: boolean;
  }>({ hasLogin: false, hasLogout: false });
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  // const filteredBookings = bookings.filter(
  //   (b) => b.date === selectedDateString
  // );
  const today = new Date().toISOString().split("T")[0];
  // const todaysBookings = bookings.filter((booking) => booking.date === today);
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [stepperVisible, setStepperVisible] = useState(false);
  const [stepperSlot, setStepperSlot] = useState<any | null>(null);
  const [cachedRange, setCachedRange] = useState<{
    start: string;
    end: string;
  } | null>(null);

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

  const openPhoneDialer = async (phoneNumber: string) => {
    try {
      // Sanitize phone number
      const sanitizedPhoneNumber = sanitizePhoneNumber(phoneNumber);
      const phoneUrl = `tel:${sanitizedPhoneNumber}`;
      console.log(`Attempting to open phone dialer with URL: ${phoneUrl}`);
      console.log(
        `Platform: ${Platform.OS}, Phone Number: ${sanitizedPhoneNumber}`
      );

      const supported = await Linking.canOpenURL(phoneUrl);
      console.log(`Can open phone URL: ${supported}`);

      if (supported) {
        await Linking.openURL(phoneUrl);
      } else {
        // Fallback: Copy phone number to clipboard
        Clipboard.setString(sanitizedPhoneNumber);
        // Try alternative approach first
        const altPhoneNumber = sanitizedPhoneNumber.replace(/^\+/, "");
        const altPhoneUrl = `tel:${altPhoneNumber}`;
        console.log(`Trying alternative phone URL: ${altPhoneUrl}`);
        const altSupported = await Linking.canOpenURL(altPhoneUrl);
        if (altSupported) {
          await Linking.openURL(altPhoneUrl);
        } else {
          showAlert(
            "Phone Dialer Unavailable",
            `The phone dialer is not available on this device. The phone number ${sanitizedPhoneNumber} has been copied to your clipboard. Paste it into your phone app to make the call.`,
            "warning"
          );
        }
      }
    } catch (err) {
      console.error("Failed to open phone dialer:", err);
      // Fallback: Copy phone number to clipboard
      const sanitizedPhoneNumber = sanitizePhoneNumber(phoneNumber);
      Clipboard.setString(sanitizedPhoneNumber);
      showAlert(
        "Error",
        `Could not open phone dialer. The phone number ${sanitizedPhoneNumber} has been copied to your clipboard.`,
        "error"
      );
    }
  };

  const openEmail = async (email: string) => {
    const mailtoUrl = `mailto:${email}`;
    const gmailWebUrl = `https://mail.google.com/mail`;

    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
      } else {
        const webSupported = await Linking.canOpenURL(gmailWebUrl);
        if (webSupported) {
          await Linking.openURL(gmailWebUrl);
        } else {
          Clipboard.setString(email);
          showAlert(
            "No Email App",
            `Couldn't open email app or Gmail. Email ${email} copied to clipboard.`,
            "warning"
          );
        }
      }
    } catch (error) {
      Clipboard.setString(email);
      showAlert(
        "Error",
        `Something went wrong. Email ${email} copied to clipboard.`,
        "error"
      );
    }
  };

  const openInMaps = async (location: {
    locationUrl: string;
    address: string;
  }) => {
    try {
      const openMapsQuery = async (query: string) => {
        const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          query
        )}`;
        await Linking.openURL(url);
      };

      const isLatLng = (val: string) =>
        /^\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/.test(val);

      const ensureHttp = (url: string) =>
        /^https?:\/\//i.test(url) ? url : `https://${url}`;

      if (location.locationUrl && location.locationUrl.trim() !== "") {
        let target = location.locationUrl.trim();

        // If the value looks like "lat,lng"
        if (isLatLng(target)) {
          await openMapsQuery(target);
          return;
        }

        // Ensure URL has a valid scheme and encode it
        target = ensureHttp(target);
        const encodedTarget = encodeURI(target);

        try {
          const supported = await Linking.canOpenURL(encodedTarget);
          if (supported) {
            await Linking.openURL(encodedTarget);
            return;
          }
        } catch (_) {
          // fall through to address fallback
        }
      }

      if (location.address && location.address.trim() !== "") {
        await openMapsQuery(location.address);
        return;
      }

      showAlert(
        "No Location",
        "Location information is not available",
        "warning"
      );
    } catch (err) {
      console.error("Error opening location:", err);
      showAlert("Error", "Failed to open location", "error");
    }
  };

  const {
    currentStep, // 👈 add this
    // steps, // Add steps for debugging
    setCurrentStep,
    setOdometerUploaded,
    setDestinationReached,
    setImageUploaded,
    setConsentFormUploaded,
    setTreatmentStarted,
    setProgressNoteUploaded,
    setFeedbackSubmitted,
  } = useJourneyStore();
  const fetchBookingsRange = useCallback(async (start: string, end: string) => {
    setIsLoading(true);
    try {
      const response = await getCarrierSlots({
        startDate: start,
        endDate: end,
        page: 1,
        limit: 170, // slightly higher for range
        slotView: "list",
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      const mappedBookings = response.data.map((slot: any) => ({
        id: slot._id,
        date: dayjs(slot.startDate).format("YYYY-MM-DD"),
        slotStatusLabel: slot.slotStatusLabel, // include server status to control stepper visibility
        details: {
          name: slot.clientName || "Unknown Client",
          gender: slot.clientGender || "Unknown",
          age: slot.clientAge || "N/A",
          time: `${slot.startTime} - ${slot.endTime}`,
          avatarUrl:
            slot.clientProfileImage || "https://via.placeholder.com/132x151",
          location: {
            address: slot.clientAddress?.street || "Location not available",
            locationUrl: slot.clientAddress?.locationUrl || "",
          },
          phone: slot.clientPhone || "Phone not available",
          email: slot.email || "Email not available",
        },
      }));

      setBookings(mappedBookings);
      setCachedRange({ start, end });
    } catch (error) {
      console.error("Failed to fetch carrier slots:", error);
      showAlert(
        "Error",
        "Failed to load bookings. Please try again later.",
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch bookings for the selected date
  useEffect(() => {
    const startOfWeek = dayjs()
      .startOf("week")
      .add(1, "day")
      .format("YYYY-MM-DD"); // Monday
    const endOfWeek = dayjs().endOf("week").add(1, "day").format("YYYY-MM-DD"); // Sunday
    fetchBookingsRange(startOfWeek, endOfWeek);
  }, [fetchBookingsRange]);

  // const handleDateChange = (date: Date) => {
  //   setSelectedDate(date);
  //   const selected = dayjs(date).format("YYYY-MM-DD");

  //   if (
  //     cachedRange &&
  //     dayjs(selected).isAfter(cachedRange.start) &&
  //     dayjs(selected).isBefore(cachedRange.end)
  //   ) {
  //     // date is inside cached range → no API call
  //     return;
  //   }

  const getWeekRange = (selected: Date) => {
    const d = dayjs(selected);
    const dayOfWeek = d.day(); // Sun=0

    const start =
      dayOfWeek === 0
        ? d.subtract(6, "day") // Sunday → go back to Monday
        : d.subtract(dayOfWeek - 1, "day");

    const end = start.add(6, "day");

    return {
      startDate: start.format("YYYY-MM-DD"),
      endDate: end.format("YYYY-MM-DD"),
    };
  };

  const handleDateChange = (date: Date) => {
    setSelectedDate(date);

    // Immediately hide stepper on any date change to prevent flickering
    // The useFocusEffect will restore it if needed for today's date
    setStepperVisible(false);

    // If selected date is not today, also reset the journey
    const isToday =
      dayjs(date).format("YYYY-MM-DD") === dayjs().format("YYYY-MM-DD");
    if (!isToday) {
      useJourneyStore.getState().resetJourney();
    }

    const { startDate, endDate } = getWeekRange(date);
    fetchBookingsRange(startDate, endDate);
  };

  const filteredBookings = bookings.filter(
    (booking) => booking.date === dayjs(selectedDate).format("YYYY-MM-DD")
  );

  // // Show slot card inside the stepper box (uses stepperSlot)
  // const StepperSlotCard = () => {
  //   if (!stepperSlot) return null;
  //   const { details } = stepperSlot;
  //   return (
  //     <View
  //       style={{
  //         backgroundColor: "#fff",
  //         borderRadius: s(10),
  //         padding: s(12),
  //         marginTop: vs(10),
  //         shadowColor: "#000",
  //         shadowOffset: { width: 0, height: 1 },
  //         shadowOpacity: 0.06,
  //         shadowRadius: 2,
  //         elevation: 2,
  //       }}
  //     >
  //       <Text
  //         style={{
  //           fontFamily: "InterSemiBold",
  //           fontSize: ms(14),
  //           color: "#111",
  //           marginBottom: vs(4),
  //         }}
  //       >
  //         {details?.name ?? "Client"}
  //       </Text>
  //       <Text style={{ color: "#6B7280", fontSize: ms(13) }}>
  //         {details?.time ?? "--"}
  //       </Text>
  //       <Text style={{ color: "#6B7280", fontSize: ms(13), marginTop: vs(2) }}>
  //         {details?.location?.address ?? "Location not available"}
  //       </Text>
  //     </View>
  //   );
  // };

  const checkAttendanceStatus = useCallback(async () => {
    setAttendanceLoading(true);
    try {
      const attendanceData = await getAttendance();
      if (attendanceData?.data) {
        const hasLogin = !!attendanceData.data.loginTime;
        const hasLogout = !!attendanceData.data.logoutTime;
        setAttendanceStatus({ hasLogin, hasLogout });
      } else {
        setAttendanceStatus({ hasLogin: false, hasLogout: false });
      }
    } catch (error) {
      setAttendanceStatus({ hasLogin: false, hasLogout: false });
    } finally {
      setAttendanceLoading(false);
    }
  }, []);

  useEffect(() => {
    const loadName = async () => {
      const fullName = await SecureStore.getItemAsync("userName");
      console.log("Full Name from SecureStore:", fullName);
      if (fullName) {
        const first = fullName.split(" ")[0];
        setFirstName(first);
      }
    };

    loadName();
    checkAttendanceStatus();
  }, [checkAttendanceStatus]);

  useFocusEffect(
    useCallback(() => {
      if (params?.capturedImage && typeof params.capturedImage === "string") {
        setCapturedImage(params.capturedImage);
        // Avoid setting undefined in params (can crash in production)
        router.setParams({ capturedImage: "" });
      }
      // Refresh attendance status when screen comes into focus
      checkAttendanceStatus();
    }, [router, params?.capturedImage, checkAttendanceStatus])
  );

  const toggleCalendar = () => {
    setIsCalendarExpanded(!isCalendarExpanded);
  };

  const handleUploadSelfie = () => {
    router.push("/rawPages/camera");
  };

  const handleNotificationPress = () => {
    setHasUnreadNotifications(false);
    router.push("/rawPages/notifications");
  };

  const redirectToBookingDetails = (booking: any) =>
    router.push({
      pathname: "/rawPages/bookingDetails", // <-- Correct casing
      params: {
        id: booking.id, // <-- must use query, not params
        slotStatusLabel: booking.slotStatusLabel,
      },
    });

  useFocusEffect(
    React.useCallback(() => {
      const refresh = async () => {
        // Ensure UI is not showing stale stepper until we validate in-progress status
        setStepperVisible(false);

        // Check if selected date is today - if not, hide stepper and reset journey
        const today = new Date().toISOString().split("T")[0];
        const selectedIsToday =
          dayjs(selectedDate).format("YYYY-MM-DD") === today;

        if (!selectedIsToday) {
          await useJourneyStore.getState().resetJourney();
          setStepperVisible(false);
          console.log("ℹ️ Selected date is not today. Stepper hidden.");
          return;
        }

        // First check if we have an active journey slot ID stored
        const activeJourneySlotId = await SecureStore.getItemAsync(
          "activeJourneySlotId"
        );

        // Note: Don't refresh immediately based on stored ID. We'll only refresh
        // if a matching in-progress slot exists for today.
        // (activeJourneySlotId may be used below to prefer a matching slot.)

        // If no active journey, check today's bookings
        // console.log("📅 Checking bookings:", { total: bookings.length });
        // if (bookings.length === 0) {
        //   console.log("⚠️ No bookings available, skipping journey refresh");
        //   return;
        // }

        const todaysBookings = bookings.filter((b) => b.date === today);
        // console.log("📅 Today's bookings:", {
        //   date: today,
        //   count: todaysBookings.length,
        // });

        if (todaysBookings.length === 0) {
          console.log("📌 No bookings for today");
          // Don't reset journey automatically - let it persist until manually cleared or completed
          // Only reset if there's no active journey
          const activeJourneySlotId = await SecureStore.getItemAsync(
            "activeJourneySlotId"
          );
          if (!activeJourneySlotId) {
            await useJourneyStore.getState().resetJourney();
          }
          return;
        }

        // ✅ If we have a selected booking (activeJourneySlotId), honor its status
        if (activeJourneySlotId) {
          const activeToday = todaysBookings.find(
            (b: any) => b.id === activeJourneySlotId
          );
          const activeInRange = bookings.find(
            (b: any) => b.id === activeJourneySlotId
          );
          const activeBooking = activeToday || activeInRange;

          // If user has an active selection but it's not resolvable or not in progress → hide stepper
          if (
            !activeBooking ||
            activeBooking.slotStatusLabel !== "in_progress"
          ) {
            await useJourneyStore.getState().resetJourney();
            setStepperVisible(false);
            console.log(
              "ℹ️ Active booking missing or not in_progress. Stepper hidden."
            );
            return;
          }

          // Active booking is in progress → refresh journey for it
          await useJourneyStore
            .getState()
            .refreshSlotTrack(activeJourneySlotId);
          setStepperSlot(activeBooking);
          setStepperVisible(true);
          const newState = useJourneyStore.getState();
          console.log("📊 After active in-progress refresh:", {
            currentStep: newState.currentStep,
            steps: newState.steps.length,
            stepsData: newState.steps,
          });
          return;
        }

        // ✅ Otherwise, only refresh if there's an in-progress slot for today
        const inProgressToday = todaysBookings.filter(
          (b: any) => b.slotStatusLabel === "in_progress"
        );

        if (inProgressToday.length > 0) {
          const preferred = inProgressToday[0];

          await useJourneyStore.getState().refreshSlotTrack(preferred.id);
          setStepperSlot(preferred);
          setStepperVisible(true);

          const newState = useJourneyStore.getState();
          console.log("📊 After in-progress refresh:", {
            currentStep: newState.currentStep,
            steps: newState.steps.length,
            stepsData: newState.steps,
          });
        } else {
          // No in-progress slot today → clear journey UI and skip API calls
          await useJourneyStore.getState().resetJourney();
          setStepperVisible(false);
          console.log("ℹ️ No in-progress slot for today. Stepper hidden.");
        }
      };

      refresh();
    }, [bookings, params?.id])
  );

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={(e) => {
          handleScrollDirection(e.nativeEvent.contentOffset.y);
        }}
        scrollEventThrottle={16}
      >
        <LinearGradient
          colors={["#F6E8FF", "#FAF5FF"]}
          style={styles.headerBackground}
        >
          <View style={styles.header}>
            <View>
              <Text style={styles.greeting}>
                Hello, {firstName ?? "there"}!
              </Text>
              <Text style={styles.welcome}>Welcome to ShiftBuddy! 👋</Text>
            </View>
            <View style={styles.headerIcons}>
              <TouchableOpacity
                style={styles.profileCircle}
                onPress={handleNotificationPress}
              >
                {hasUnreadNotifications && (
                  <View style={styles.notificationDot} />
                )}
                <Ionicons name="notifications-outline" size={30} color="#000" />
              </TouchableOpacity>
              <TouchableOpacity style={styles.profileCircle}>
                <SOS width={30} height={30} />
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        {stepperVisible &&
          currentStep > 0 &&
          dayjs(selectedDate).format("YYYY-MM-DD") ===
            dayjs().format("YYYY-MM-DD") && (
            <View
              style={{
                backgroundColor: "#EDE7FA",
                borderRadius: s(12),
                marginHorizontal: s(1),
                marginTop: vs(10),
                padding: s(16),
                position: "relative",
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.1,
                shadowRadius: 4,
                elevation: 3,
              }}
            >
              <TouchableOpacity
                style={{
                  position: "absolute",
                  top: s(8),
                  right: s(8),
                  zIndex: 1,
                  borderRadius: 22,
                  borderColor: "#504E4E",
                  borderWidth: 1,
                  backgroundColor: "#fff",
                  width: s(22),
                  height: s(22),
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={async () => {
                  // For now, directly end the journey - you can enhance this later with a confirmation dialog
                  await useJourneyStore.getState().resetJourney();
                  showAlert(
                    "Journey Ended",
                    "Your journey has been ended and all progress has been cleared.",
                    "success"
                  );
                }}
              >
                <Ionicons name="close" size={19} color="#504E4E" />
              </TouchableOpacity>

              {/* <Text
              style={{
                fontSize: ms(16),
                fontWeight: "600",
                color: "#69417E",
                marginBottom: vs(8),
              }}
            >
              Active Journey
            </Text> */}

              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  marginBottom: vs(10),
                }}
              >
                <Image
                  source={require("@/assets/taxi.png")}
                  style={{ width: 29, height: 29, marginRight: s(10) }}
                  resizeMode="contain"
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontFamily: "InterSemiBold",
                      fontSize: ms(15),
                      color: "#000000",
                    }}
                  >
                    Journey Started
                  </Text>
                  <Text
                    style={{
                      fontSize: ms(14),
                      color: "#9F9D9D",
                      marginTop: vs(2),
                    }}
                  >
                    {stepperSlot
                      ? `${stepperSlot.details?.name ?? "Client"} • ${
                          stepperSlot.details?.time ?? "--"
                        }`
                      : "Your trip has begun. Drive safe\nwe're tracking your mileage."}
                  </Text>
                </View>
                <TouchableOpacity
                  style={{
                    marginLeft: "auto",
                    backgroundColor: "#69417E",
                    paddingVertical: vs(6),
                    paddingHorizontal: s(14),
                    borderRadius: s(6),
                    marginTop: vs(5),
                  }}
                  onPress={async () => {
                    // First check if we have an active journey slot ID
                    const activeJourneySlotId = await SecureStore.getItemAsync(
                      "activeJourneySlotId"
                    );

                    if (activeJourneySlotId) {
                      // Navigate to booking details with the active journey slot ID
                      router.push({
                        pathname: "/rawPages/bookingDetails",
                        params: {
                          id: activeJourneySlotId,
                        },
                      });
                      return;
                    }

                    // Fallback to today's bookings if no active journey
                    const todaysBookings = bookings.filter(
                      (booking) => booking.date === today
                    );
                    if (todaysBookings.length > 0) {
                      const firstBooking = todaysBookings[0];
                      router.push({
                        pathname: "/rawPages/bookingDetails",
                        params: {
                          id: firstBooking.id,
                        },
                      });
                    }
                  }}
                >
                  <Text
                    style={{
                      color: "#fff",
                      fontWeight: "600",
                      fontSize: ms(13),
                    }}
                  >
                    Continue
                  </Text>
                </TouchableOpacity>
              </View>

              <JourneyStepper />
              {/* <StepperSlotCard /> */}
            </View>
          )}

        {/* Debug Info - Remove this after debugging
        <View
          style={{
            backgroundColor: "#f0f0f0",
            margin: s(16),
            padding: s(12),
            borderRadius: s(8),
            borderWidth: 1,
            borderColor: "#ddd",
          }}
        >
          <Text style={{ fontWeight: "bold", marginBottom: vs(8) }}>
            Debug Info:
          </Text>
          <Text>Current Step: {currentStep}</Text>
          <Text>Steps Count: {steps.length}</Text>
          <Text>Show Journey: {currentStep > 0 ? "YES" : "NO"}</Text>
          <Text>
            Todays Bookings: {bookings.filter((b) => b.date === today).length}
          </Text>
          {steps.length > 0 && (
            <View style={{ marginTop: vs(8) }}>
              <Text style={{ fontWeight: "bold" }}>Steps:</Text>
              {steps.map((step, index) => (
                <Text key={step._id} style={{ fontSize: 12 }}>
                  {index + 1}. {step.trackName} -{" "}
                  {step.isCompleted ? "✅" : "❌"}
                </Text>
              ))}
            </View>
          )}
        </View> */}

        <View style={styles.attendanceCard}>
          {attendanceLoading ? (
            <Skeleton
              containerStyle={{ marginBottom: vs(2) }}
              isLoading={true}
              boneColor="#E1D9E8"
              highlightColor="#F3EDF7"
              animationType="shiver"
              layout={[{ width: 180, height: 19, borderRadius: 4 }]}
            />
          ) : (
            <>
              {!attendanceStatus.hasLogin && (
                <Text style={styles.attendanceTitle}>Daily Attendance</Text>
              )}
              {attendanceStatus.hasLogin && !attendanceStatus.hasLogout && (
                <Text style={styles.attendanceTitle}>Daily Attendance</Text>
              )}
              {attendanceStatus.hasLogin && attendanceStatus.hasLogout && (
                <Text style={styles.attendanceCompleteTitle}>
                  Successfully Marked Attendance!
                </Text>
              )}
            </>
          )}
          <View style={styles.contentRow}>
            <View style={styles.attendanceText}>
              <Text style={styles.attendanceDescription}>
                Track your workday with ease! Mark your attendance to stay
                organised and ensure accurate records of your shifts.
              </Text>
              <TouchableOpacity
                style={styles.selfieButton}
                onPress={handleUploadSelfie}
              >
                <Text style={styles.selfieButtonText}>Upload Selfie</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.selfieWrapper}>
              <Star style={styles.backgroundSvg} width={128} height={128} />
              {attendanceLoading ? (
                <Skeleton
                  containerStyle={{ zIndex: 1, left: 25 }}
                  isLoading={true}
                  boneColor="#E1D9E8"
                  highlightColor="#F3EDF7"
                  animationType="shiver"
                  layout={[{ width: 103, height: 140, borderRadius: 8 }]}
                />
              ) : attendanceStatus.hasLogin || capturedImage ? (
                <AComplete
                  width={103}
                  height={140}
                  style={styles.foregroundSvg}
                />
              ) : (
                <Selfi
                  width={92.03}
                  height={102}
                  style={styles.foregroundSvg}
                />
              )}
            </View>
          </View>
        </View>

        <View style={styles.whiteBackgroundContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Bookings</Text>
            <TouchableOpacity onPress={toggleCalendar}>
              <Ionicons
                name="calendar-outline"
                size={24}
                color="#050000"
                style={styles.calendarIcon}
              />
            </TouchableOpacity>
          </View>

          <CalendarComponent
            isExpanded={isCalendarExpanded}
            bookings={bookings}
            showMonthYear={true}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            disablePastNavigation
          />

          {isLoading ? (
            <Skeleton
              containerStyle={{
                flex: 1,
                paddingHorizontal: s(16),
                paddingTop: vs(8),
              }}
              isLoading={true}
              boneColor="#E1D9E8"
              highlightColor="#F3EDF7"
              animationType="shiver"
              animationDirection="horizontalLeft"
              layout={[
                // Two booking card placeholders
                ...[1, 2].map(() => ({
                  flexDirection: "row" as const,
                  padding: s(12),
                  borderRadius: ms(16),
                  marginBottom: vs(16),
                  children: [
                    { width: 132, height: 151, borderRadius: 10 },
                    {
                      flex: 1,
                      marginLeft: 12,
                      children: [
                        { width: 140, height: 16 }, // name
                        { width: 120, height: 12, marginTop: 6 }, // gender/age
                        { width: 100, height: 12, marginTop: 10 }, // date
                        { width: 140, height: 12, marginTop: 6 }, // time
                        { width: 90, height: 12, marginTop: 12 }, // location link
                        {
                          flexDirection: "row" as const,
                          marginTop: vs(12),
                          children: [
                            { width: 32, height: 32, borderRadius: 16 },
                            {
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              marginLeft: 16,
                            },
                            {
                              width: 32,
                              height: 32,
                              borderRadius: 16,
                              marginLeft: 16,
                            },
                          ],
                        },
                      ],
                    },
                  ],
                })),
              ]}
            />
          ) : filteredBookings.length > 0 ? (
            filteredBookings.map((booking) => (
              <TouchableOpacity
                key={booking.id}
                style={styles.bookingCard}
                onPress={() => redirectToBookingDetails(booking)} // <-- attach redirect
              >
                <View style={styles.avatarContainer}>
                  {booking.details.avatarUrl?.endsWith('.svg') ? (
                    <SvgUri
                      uri={booking.details.avatarUrl}
                      width="100%"
                      height="100%"
                      onError={() => console.log('SVG failed to load:', booking.details.avatarUrl)}
                    />
                  ) : (
                    <Image
                      source={{ 
                        uri: booking.details.avatarUrl || "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=No+Image" 
                      }}
                      style={styles.avatarImage}
                      defaultSource={{ uri: "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=Loading" }}
                      onError={() => console.log('Image failed to load:', booking.details.avatarUrl)}
                    />
                  )}
                </View>
                <View style={styles.bookingDetails}>
                  <View
                    style={{
                      flexDirection: "column",
                      alignItems: "flex-start",
                      width: "100%",
                    }}
                  >
                    {Boolean(booking.slotStatusLabel) && (
                      <View
                        style={{
                          alignSelf: "flex-end",
                          flexDirection: "row",
                          alignItems: "center",
                          paddingVertical: 4,
                          paddingHorizontal: 10,
                          borderRadius: 999,
                          marginBottom: vs(6),
                          backgroundColor:
                            booking.slotStatusLabel?.toLowerCase().trim() ===
                            "in_progress"
                              ? "rgba(59,130,246,0.12)"
                              : booking.slotStatusLabel
                                  ?.toLowerCase()
                                  .trim() === "completed"
                              ? "rgba(34,197,94,0.12)"
                              : ["cancel", "canceled", "cancelled"].includes(
                                  String(booking.slotStatusLabel)
                                    .toLowerCase()
                                    .trim()
                                )
                              ? "rgba(248, 38, 38, 0.12)"
                              : ["assigned", "scheduled", "pending"].includes(
                                  String(booking.slotStatusLabel)
                                    .toLowerCase()
                                    .trim()
                                )
                              ? "rgba(234,179,8,0.12)"
                              : "rgba(105,65,126,0.12)",
                        }}
                      >
                        <Ionicons
                          name={
                            (booking.slotStatusLabel?.toLowerCase() ===
                            "in_progress"
                              ? "play-circle-outline"
                              : booking.slotStatusLabel?.toLowerCase() ===
                                "completed"
                              ? "checkmark-circle-outline"
                              : booking.slotStatusLabel?.toLowerCase() ===
                                  "cancelled" ||
                                booking.slotStatusLabel?.toLowerCase() ===
                                  "Cancel"
                              ? "close-circle-outline"
                              : ["assigned", "scheduled", "pending"].includes(
                                  String(booking.slotStatusLabel).toLowerCase()
                                )
                              ? "time-outline"
                              : "pricetag-outline") as any
                          }
                          size={14}
                          color={
                            booking.slotStatusLabel?.toLowerCase() ===
                            "in_progress"
                              ? "#2563EB" // blue for in progress
                              : booking.slotStatusLabel?.toLowerCase() ===
                                "completed"
                              ? "#16A34A" // green for completed
                              : booking.slotStatusLabel?.toLowerCase() ===
                                  "cancelled" ||
                                booking.slotStatusLabel?.toLowerCase() ===
                                  "cancel"
                              ? "#DC2626" // red for cancelled
                              : ["assigned", "scheduled", "pending"].includes(
                                  String(booking.slotStatusLabel).toLowerCase()
                                )
                              ? "#A16207"
                              : "#69417E"
                          }
                          style={{ marginRight: 6 }}
                        />
                        <Text
                          style={{
                            fontFamily: "InterMedium",
                            fontSize: ms(12),
                            color:
                              booking.slotStatusLabel?.toLowerCase().trim() ===
                              "in_progress"
                                ? "#2563EB"
                                : booking.slotStatusLabel
                                    ?.toLowerCase()
                                    .trim() === "completed"
                                ? "#16A34A"
                                : ["cancel", "canceled", "cancelled"].includes(
                                    String(booking.slotStatusLabel)
                                      .toLowerCase()
                                      .trim()
                                  )
                                ? "#DC2626"
                                : ["assigned", "scheduled", "pending"].includes(
                                    String(booking.slotStatusLabel)
                                      .toLowerCase()
                                      .trim()
                                  )
                                ? "#A16207"
                                : "#69417E",
                            textTransform: "capitalize",
                          }}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        >
                          {String(booking.slotStatusLabel).replace(/_/g, " ")}
                        </Text>
                      </View>
                    )}
                    <Text
                      style={[styles.name, { flex: 1, marginRight: 8 }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      {booking.details.name}
                    </Text>
                  </View>
                  <Text style={styles.meta}>
                    {booking.details.gender} | {booking.details.age} Years
                  </Text>
                  <View style={styles.metaRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={14}
                      color="#6B7280"
                    />
                    <Text style={styles.metaWithIcon}>
                      {booking.date.split("-").reverse().join("/")}
                    </Text>
                  </View>
                  <View style={styles.metaRow}>
                    <Ionicons name="time-outline" size={14} color="#6B7280" />
                    <Text style={styles.metaWithIcon}>
                      {booking.details.time}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.locationRow}
                    onPress={() => openInMaps(booking.details.location)}
                  >
                    <Ionicons
                      name="location-outline"
                      size={14}
                      color="#69417E"
                    />
                    <Text style={styles.locationLink}>See Location</Text>
                  </TouchableOpacity>
                  <View style={styles.actions}>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openPhoneDialer(booking.details.phone)}
                    >
                      <Ionicons name="call-outline" size={18} color="#69417E" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => openEmail(booking.details.email)}
                    >
                      <Ionicons name="mail-outline" size={18} color="#69417E" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionButton}
                      onPress={() => redirectToBookingDetails(booking)} // also allow from here
                    >
                      <Ionicons name="open-outline" size={18} color="#69417E" />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.noBookingsContainer}>
              <Ionicons name="calendar-outline" size={50} color="#6B7280" />
              <Text style={styles.noBookingsText}>Nothing to see here</Text>
              <Text style={styles.noBookingsSubText}>
                You have no bookings at the moment.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <BeautifulAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={hideAlert}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9F5FC",
  },
  headerBackground: {
    paddingHorizontal: s(15),
    paddingTop: vs(10),
    borderBottomLeftRadius: ms(24),
    borderBottomRightRadius: ms(24),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: vs(25),
    marginBottom: vs(25),
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: ms(12),
  },
  notificationDot: {
    position: "absolute",
    right: 9,
    top: "40%",
    width: 9,
    height: 9,
    backgroundColor: "#69417E",
    borderRadius: 4.5,
    zIndex: 1,
    transform: [{ translateY: -5 }],
  },
  profileCircle: {
    backgroundColor: "#fff",
    padding: ms(8),
    borderRadius: ms(20),
    position: "relative",
  },
  greeting: {
    fontFamily: "InterBold",
    fontSize: ms(20),
    color: "#000",
  },
  welcome: {
    fontFamily: "InterRegular",
    fontSize: ms(14),
    color: "#6B7280",
    marginTop: vs(2),
  },
  attendanceCard: {
    backgroundColor: "#FFF",
    borderRadius: ms(30),
    borderBottomEndRadius: 0,
    borderBottomLeftRadius: 0,
    padding: ms(16),
    marginTop: vs(2),
    marginHorizontal: s(2),
  },
  contentRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  attendanceText: {
    flex: 1,
    paddingRight: s(10),
  },
  attendanceTitle: {
    fontFamily: "InterVariable",
    fontSize: ms(16),
    fontWeight: "700",
    lineHeight: ms(19),
    marginBottom: vs(2),
    width: "100%",
    flexShrink: 1,
  },
  attendanceCompleteTitle: {
    fontFamily: "InterVariable",
    fontSize: ms(16),
    fontWeight: "700",
    lineHeight: ms(19),
    marginBottom: vs(8),
    width: "100%",
    flexShrink: 1,
  },
  attendanceDescription: {
    fontFamily: "InterVariable",
    width: "130%",
    fontSize: ms(14),
    color: "#6B7280",
    marginBottom: vs(16),
  },
  selfieButton: {
    backgroundColor: "#F5D2BD",
    borderRadius: ms(8),
    paddingVertical: vs(8),
    paddingHorizontal: s(12),
    alignSelf: "flex-start",
  },
  selfieButtonText: {
    fontFamily: "InterMedium",
    fontSize: ms(13),
    color: "#000",
  },
  selfieWrapper: {
    position: "relative",
    width: s(140),
    height: vs(130),
    justifyContent: "center",
    alignItems: "center",
  },
  backgroundSvg: {
    position: "absolute",
    top: 0,
    left: 25,
  },
  foregroundSvg: {
    zIndex: 1,
    left: 25,
  },
  whiteBackgroundContainer: {
    flex: 1,
    backgroundColor: "#FFF",
    paddingTop: vs(20),
    marginTop: vs(1),
    paddingBottom: vs(10),
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: s(15),
    marginBottom: vs(10),
  },
  sectionTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    color: "#000",
  },
  calendarIcon: {
    padding: ms(5),
  },
  bookingCard: {
    flexDirection: "row",
    backgroundColor: "rgba(241, 230, 255, 0.3)",
    borderRadius: ms(16),
    padding: ms(12),
    marginBottom: vs(16),
    marginTop: vs(10),
    marginHorizontal: s(15),
    alignItems: "center",
    gap: ms(12),
    elevation: 0,
    shadowColor: "transparent",
    borderWidth: 0,
    borderColor: "rgba(209, 208, 207, 0.9)",
  },
  avatarContainer: {
    width: s(132),
    height: vs(151),
    borderRadius: ms(10),
    overflow: "hidden",
    backgroundColor: "#FFF",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  bookingDetails: {
    flex: 1,
    paddingTop: vs(2),
  },
  name: {
    fontFamily: "InterSemiBold",
    fontSize: ms(16),
    color: "#111827",
  },
  meta: {
    fontFamily: "InterRegular",
    fontSize: ms(13),
    color: "#6B7280",
    marginBottom: vs(8),
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: vs(6),
    gap: ms(6),
  },
  metaWithIcon: {
    fontFamily: "InterRegular",
    fontSize: ms(13),
    color: "#6B7280",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: vs(12),
    gap: ms(6),
  },
  locationLink: {
    fontFamily: "InterMedium",
    fontSize: ms(13),
    color: "#69417E",
  },
  actions: {
    flexDirection: "row",
    gap: ms(16),
    marginTop: vs(4),
  },
  actionButton: {
    padding: ms(8),
    borderRadius: ms(20),
    backgroundColor: "rgba(105, 65, 126, 0.1)",
  },
  noBookingsContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: vs(50),
    transform: [{ translateY: -vs(30) }], // smooth upward shift
  },
  noBookingsText: {
    fontFamily: "InterSemiBold",
    fontSize: ms(16),
    color: "#6B7280",
    marginTop: vs(12),
  },
  noBookingsSubText: {
    fontFamily: "InterRegular",
    fontSize: ms(14),
    color: "#6B7280",
    marginTop: vs(4),
    textAlign: "center",
    paddingHorizontal: s(20),
  },
});

export default Home;
