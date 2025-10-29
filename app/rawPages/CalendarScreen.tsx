/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
import { getCarrierSlots } from "@/api/client";
import NOB from "@/assets/Nobookings.svg";
import BeautifulAlert from "@/components/BeautifulAlert";
import CalendarComponent from "@/components/CalendarComponent";
import { ms, s, vs } from "@/utils/scale";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Image,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SvgUri } from "react-native-svg";
import Skeleton from "react-native-reanimated-skeleton";

// Utility function to calculate age from date of birth
const calculateAge = (dob: string): number => {
  return dayjs().diff(dayjs(dob), "year");
};

const bookingCardStyles = [
  {
    backgroundColor: "rgba(255, 243, 239, 1)",
    borderColor: "#F2C7AC",
  },
  {
    backgroundColor: "#E9F0FF",
    borderColor: "#A9C5F2",
  },
  {
    backgroundColor: "#F9F0FF",
    borderColor: "#D5C4F7",
  },
];

const generateTimeSlots = () => {
  const slots = [];
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  for (let i = 0; i < 48; i++) {
    let timeLabel = date.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    // Replace non-breaking space (U+202F) with normal space
    timeLabel = timeLabel.replace(/\u202F/g, " ").toUpperCase();
    slots.push(timeLabel);

    date.setMinutes(date.getMinutes() + 30);
  }
  return slots;
};

