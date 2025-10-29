import { createLeave, getLeaveMaster, getLeaves } from "@/api/client";
import CalendarIcon from "@/assets/note-add.svg";
import BeautifulAlert from "@/components/BeautifulAlert";
import CalendarComponent from "@/components/CalendarComponent";
import LoadingScreen from "@/components/LoadingScreen";
import StatusModal from "@/components/StatusModal";
import { ms, s, vs } from "@/utils/scale";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

type StatusType = "Pending" | "Approved" | "Rejected" | "Deny";

type Application = {
  _id: string;
  leaveType: {
    leaveType: string;
  };
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  note: string;
  status: StatusType;
};

const statusStyles: Record<
  StatusType,
  { backgroundColor: string; color: string }
> = {
  Pending: { backgroundColor: "#FEEBCB", color: "#B7791F" },
  Approved: { backgroundColor: "#C6F6D5", color: "#276749" },
  Rejected: { backgroundColor: "#FED7D7", color: "#C53030" },
  Deny: { backgroundColor: "#FED7D7", color: "#C53030" },
};

const formatDate = (date: Date): string =>
  `${String(date.getDate()).padStart(2, "0")}/${String(
    date.getMonth() + 1
  ).padStart(2, "0")}/${date.getFullYear()}`;

interface LeaveType {
  _id: string;
  leaveType: string;
}

