import { getCarrierSlots } from "@/api/client";
import BeautifulAlert from "@/components/BeautifulAlert";
import CalendarComponent from "@/components/CalendarComponent";
import { ms, s, vs } from "@/utils/scale";
import { Ionicons } from "@expo/vector-icons";
import dayjs from "dayjs";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  Clipboard,
  FlatList,
  Image,
  Linking,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SvgUri } from "react-native-svg";
import Skeleton from "react-native-reanimated-skeleton";
import { SafeAreaView } from "react-native-safe-area-context";

// Utility function to calculate age from date of birth
const calculateAge = (dob: string): number => {
  return dayjs().diff(dayjs(dob), "year");
};

interface BookingItem {
  id: string;
  date: string;
  slotStatusLabel?: string;
  details: {
    name: string;
    gender: string;
    age: number | string;
    time: string;
    avatarUrl: string;
    location: {
      address: string;
      locationUrl: string;
    };
    phone: string;
    email: string;
  };
}

const BookingScreen = () => {
  const [selectedTab, setSelectedTab] = useState("All");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showFullCalendar, setShowFullCalendar] = useState(false);
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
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
            locationUrl: slot.clientAddress?.locationUrl || "",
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
    }
  }, []);

  // Filter bookings based on selected tab and date
  const getFilteredBookings = () => {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const selectedDateStr = dayjs(selectedDate).format("YYYY-MM-DD");

    // console.log("Debug - Selected Date:", selectedDate);
    // console.log("Debug - Selected Date String:", selectedDateStr);
    // console.log("Debug - All bookings:", bookings.map(b => ({ id: b.id, date: b.date, name: b.details.name })));

    let filtered = bookings;

    // First filter by date if a specific date is selected
    filtered = filtered.filter((booking) => booking.date === selectedDateStr);

    // console.log(
    //   "Debug - Filtered by date:",
    //   filtered.map((b) => ({ id: b.id, date: b.date, name: b.details.name }))
    // );

    // Then apply tab filtering
    switch (selectedTab) {
      case "Upcoming":
        filtered = filtered.filter((booking) => booking.date >= today);
        break;
      case "Past":
        filtered = filtered.filter((booking) => booking.date < today);
        break;
      default:
        // "All" - no additional filtering needed
        break;
    }

    return filtered;
  };

  const handleLocationPress = (coordinates: string, address: string) => {
    const [lat, lng] = coordinates.split(",");
    const url = Platform.select({
      ios: `maps:0,0?q=${lat},${lng}`,
      android: `geo:0,0?q=${lat},${lng}(${address})`,
    });

    if (url) {
      Linking.openURL(url).catch(() => {
        showAlert("Error", "Unable to open maps", "error");
      });
    }
  };

  const handlePhonePress = (phone: string) => {
    Linking.openURL(`tel:${phone}`).catch(() => {
      showAlert("Error", "Unable to make phone call", "error");
    });
  };

  const handleEmailPress = (email: string) => {
    Linking.openURL(`mailto:${email}`).catch(() => {
      showAlert("Error", "Unable to send email", "error");
    });
  };

  // Sanitize phone number to remove non-digit characters except '+'
  const sanitizePhoneNumber = (phoneNumber: string): string => {
    return phoneNumber.replace(/[^+\d]/g, "");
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

  const openPhoneDialer = async (phoneNumber: string) => {
    try {
      const sanitizedPhoneNumber = sanitizePhoneNumber(phoneNumber);
      const phoneUrl = `tel:${sanitizedPhoneNumber}`;
      const supported = await Linking.canOpenURL(phoneUrl);

      if (supported) {
        await Linking.openURL(phoneUrl);
      } else {
        Clipboard.setString(sanitizedPhoneNumber);
        showAlert(
          "Phone Dialer Unavailable",
          `The phone number ${sanitizedPhoneNumber} has been copied to your clipboard.`,
          "warning"
        );
      }
    } catch {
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
    try {
      const supported = await Linking.canOpenURL(mailtoUrl);
      if (supported) {
        await Linking.openURL(mailtoUrl);
      } else {
        Clipboard.setString(email);
        showAlert(
          "No Email App",
          `Email ${email} copied to clipboard.`,
          "warning"
        );
      }
    } catch {
      Clipboard.setString(email);
      showAlert("Error", `Email ${email} copied to clipboard.`, "error");
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchBookings();
    }, [])
  );

  const toggleCalendar = () => {
    setShowFullCalendar(!showFullCalendar);
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "in_progress":
        return "rgba(59,130,246,0.12)";
      case "completed":
        return "rgba(34,197,94,0.12)";
      case "cancel":
      case "canceled":
      case "cancelled":
        return "rgba(248, 38, 38, 0.12)";
      case "assigned":
      case "scheduled":
      case "pending":
        return "rgba(234,179,8,0.12)";
      default:
        return "rgba(105,65,126,0.12)";
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "in_progress":
        return "#2563EB";
      case "completed":
        return "#16A34A";
      case "cancel":
      case "canceled":
      case "cancelled":
        return "#DC2626";
      case "assigned":
      case "scheduled":
      case "pending":
        return "#A16207";
      default:
        return "#69417E";
    }
  };

  const renderBookingItem = ({ item }: { item: BookingItem }) => {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const isPast = item.date < today;

    return (
      <TouchableOpacity
        style={[styles.bookingCard, isPast && styles.disabledCard]}
        onPress={() =>
          router.push({
            pathname: "/rawPages/bookingDetails",
            params: {
              id: item.id,
              slotStatusLabel: item.slotStatusLabel,
            },
          })
        }
      >
        <View style={styles.avatarContainer}>
          {item.details.avatarUrl?.endsWith('.svg') ? (
            <SvgUri
              uri={item.details.avatarUrl}
              width="100%"
              height="100%"
              style={[isPast && { opacity: 0.4 }]}
              onError={() => console.log('SVG failed to load:', item.details.avatarUrl)}
            />
          ) : (
            <Image
              source={{ 
                uri: item.details.avatarUrl || "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=No+Image" 
              }}
              style={[styles.avatarImage, isPast && { opacity: 0.4 }]}
              defaultSource={{ uri: "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=Loading" }}
              onError={() => console.log('Image failed to load:', item.details.avatarUrl)}
            />
          )}
        </View>

        <View style={styles.bookingDetails}>
          {item.slotStatusLabel && (
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: getStatusColor(item.slotStatusLabel) },
              ]}
            >
              <Ionicons
                name={
                  item.slotStatusLabel?.toLowerCase() === "in_progress"
                    ? "play-circle-outline"
                    : item.slotStatusLabel?.toLowerCase() === "completed"
                    ? "checkmark-circle-outline"
                    : ["cancel", "canceled", "cancelled"].includes(
                        item.slotStatusLabel?.toLowerCase()
                      )
                    ? "close-circle-outline"
                    : ["assigned", "scheduled", "pending"].includes(
                        item.slotStatusLabel?.toLowerCase()
                      )
                    ? "time-outline"
                    : "pricetag-outline"
                }
                size={12}
                color={getStatusTextColor(item.slotStatusLabel)}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: getStatusTextColor(item.slotStatusLabel) },
                ]}
              >
                {item.slotStatusLabel.replace(/_/g, " ")}
              </Text>
            </View>
          )}
          <Text
            style={[styles.name, isPast && styles.disabledText]}
            numberOfLines={1}
          >
            {item.details.name}
          </Text>
          <Text style={[styles.meta, isPast && styles.disabledText]}>
            {item.details.gender} | {item.details.age} Years
          </Text>
          <View style={styles.metaRow}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={isPast ? "#9CA3AF" : "#6B7280"}
            />
            <Text style={[styles.metaWithIcon, isPast && styles.disabledText]}>
              {item.date.split("-").reverse().join("/")}
            </Text>
          </View>
          <View style={styles.metaRow}>
            <Ionicons
              name="time-outline"
              size={14}
              color={isPast ? "#9CA3AF" : "#6B7280"}
            />
            <Text style={[styles.metaWithIcon, isPast && styles.disabledText]}>
              {item.details.time}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.locationRow}
            onPress={() => openInMaps(item.details.location)}
          >
            <Ionicons
              name="location-outline"
              size={14}
              color={isPast ? "#9CA3AF" : "#69417E"}
            />
            <Text style={[styles.locationLink, isPast && styles.disabledText]}>
              See Location
            </Text>
          </TouchableOpacity>

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => openPhoneDialer(item.details.phone)}
            >
              <Ionicons
                name="call-outline"
                size={18}
                color={isPast ? "#B0B0B0" : "#69417E"}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => openEmail(item.details.email)}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={isPast ? "#B0B0B0" : "#69417E"}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() =>
                router.push({
                  pathname: "/rawPages/bookingDetails",
                  params: {
                    id: item.id,
                    slotStatusLabel: item.slotStatusLabel,
                  },
                })
              }
            >
              <Ionicons
                name="open-outline"
                size={18}
                color={isPast ? "#B0B0B0" : "#69417E"}
              />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom", "left", "right"]}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/rawPages/Profile")}
        >
          <Ionicons name="arrow-back" size={ms(22)} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Bookings</Text>
      </View>
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, selectedTab === "All" && styles.activeTab]}
          onPress={() => setSelectedTab("All")}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "All" && styles.activeTabText,
            ]}
          >
            All
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === "Upcoming" && styles.activeTab]}
          onPress={() => setSelectedTab("Upcoming")}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "Upcoming" && styles.activeTabText,
            ]}
          >
            Upcoming
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, selectedTab === "Past" && styles.activeTab]}
          onPress={() => setSelectedTab("Past")}
        >
          <Text
            style={[
              styles.tabText,
              selectedTab === "Past" && styles.activeTabText,
            ]}
          >
            Past
          </Text>
        </TouchableOpacity>
      </View>

      {/* Calendar Section */}
      <View style={styles.calendarSection}>
        <Text style={styles.calendarTitle}>Bookings</Text>
        <TouchableOpacity
          style={styles.calendarButton}
          onPress={toggleCalendar}
        >
          <Ionicons name="calendar-outline" size={20} color="#000" />
        </TouchableOpacity>
      </View>

      <CalendarComponent
        isExpanded={showFullCalendar}
        bookings={bookings}
        showMonthYear={true}
        selectedDate={selectedDate}
        onDateChange={(date: Date) => {
          setSelectedDate(date);
          // Scroll to top when date changes to show the updated list
          setTimeout(() => {
            // This will trigger a re-render with filtered bookings
          }, 100);
        }}
        disablePastNavigation={selectedTab === "Upcoming"}
        disableFutureNavigation={selectedTab === "Past"}
      />

      {isLoading ? (
        <View style={styles.list}>
          {[1, 2, 3].map((i) => (
            <Skeleton
              key={i}
              containerStyle={{
                marginBottom: vs(16),
                marginHorizontal: s(10),
              }}
              isLoading={true}
              boneColor="#E1D9E8"
              highlightColor="#F3EDF7"
              animationType="shiver"
              layout={[
                {
                  flexDirection: "row" as const,
                  padding: s(12),
                  borderRadius: ms(16),
                  children: [
                    { width: 132, height: 151, borderRadius: 10 },
                    {
                      flex: 1,
                      marginLeft: 12,
                      children: [
                        { width: 140, height: 16 },
                        { width: 120, height: 12, marginTop: 6 },
                        { width: 100, height: 12, marginTop: 10 },
                        { width: 140, height: 12, marginTop: 6 },
                        { width: 90, height: 12, marginTop: 12 },
                      ],
                    },
                  ],
                },
              ]}
            />
          ))}
        </View>
      ) : getFilteredBookings().length > 0 ? (
        <FlatList
          data={getFilteredBookings()}
          renderItem={renderBookingItem}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          removeClippedSubviews={false}
          scrollEnabled={true}
          bounces={true}
          overScrollMode="always"
        />
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="calendar-outline" size={50} color="#6B7280" />
          <Text style={styles.emptyStateText}>No bookings found</Text>
          <Text style={styles.emptyStateSubtext}>
            {selectedTab === "All"
              ? "You have no bookings at the moment."
              : selectedTab === "Upcoming"
              ? "You have no upcoming bookings."
              : "You have no past bookings."}
          </Text>
        </View>
      )}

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
    backgroundColor: "#fff",
    paddingBottom: -vs(3), // Increased bottom padding to container
    marginBottom: vs(2), // Added bottom margin for extra space
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: s(16),
    gap: s(61),
    marginTop: vs(18),
  },
  backButton: {
    width: s(34),
    height: s(34),
    borderRadius: s(22),
    backgroundColor: "rgba(243, 243, 243, 1)",
    borderColor: "#ccc",
    borderWidth: 0.3,
    justifyContent: "center",
    alignItems: "center",
    marginRight: s(40),
    marginLeft: s(1),
  },
  headerTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    fontWeight: "600",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#F3F4F6", // light grey background for the whole segmented control
    borderRadius: ms(30),
    padding: s(4),
    marginHorizontal: s(16),
    marginBottom: vs(20),
    alignSelf: "center",
  },
  tab: {
    paddingVertical: vs(8),
    paddingHorizontal: s(24),
    borderRadius: ms(30),
    justifyContent: "center",
    alignItems: "center",
  },
  activeTab: {
    backgroundColor: "#69417E", // purple background for selected tab
  },
  tabText: {
    fontSize: ms(14),
    fontFamily: "InterMedium",
    color: "#6B7280", // gray text for unselected
  },
  activeTabText: {
    color: "#FFFFFF",
  },
  calendarSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: s(16),
    marginBottom: vs(12),
  },
  calendarTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    color: "#1F2937",
  },
  calendarButton: {
    width: s(40),
    height: s(40),
    borderRadius: s(20),
    backgroundColor: "#F9FAFB",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  calendarGrid: {
    paddingHorizontal: s(16),
    marginBottom: vs(20),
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
  weekDays: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: vs(12),
  },
  weekDay: {
    fontFamily: "InterMedium",
    fontSize: ms(12),
    color: "#6B7280",
    textAlign: "center",
    flex: 1,
  },
  dateGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dateItem: {
    width: s(40),
    height: s(40),
    borderRadius: s(20),
    justifyContent: "center",
    alignItems: "center",
    flex: 1,
    marginHorizontal: s(2),
  },
  selectedDate: {
    backgroundColor: "#69417E",
  },
  dateText: {
    fontFamily: "InterMedium",
    fontSize: ms(14),
    color: "#374151",
    textAlign: "center",
  },
  selectedDateText: {
    color: "#FFFFFF",
  },
  list: {
    paddingHorizontal: s(16),
    paddingBottom: vs(150), // Further increased bottom padding to prevent cutting off
  },
  bookingCard: {
    flexDirection: "row",
    backgroundColor: "rgba(241, 230, 255, 0.3)",
    borderRadius: ms(16),
    padding: ms(12),
    marginBottom: vs(12),
    marginTop: vs(10),
    marginHorizontal: s(10),
    alignItems: "center",
    gap: ms(12),
    elevation: 0,
    shadowColor: "transparent",
    borderWidth: 0,
    borderColor: "rgba(209, 208, 207, 0.9)",
  },
  avatar: {
    width: ms(60),
    height: ms(60),
    borderRadius: ms(30),
    marginRight: s(12),
    borderWidth: 2,
    borderColor: "#E5E7EB",
  },
  detailsContainer: {
    flex: 1,
    justifyContent: "space-between",
  },
  name: {
    fontFamily: "InterSemiBold",
    fontSize: ms(16),
    color: "#1F2937",
  },
  meta: {
    fontFamily: "InterRegular",
    fontSize: ms(13),
    color: "#6B7280",
    marginBottom: vs(8),
  },
  location: {
    fontFamily: "InterMedium",
    fontSize: ms(13),
    color: "#69417E",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: vs(6),
    gap: ms(6),
  },
  metaWithIcon: {
    fontFamily: "InterRegular",
    fontSize: ms(12),
    color: "#6B7280",
    // marginLeft: s(6),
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
    gap: s(16),
    marginTop: vs(4),
  },
  actionButton: {
    padding: ms(8),
    borderRadius: ms(20),
    backgroundColor: "rgba(105, 65, 126, 0.1)",
  },
  disabledCard: {
    backgroundColor: "#F3F4F6",
    borderColor: "#E5E7EB",
    opacity: 0.7,
  },

  disabledText: {
    color: "#9CA3AF",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    alignSelf: "flex-end",
    marginBottom: vs(4),
  },
  statusText: {
    fontFamily: "InterMedium",
    fontSize: ms(10),
    textTransform: "capitalize",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    paddingVertical: vs(100),
    minHeight: vs(100),
  },
  emptyStateText: {
    fontFamily: "InterMedium",
    fontSize: ms(16),
    color: "#6B7280",
    textAlign: "center",
    marginTop: vs(16),
  },
  emptyStateSubtext: {
    fontFamily: "InterRegular",
    fontSize: ms(14),
    color: "#9CA3AF",
    textAlign: "center",
    marginTop: vs(8),
  },
});

export default BookingScreen;