const CalendarScreen = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [bookings, setBookings] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const onSlotLayout = (event: any) => {
    slotHeightRef.current = event.nativeEvent.layout.height;
  };
  const scrolledDateKeys = useRef<Set<string>>(new Set());
  const scrollRef = useRef<ScrollView>(null);
  const slotHeightRef = useRef(90);
  const [initialScrollIndex, setInitialScrollIndex] = useState<number | null>(
    null
  );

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

  const formattedDayLabel = selectedDate.toLocaleDateString("en-US", {
    weekday: "long",
    day: "numeric",
  });

  const selectedDateString = `${selectedDate.getFullYear()}-${String(
    selectedDate.getMonth() + 1
  ).padStart(2, "0")}-${String(selectedDate.getDate()).padStart(2, "0")}`;

  const fetchBookings = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setIsLoading(true);
    }
    try {
      const startOfMonth = dayjs()
        .subtract(3, "month")
        .startOf("month")
        .format("YYYY-MM-DD");
      const endOfMonth = dayjs()
        .endOf("month")
        .add(2, "month")
        .format("YYYY-MM-DD");

      const response = await getCarrierSlots({
        startDate: startOfMonth,
        endDate: endOfMonth,
        page: 1,
        limit: 100,
        slotView: "list",
        sortBy: "createdAt",
        sortOrder: "desc",
      });

      const mappedBookings = (response?.data || []).map((slot: any) => ({
        id: slot._id,
        date: dayjs(slot.startDate).format("YYYY-MM-DD"),
        slotStatusLabel: slot.slotStatusLabel,
        details: {
          name: slot.clientName || "Unknown Client",
          gender: slot.clientGender || "Unknown",
          age: slot.clientdDob ? calculateAge(slot.clientdDob) : "N/A",
          time: `${slot.startTime} - ${slot.endTime}`,
          avatarUrl:
            slot.clientProfileImage || "https://via.placeholder.com/132x151",
          location: {
            address: slot.clientAddress?.street || "Location not available",
            coordinates: slot.clientAddress?.coordinates || "",
            placeId: slot.clientAddress?.placeId || "",
          },
          phone: slot.clientPhone || "Phone not available",
          email: slot.email || "Email not available",
        },
      }));

      setBookings(mappedBookings);
    } catch (error) {
      console.error("Failed to fetch carrier slots:", error);
      showAlert(
        "Error",
        "Failed to load bookings. Please try again later.",
        "error"
      );
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, []);

  const filteredBookings = bookings.filter(
    (b) => b.date === selectedDateString
  );

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [])
  );

  useEffect(() => {
    if (filteredBookings.length > 0) {
      const firstTime = filteredBookings[0].details.time.split("-")[0].trim();
      const [time, meridiem] = firstTime.split(" ");
      const [hour, minute] = time.split(":").map(Number);

      const totalMinutes =
        (meridiem === "PM" && hour !== 12
          ? hour + 12
          : meridiem === "AM" && hour === 12
          ? 0
          : hour) *
          60 +
        minute;

      const index = Math.floor(totalMinutes / 30); // 30-min slots
      setInitialScrollIndex(index);
    } else {
      setInitialScrollIndex(null);
    }
  }, [selectedDate]);

  useEffect(() => {
    if (initialScrollIndex !== null && scrollRef.current) {
      const offsetY = initialScrollIndex * slotHeightRef.current - -190;
      // setTimeout(() => {
      //   scrollRef.current?.scrollTo({ y: offsetY, animated: true });
      // }, 300);
      setTimeout(() => {
        scrollRef.current?.scrollTo({
          y: offsetY > 0 ? offsetY : 0, // avoid negative scroll
          animated: true,
        });
      }, 300);
    }
  }, [initialScrollIndex]);

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/home/homePage")}
        >
          <Ionicons name="arrow-back" size={s(24)} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Calender</Text>
      </View>

      <View style={styles.calendarWithBooking}>
        <LinearGradient
          colors={["#F6E8FF", "#FAF5FF"]}
          style={styles.calendarGradientWrapper}
        >
          <CalendarComponent
            isExpanded={false}
            bookings={bookings}
            showMonthYear={true}
            onDateChange={(date: Date) => setSelectedDate(date)}
            selectedDate={selectedDate}
            withBackgroundColor={false}
          />
        </LinearGradient>

        <View style={styles.calendarSeam} />

        <View style={styles.bookingContainer}>
          <View style={styles.dateTitleContainer}>
            <Text style={styles.dayLabel}>{formattedDayLabel}</Text>
            <Text style={styles.bookingCount}>
              {filteredBookings.length} Booking
              {filteredBookings.length !== 1 ? "s" : ""}
            </Text>
          </View>

          {isLoading ? (
            <ScrollView 
              contentContainerStyle={{ paddingBottom: vs(100) }}
              showsVerticalScrollIndicator={false}
              style={{ paddingHorizontal: s(16), paddingTop: vs(20) }}
            >
              {generateTimeSlots().slice(0, 12).map((slot, i) => {
                const [time, meridiem] = slot.split(" ");
                const hasBooking = [1, 3, 7, 9].includes(i);
                const isDoubleHeight = [3, 9].includes(i);
                
                return (
                  <View key={i} style={[styles.timeline, isDoubleHeight && styles.doubleHeightTimeline]}>
                    <View style={styles.timeColumn}>
                      <Skeleton
                        containerStyle={{ alignItems: "center" }}
                        isLoading={true}
                        boneColor="#F0F0F0"
                        highlightColor="#FFFFFF"
                        animationType="shiver"
                        layout={[
                          { width: 35, height: 13, marginBottom: 2, borderRadius: 4 },
                          { width: 20, height: 10, borderRadius: 3 },
                        ]}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={styles.horizontalLine} />
                      {hasBooking ? (
                        <Skeleton
                          containerStyle={{
                            backgroundColor: bookingCardStyles[(i % 3)].backgroundColor,
                            borderRadius: ms(40),
                            padding: s(12),
                            marginBottom: vs(10),
                            ...(isDoubleHeight && { minHeight: vs(80), paddingVertical: vs(20) }),
                          }}
                          isLoading={true}
                          boneColor="rgba(255,255,255,0.3)"
                          highlightColor="rgba(255,255,255,0.7)"
                          animationType="pulse"
                          animationDirection="horizontalRight"
                          layout={[
                            {
                              flexDirection: "row" as const,
                              alignItems: "center",
                              children: [
                                { width: 43, height: 43, borderRadius: 28, marginRight: 8 },
                                {
                                  flex: 1,
                                  children: [
                                    { width: `${60 + (i % 3) * 10}%`, height: 16, marginBottom: 6, borderRadius: 8 },
                                    { width: `${40 + (i % 4) * 8}%`, height: 12, borderRadius: 6 },
                                  ],
                                },
                              ],
                            },
                          ]}
                        />
                      ) : (
                        <View style={[styles.noBookingSlot, { opacity: 0.3 }]} />
                      )}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <ScrollView
              ref={scrollRef}
              contentContainerStyle={{ paddingBottom: vs(100) }}
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => {
                    setSelectedDate(new Date());
                    fetchBookings(true);
                  }}
                  colors={["#69417E"]}
                  tintColor="#69417E"
                />
              }
            >
              {generateTimeSlots().map((slot, index) => {
                const [time, meridiem] = slot.split(" ");
                const [slotHour, slotMinute] = time.split(":").map(Number);
                const slotDate = new Date();
                slotDate.setHours(
                  meridiem === "PM" && slotHour !== 12
                    ? slotHour + 12
                    : meridiem === "AM" && slotHour === 12
                    ? 0
                    : slotHour,
                  slotMinute,
                  0,
                  0
                );

                const matchedBookings = filteredBookings.filter((b) => {
                  const [bookingStart, bookingEnd] = b.details.time.split("-").map((t: string) => t.trim());
                  
                  // Parse start time
                  const [startTime, startMeridiem] = bookingStart.split(" ");
                  const [startHour, startMinute] = startTime.split(":").map(Number);
                  const bookingStartDate = new Date();
                  bookingStartDate.setHours(
                    startMeridiem === "PM" && startHour !== 12
                      ? startHour + 12
                      : startMeridiem === "AM" && startHour === 12
                      ? 0
                      : startHour,
                    startMinute,
                    0,
                    0
                  );
                  
                  // Parse end time
                  const [endTime, endMeridiem] = bookingEnd.split(" ");
                  const [endHour, endMinute] = endTime.split(":").map(Number);
                  const bookingEndDate = new Date();
                  bookingEndDate.setHours(
                    endMeridiem === "PM" && endHour !== 12
                      ? endHour + 12
                      : endMeridiem === "AM" && endHour === 12
                      ? 0
                      : endHour,
                    endMinute,
                    0,
                    0
                  );

                  // Only show booking in first slot for 1-hour bookings
                  const isOneHourBooking = (bookingEndDate.getTime() - bookingStartDate.getTime()) === 60 * 60 * 1000;
                  if (isOneHourBooking) {
                    return slotDate.getTime() === bookingStartDate.getTime();
                  }
                  
                  // For other durations, check if slot time falls within booking time range
                  return slotDate >= bookingStartDate && slotDate < bookingEndDate;
                });

                // Check if this slot should be skipped (second slot of 1-hour booking)
                const shouldSkipSlot = filteredBookings.some((b) => {
                  const [bookingStart, bookingEnd] = b.details.time.split("-").map((t: string) => t.trim());
                  const [startTime, startMeridiem] = bookingStart.split(" ");
                  const [startHour, startMinute] = startTime.split(":").map(Number);
                  const bookingStartDate = new Date();
                  bookingStartDate.setHours(
                    startMeridiem === "PM" && startHour !== 12 ? startHour + 12 : startMeridiem === "AM" && startHour === 12 ? 0 : startHour,
                    startMinute, 0, 0
                  );
                  
                  const [endTime, endMeridiem] = bookingEnd.split(" ");
                  const [endHour, endMinute] = endTime.split(":").map(Number);
                  const bookingEndDate = new Date();
                  bookingEndDate.setHours(
                    endMeridiem === "PM" && endHour !== 12 ? endHour + 12 : endMeridiem === "AM" && endHour === 12 ? 0 : endHour,
                    endMinute, 0, 0
                  );

                  const isOneHourBooking = (bookingEndDate.getTime() - bookingStartDate.getTime()) === 60 * 60 * 1000;
                  const secondSlotTime = new Date(bookingStartDate.getTime() + 30 * 60 * 1000);
                  return isOneHourBooking && slotDate.getTime() === secondSlotTime.getTime();
                });

                if (shouldSkipSlot) return null;

                // Check if this booking is 1-hour to apply double height
                const isOneHourSlot = matchedBookings.some((b) => {
                  const [bookingStart, bookingEnd] = b.details.time.split("-").map((t: string) => t.trim());
                  const [startTime, startMeridiem] = bookingStart.split(" ");
                  const [startHour, startMinute] = startTime.split(":").map(Number);
                  const bookingStartDate = new Date();
                  bookingStartDate.setHours(
                    startMeridiem === "PM" && startHour !== 12 ? startHour + 12 : startMeridiem === "AM" && startHour === 12 ? 0 : startHour,
                    startMinute, 0, 0
                  );
                  
                  const [endTime, endMeridiem] = bookingEnd.split(" ");
                  const [endHour, endMinute] = endTime.split(":").map(Number);
                  const bookingEndDate = new Date();
                  bookingEndDate.setHours(
                    endMeridiem === "PM" && endHour !== 12 ? endHour + 12 : endMeridiem === "AM" && endHour === 12 ? 0 : endHour,
                    endMinute, 0, 0
                  );

                  return (bookingEndDate.getTime() - bookingStartDate.getTime()) === 60 * 60 * 1000;
                });

                return (
                  <View
                    key={index}
                    style={[styles.timeline, isOneHourSlot && styles.doubleHeightTimeline]}
                    onLayout={
                      index === 0
                        ? (e) => {
                            slotHeightRef.current = e.nativeEvent.layout.height;
                          }
                        : undefined
                    }
                  >
                    <View style={styles.timeColumn}>
                      <Text style={styles.timeHour}>{time}</Text>
                      <Text style={styles.timePeriod}>{meridiem}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.horizontalLine} />
                      {matchedBookings.length > 0 ? (
                        matchedBookings.map((booking, i) => (
                          <TouchableOpacity
                            key={booking.id}
                            style={[
                              styles.bookingCard,
                              bookingCardStyles[i % 3],
                              isOneHourSlot && styles.doubleHeightBookingCard,
                            ]}
                            onPress={() => router.push(`/rawPages/bookingDetails?id=${booking.id}&slotStatusLabel=${booking.slotStatusLabel}`)}
                            activeOpacity={0.8}
                          >
                            {booking.details.avatarUrl?.endsWith('.svg') ? (
                              <SvgUri
                                uri={booking.details.avatarUrl}
                                width={s(43)}
                                height={s(43)}
                                style={{
                                  borderRadius: s(28),
                                  borderWidth: 1,
                                  borderColor: "#E5E7EB",
                                  marginRight: s(8),
                                }}
                                onError={() => console.log('SVG failed to load:', booking.details.avatarUrl)}
                              />
                            ) : (
                              <Image
                                source={{ 
                                  uri: booking.details.avatarUrl || "https://via.placeholder.com/43x43/E5E7EB/9CA3AF?text=Profile" 
                                }}
                                style={{
                                  width: s(43),
                                  height: s(43),
                                  borderRadius: s(28),
                                  borderWidth: 1,
                                  borderColor: "#E5E7EB",
                                  marginRight: s(8),
                                }}
                                defaultSource={{ uri: "https://via.placeholder.com/43x43/E5E7EB/9CA3AF?text=Loading" }}
                                onError={() => console.log('Image failed to load:', booking.details.avatarUrl)}
                              />
                            )}
                            <View>
                              <Text style={styles.bookingName}>
                                {booking.details.name}
                              </Text>
                              <View
                                style={{
                                  flexDirection: "row",
                                  alignItems: "center",
                                  marginTop: vs(2),
                                }}
                              >
                                <Ionicons
                                  name="time-outline"
                                  size={12}
                                  color="#6B7280"
                                  style={{ marginLeft: s(8) }}
                                />
                                <Text style={styles.timeText}>
                                  {" "}
                                  {booking.details.time}
                                </Text>
                              </View>
                            </View>
                          </TouchableOpacity>
                        ))
                      ) : (
                        <View style={styles.noBookingSlot}>
                          <NOB width={300} height={300} />
                        </View>
                      )}
                    </View>
                  </View>
                );
              }).filter(Boolean)}
            </ScrollView>
          )}
        </View>
      </View>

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

export default CalendarScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: s(16),
    gap: s(87),
    marginTop: vs(25),
    marginBottom: vs(1),
  },
  headerTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    fontWeight: "600",
  },
  backButton: {
    width: s(34),
    height: s(34),
    borderRadius: s(22),
    backgroundColor: "#fafcff",
    borderColor: "#ccc",
    borderWidth: 0.3,
    justifyContent: "center",
    alignItems: "center",
  },
  calendarWithBooking: {
    position: "relative",
  },
  calendarGradientWrapper: {
    borderBottomLeftRadius: ms(20),
    borderBottomRightRadius: ms(20),
    overflow: "hidden",
    paddingBottom: vs(15),
  },
  calendarSeam: {
    height: vs(22),
    width: "85%",
    backgroundColor: "rgba(255, 255, 255, 0.5)",
    alignSelf: "center",
    position: "absolute",
    borderTopLeftRadius: ms(90),
    borderTopRightRadius: ms(90),
    marginTop: vs(104),
    zIndex: 3,
  },
  bookingContainer: {
    marginTop: -vs(25),
    backgroundColor: "#FFF",
    borderTopLeftRadius: ms(45),
    borderTopRightRadius: ms(45),
    paddingTop: vs(20),
  },
  dateTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: s(16),
    marginBottom: vs(10),
  },
  dayLabel: {
    fontSize: ms(14),
    fontWeight: "600",
  },
  bookingCount: {
    fontSize: ms(13),
    color: "#69417E",
    fontWeight: "500",
  },
  timeline: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: vs(16),
    paddingHorizontal: s(16),
    minHeight: vs(65),
  },
  doubleHeightTimeline: {
    minHeight: vs(130),
    marginBottom: vs(32),
  },
  timeColumn: {
    width: s(60),
    alignItems: "center",
    marginTop: vs(4),
    position: "relative",
  },
  timeHour: {
    fontSize: ms(13),
    fontWeight: "600",
    color: "#000",
  },
  timePeriod: {
    fontSize: ms(10),
    color: "#6B7280",
  },
  verticalLine: {
    width: 1,
    height: "100%",
    backgroundColor: "#E5E7EB",
    position: "absolute",
    top: vs(24),
  },
  horizontalLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E5E7EB",
    borderWidth: 0.3,
    borderColor: "#D1D5DB",
    marginLeft: s(10),
    marginTop: vs(8),
    marginBottom: vs(50),
  },

  bookingCard: {
    flexDirection: "row",
    padding: s(12),
    borderRadius: ms(40),
    // borderWidth: 1,
    marginBottom: vs(10),
    alignItems: "center",
  },
  doubleHeightBookingCard: {
    minHeight: vs(80),
    paddingVertical: vs(20),
  },
  bookingName: {
    marginLeft: s(8),
    fontSize: ms(16),
    fontFamily: "InterMedium",
    color: "#000",
  },
  timeText: {
    // marginLeft: s(8),
    fontSize: ms(14),
    color: "#6B7280",
  },
  noBookingSlot: {
    height: vs(50),
    justifyContent: "center",
    alignItems: "center",
    // borderStyle: "dashed",
    // borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: ms(12),
    marginBottom: vs(35),
    marginRight: s(16),
  },
});