const LeaveScreen = () => {
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [selectedLeaveType, setSelectedLeaveType] = useState<string | null>(
    null
  );
  const [leaveTypes, setLeaveTypes] = useState<LeaveType[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMoreData, setHasMoreData] = useState(true);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [note, setNote] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [dateRange, setDateRange] = useState<{
    startDate: Date | null;
    endDate: Date | null;
  }>({
    startDate: null,
    endDate: null,
  });
  const insets = useSafeAreaInsets();
  const [modalType, setModalType] = useState<"success" | "error">("success");
  const [modalVisible, setModalVisible] = useState(false);
  const [applyingLeave, setApplyingLeave] = useState(false);
  const [errorAlert, setErrorAlert] = useState({
    visible: false,
    title: "",
    message: "",
  });
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeaveApplications = async (page = 1, reset = false) => {
    if (loading) return;
    setLoading(true);
    try {
      const response = await getLeaves({ page, limit: 15 });
      const newData = response.data || [];

      if (reset) {
        setApplications(newData);
        setCurrentPage(1);
      } else {
        setApplications((prev) => [...prev, ...newData]);
      }

      setHasMoreData(newData.length === 15);
    } catch (error: any) {
      console.error("Error fetching leaves:", error);
      setErrorAlert({
        visible: true,
        title: "Network Error",
        message:
          error?.message ||
          "Failed to load leave applications. Please check your connection.",
      });
    }
    setLoading(false);
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        const leaveTypesResponse = await getLeaveMaster();
        setLeaveTypes(leaveTypesResponse.data);
        await fetchLeaveApplications(1, true);
      } catch (error: any) {
        console.error("Error fetching data:", error);
        setErrorAlert({
          visible: true,
          title: "Loading Error",
          message: error?.message || "Failed to load data. Please try again.",
        });
      } finally {
        setInitialLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  const loadMoreData = () => {
    if (hasMoreData && !loading) {
      const nextPage = currentPage + 1;
      setCurrentPage(nextPage);
      fetchLeaveApplications(nextPage);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const [leaveTypesResponse] = await Promise.all([
        getLeaveMaster(),
        fetchLeaveApplications(1, true),
      ]);
      setLeaveTypes(leaveTypesResponse.data);
    } catch (error: any) {
      setErrorAlert({
        visible: true,
        title: "Refresh Error",
        message: error?.message || "Failed to refresh data. Please try again.",
      });
    }
    setRefreshing(false);
  };

  const resetFormState = () => {
    setSelectedLeaveType(null);
    setNote("");
    setStartTime("");
    setEndTime("");
    setDateRange({ startDate: null, endDate: null });
  };

  const handleApplyLeave = async () => {
    if (!dateRange.startDate) {
      return Toast.show({
        type: "error",
        text1: "Please select a date",
      });
    }

    if (!selectedLeaveType) {
      return Toast.show({
        type: "error",
        text1: "Please select leave type",
      });
    }

    if (!startTime || !endTime) {
      return Toast.show({
        type: "error",
        text1: "Please select start and end time",
      });
    }

    setApplyingLeave(true);
    try {
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
      };

      await createLeave({
        startDate: formatDate(dateRange.startDate),
        endDate: formatDate(dateRange.endDate || dateRange.startDate),
        startTime: startTime.split(":")[0],
        endTime: endTime.split(":")[0],
        note,
        leaveType: selectedLeaveType,
      });

      setModalType("success");
      setModalVisible(true);

      // Refresh leave applications
      await fetchLeaveApplications(1, true);

      // Auto redirect after 3 seconds for success
      setTimeout(() => {
        setModalVisible(false);
        resetFormState();
        setShowApplyForm(false);
      }, 3000);
    } catch (error: any) {
      console.error("Error creating leave:", error);
      setErrorAlert({
        visible: true,
        title: "Application Failed",
        message:
          error?.response?.data?.message ||
          error?.message ||
          "Failed to submit leave application. Please try again.",
      });
    } finally {
      setApplyingLeave(false);
    }
  };

  const renderCard = (item: Application, index: number) => {
    const statusStyle = statusStyles[item.status] || {
      backgroundColor: "#F3F4F6",
      color: "#6B7280",
    };
    const formatDateRange = () => {
      const start = new Date(item.startDate).toLocaleDateString();
      const end = new Date(item.endDate).toLocaleDateString();
      const timeRange = `${item.startTime}:00 - ${item.endTime}:00`;
      return start === end
        ? `${start} (${timeRange})`
        : `${start} - ${end} (${timeRange})`;
    };

    return (
      <View key={item._id} style={styles.card}>
        <Text style={styles.title}>
          {item.leaveType?.leaveType || "Unknown Leave Type"}
        </Text>
        <Text style={styles.date}>{formatDateRange()}</Text>
        <View style={styles.cardFooter}>
          <Text style={styles.description}>
            {item.note || "No note provided"}
          </Text>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusStyle.backgroundColor },
            ]}
          >
            <Text style={[styles.statusText, { color: statusStyle.color }]}>
              {item.status === "Deny" ? "Rejected" : item.status}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />
      <LinearGradient colors={["#F6E8FF", "#FAF5FF"]} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push("/rawPages/Profile")}
          >
            <Ionicons name="arrow-back" size={ms(22)} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Leave</Text>
          <TouchableOpacity
            style={styles.calendarWrapper}
            onPress={() => {
              setShowApplyForm((prev) => {
                if (prev) resetFormState();
                return !prev;
              });
            }}
          >
            <View style={styles.calendaricon}>
              <CalendarIcon width={20} height={20} />
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={vs(20)}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#69417E"]}
              tintColor="#69417E"
            />
          }
          onScroll={({ nativeEvent }) => {
            const { layoutMeasurement, contentOffset, contentSize } =
              nativeEvent;
            const paddingToBottom = 50;
            const isCloseToBottom =
              layoutMeasurement.height + contentOffset.y >=
              contentSize.height - paddingToBottom;
            if (isCloseToBottom && !showApplyForm && !loading && hasMoreData) {
              loadMoreData();
            }
          }}
          scrollEventThrottle={200}
        >
          {showApplyForm ? (
            <>
              <View style={styles.calendarExpanded}>
                <CalendarComponent
                  isExpanded
                  selectedRange={dateRange}
                  disablePastNavigation={true}
                  onDateChange={(date: Date) => {
                    if (
                      !dateRange.startDate ||
                      (dateRange.startDate && dateRange.endDate)
                    ) {
                      setDateRange({ startDate: date, endDate: null });
                    } else if (dateRange.startDate && !dateRange.endDate) {
                      if (date >= dateRange.startDate) {
                        setDateRange({ ...dateRange, endDate: date });
                      } else {
                        setDateRange({ startDate: date, endDate: null });
                      }
                    }
                  }}
                />
              </View>

              <View style={styles.applyCard}>
                <Text style={styles.applyHeading}>Apply Leave</Text>

                <TextInput
                  placeholder="Select date range"
                  placeholderTextColor="#999"
                  style={styles.input}
                  editable={false}
                  value={
                    dateRange.startDate
                      ? dateRange.endDate
                        ? `${formatDate(dateRange.startDate)} - ${formatDate(
                            dateRange.endDate
                          )}`
                        : `${formatDate(dateRange.startDate)}`
                      : ""
                  }
                />

                <View style={styles.leaveTypeRow}>
                  {leaveTypes.map((type) => (
                    <TouchableOpacity
                      key={type._id}
                      style={[
                        styles.leaveTypeButton,
                        selectedLeaveType === type._id &&
                          styles.leaveTypeSelected,
                      ]}
                      onPress={() =>
                        setSelectedLeaveType((prev) =>
                          prev === type._id ? null : type._id
                        )
                      }
                    >
                      <Text>{type.leaveType}</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.timeRow}>
                  <View style={styles.timeInputWithIcon}>
                    <TextInput
                      placeholder="Start time"
                      placeholderTextColor="#999"
                      style={styles.timeInput}
                      value={startTime}
                      onChangeText={(text) => {
                        const numericText = text.replace(/[^0-9]/g, "");
                        setStartTime(numericText);
                      }}
                      keyboardType="numeric"
                    />
                    <Ionicons
                      name="time-outline"
                      size={ms(18)}
                      color="#000"
                      style={styles.timeIcon}
                    />
                  </View>
                  <View style={styles.timeInputWithIcon}>
                    <TextInput
                      placeholder="End time"
                      placeholderTextColor="#999"
                      style={styles.timeInput}
                      value={endTime}
                      onChangeText={(text) => {
                        const numericText = text.replace(/[^0-9]/g, "");
                        setEndTime(numericText);
                      }}
                      keyboardType="numeric"
                    />
                    <Ionicons
                      name="time-outline"
                      size={ms(18)}
                      color="#000"
                      style={styles.timeIcon}
                    />
                  </View>
                </View>

                <TextInput
                  placeholder="Type the note here..."
                  placeholderTextColor="#999"
                  style={[
                    styles.input,
                    { height: vs(80), textAlignVertical: "top" },
                  ]}
                  multiline
                  value={note}
                  onChangeText={setNote}
                />
                <View style={[{ paddingBottom: insets.bottom + vs(10) }]}>
                  <TouchableOpacity
                    style={[
                      styles.applyButton,
                      applyingLeave && styles.applyButtonLoading,
                    ]}
                    onPress={handleApplyLeave}
                    disabled={applyingLeave}
                  >
                    {applyingLeave ? (
                      <LoadingScreen size="xs" style={styles.buttonLoader} />
                    ) : (
                      <Text style={styles.applyButtonText}>Apply Leave</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <StatusModal
                visible={modalVisible}
                type={modalType}
                title="Pending for Leave Approval"
                message="Admin will notify you regarding your leave approval."
                onClose={() => {
                  setModalVisible(false);
                  resetFormState();
                  setShowApplyForm(false);
                }}
              />

              <BeautifulAlert
                visible={errorAlert.visible}
                type="error"
                title={errorAlert.title}
                message={errorAlert.message}
                onClose={() =>
                  setErrorAlert({ visible: false, title: "", message: "" })
                }
              />
            </>
          ) : (
            <View
              style={[
                styles.scrollContent,
                { paddingBottom: insets.bottom + vs(10) },
              ]}
            >
              <Text style={styles.sectionTitle}>Leave Applications:</Text>
              {initialLoading ? (
                <Skeleton
                  isLoading
                  boneColor="#E1D9E8"
                  highlightColor="#F3EDF7"
                  animationType="shiver"
                  layout={[
                    ...[1, 2, 3, 4, 5, 6, 7].map(() => ({
                      width: 320,
                      padding: ms(16),
                      borderRadius: ms(18),
                      marginBottom: vs(12),
                      marginLeft: -vs(7),
                      children: [
                        { width: 140, height: 15, marginBottom: vs(4) },
                        { width: 200, height: 12, marginBottom: vs(12) },
                        {
                          flexDirection: "row" as const,
                          justifyContent: "space-between" as const,
                          alignItems: "center" as const,
                          children: [
                            { width: 160, height: 12 },
                            { width: 60, height: 20, borderRadius: 12 },
                          ],
                        },
                      ],
                    })),
                  ]}
                />
              ) : applications.length > 0 ? (
                <>
                  {applications.map(renderCard)}
                  {loading && (
                    <View
                      style={[
                        styles.loadMoreContainer,
                        { paddingBottom: insets.bottom },
                      ]}
                    >
                      <LoadingScreen size="xs" style={styles.loadMoreLoader} />
                      <Text style={styles.loadingText}>Loading more...</Text>
                    </View>
                  )}
                </>
              ) : (
                <View style={styles.noDataContainer}>
                  <Text style={styles.noDataIcon}>📋</Text>
                  <Text style={styles.noDataTitle}>No Leave Applications</Text>
                  <Text style={styles.noDataMessage}>
                    You haven&apos;t submitted any leave applications yet. Tap
                    the calendar icon above to apply for leave.
                  </Text>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    marginTop: vs(35),
    paddingTop: vs(15),
    paddingBottom: vs(2),
    paddingHorizontal: s(20),
  },
  headerContent: {
    marginBottom: vs(15),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    fontWeight: "600",
    color: "#000",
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
  calendarWrapper: {
    width: s(40),
    height: s(40),
    borderRadius: s(28),
    backgroundColor: "rgba(240, 226, 240, 1)",
    justifyContent: "center",
    alignItems: "center",
  },
  calendaricon: {
    width: s(32),
    height: s(32),
    borderRadius: s(21),
    backgroundColor: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingHorizontal: s(18),
    paddingTop: vs(15),
    borderTopLeftRadius: s(54),
    borderTopRightRadius: s(54),
  },
  sectionTitle: {
    fontSize: ms(14),
    fontWeight: "600",
    color: "rgba(105, 65, 126, 1)",
    marginBottom: vs(10),
  },
  card: {
    backgroundColor: "rgba(255, 248, 253, 0.7)",
    borderRadius: ms(18),
    padding: ms(16),
    width: "107%",
    marginLeft: -vs(7),
    marginBottom: vs(12),
  },
  title: {
    fontSize: ms(15),
    fontWeight: "600",
    marginBottom: vs(4),
    color: "#000",
  },
  date: { fontSize: ms(12), color: "#4A5568" },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: vs(12),
  },
  description: { fontSize: ms(12), color: "#718096", flex: 1 },
  statusBadge: {
    paddingVertical: vs(4),
    paddingHorizontal: s(10),
    borderRadius: 12,
    marginLeft: s(8),
  },
  statusText: { fontSize: ms(12), fontWeight: "600" },
  calendarExpanded: {
    width: "100%",
    paddingHorizontal: s(1),
    marginTop: vs(10),
  },
  applyCard: {
    marginTop: vs(5),
    padding: s(16),
    backgroundColor: "#fff",
    borderRadius: s(24),
    borderWidth: 0.1,
    marginHorizontal: s(10),
    width: "100%",
    height: "100%",
    alignSelf: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 3,
  },
  applyHeading: {
    fontSize: ms(16),
    fontWeight: "600",
    marginBottom: vs(12),
    color: "#000",
  },
  input: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: s(10),
    padding: s(12),
    marginBottom: vs(10),
  },
  leaveTypeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: s(8),
    marginBottom: vs(10),
  },
  leaveTypeButton: {
    backgroundColor: "rgba(242, 199, 172, 0.27)",
    paddingHorizontal: s(12),
    paddingVertical: vs(6),
    borderRadius: s(8),
  },
  leaveTypeSelected: {
    backgroundColor: "#D2A5E3",
  },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: vs(10),
  },
  timeInput: {
    flex: 0.48,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: s(10),
    padding: s(12),
  },
  timeInputWithIcon: {
    flex: 0.48,
    position: "relative",
  },
  timeIcon: {
    position: "absolute",
    right: s(10),
    top: vs(12),
  },
  applyButton: {
    backgroundColor: "#69417E",
    paddingVertical: vs(14),
    borderRadius: 100,
    alignItems: "center",
    marginTop: vs(10),
  },
  applyButtonLoading: {
    backgroundColor: "#FFFFFF",
  },
  applyButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: ms(16),
  },
  applyButtonDisabled: {
    opacity: 0.6,
  },
  buttonLoader: {
    flex: 0,
    height: vs(20),
  },
  noDataContainer: {
    alignItems: "center",
    paddingVertical: vs(60),
    paddingHorizontal: s(40),
  },
  noDataIcon: {
    fontSize: ms(48),
    marginBottom: vs(16),
  },
  noDataTitle: {
    fontSize: ms(18),
    fontWeight: "600",
    color: "#374151",
    marginBottom: vs(8),
    textAlign: "center",
  },
  noDataMessage: {
    fontSize: ms(14),
    color: "#6B7280",
    textAlign: "center",
    lineHeight: ms(20),
  },
  loadingText: {
    textAlign: "center",
    color: "#69417E",
    fontSize: ms(12),
    marginLeft: s(8),
  },
  loadMoreContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: vs(15),
  },
  loadMoreLoader: {
    flex: 0,
    height: vs(20),
    width: vs(20),
  },
});

export default LeaveScreen;
