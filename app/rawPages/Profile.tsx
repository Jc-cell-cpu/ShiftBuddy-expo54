/* eslint-disable @typescript-eslint/no-unused-vars */
import {
  getCarrierProfile,
  updateEmploymentOrAvailability,
} from "@/api/client";
import Car from "@/assets/Car.svg";
import Calendar from "@/assets/CIcons/calendar.svg";
import Checked from "@/assets/CIcons/checked.svg";
import Insurance from "@/assets/CIcons/Insurance.svg";
import Spring from "@/assets/CIcons/Spring.svg";
import Support from "@/assets/CIcons/Support.svg";
import BeautifulAlert from "@/components/BeautifulAlert";
import ChangeVehicleModal from "@/components/ChangeVehicleModal";
import { deleteTokens } from "@/utils/authUtils";
import { BlurView } from "expo-blur";
import { router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import { SafeAreaView } from "react-native-safe-area-context";
import { ms, s, vs } from "react-native-size-matters";
import Ionicons from "react-native-vector-icons/Ionicons";

// Helper to compute age from ISO DOB
const calculateAge = (dobIso?: string | null) => {
  if (!dobIso) return null;
  const dob = new Date(dobIso);
  if (isNaN(dob.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--;
  return age;
};

const mockProfile = {
  name: "Kriti Saren",
  age: 28,
  gender: "F",
  email: "yessieklein@gmail.com",
  memberId: "1239475605",
  totalShifts: 1054,
  leaves: 7,
  status: "Available",
  empType: "Full Time",
  vehicle: {
    name: "Nexon, SUV",
    model: "BKQLA921000",
    licenseNo: "IKQLA-921000",
    expiry: "23.08.2028",
  },
  documents: {
    taxFile: "0903-9383-0903",
    abn: "IKQLA-921000",
    screeningCheck: true,
    childCheck: true,
    policeCheck: true,
    firstAid: true,
  },
};

const ProfileScreen = () => {
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [statusOptions] = useState(["Available", "Busy", "Offline"]);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [empTypeOptions] = useState([
    "Full Time",
    "Part Time",
    "Sub Contractor",
    "Casual",
  ]);

  const moreOptions = [
    { label: "Bookings", Icon: Calendar, route: "/rawPages/BookingScreen" },
    // {
    //   label: "Bookings",
    //   Icon: Calendar,
    //   route: "/rawPages/DateRangeBookingScreen",
    // },
    { label: "Leaves", Icon: Spring, route: "/rawPages/LeaveScreen" },
    { label: "Help & Support", Icon: Support, route: "/rawPages/ChatScreen" },
    {
      label: "Privacy Policy",
      Icon: Insurance,
      route: "/rawPages/PrivacyPolicy",
    },
    { label: "FAQ", Icon: Insurance, route: "/rawPages/FaqScreen" },
    {
      label: "Terms & Conditions",
      Icon: Checked,
      route: "/rawPages/TermsAndCondition",
    },
  ];

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedEmpType, setSelectedEmpType] = useState("");

  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showEmpTypeDropdown, setShowEmpTypeDropdown] = useState(false);

  // Profile data from API for UI needs only
  const [profileData, setProfileData] = useState({
    profileImage: null as string | null,
    name: "",
    gender: "",
    dob: null as string | null,
    memberId: "",
    mobileNumber: null as string | null,
    additionalDetails: {} as any,
    vehicles: [] as any[],
    totalShifts: 0,
    totalLeaves: 0,
    availabilityStatus: "",
    employmentType: "",
  });

  // Loading state for API-driven sections
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);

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

  // Name and email from login
  const [displayName, setDisplayName] = useState<string | null>(null);
  const [displayEmail, setDisplayEmail] = useState<string | null>(null);

  useEffect(() => {
    const loadProfileFromStore = async () => {
      try {
        const storedName = await SecureStore.getItemAsync("userName");
        const storedEmail = await SecureStore.getItemAsync("userEmail");
        if (storedName) setDisplayName(storedName);
        if (storedEmail) setDisplayEmail(storedEmail);
      } catch (e) {
        // ignore
      }
    };

    loadProfileFromStore();
  }, []);

  const loadCarrierProfile = useCallback(async () => {
    try {
      setIsLoadingProfile(true);
      const res = await getCarrierProfile();
      const d = res?.data?.carrier ?? res?.data ?? {};
      setDisplayName(d?.name || null);
      setDisplayEmail(d?.email || null);
      setProfileData({
        profileImage: d?.profileImage || null,
        name: d?.name || "",
        gender: d?.gender || "",
        dob: d?.DOB || null,
        memberId: d?.carrierId || "",
        mobileNumber: d?.mobileNumber || null,
        additionalDetails: d?.additionalDetails || {},
        vehicles: res?.data?.vehicles || [],
        totalShifts: res?.data?.totalShifts || 0,
        totalLeaves: res?.data?.totalLeaves || 0,
        availabilityStatus: d?.availabilityStatus || "",
        employmentType: d?.employmentType || "",
      });
    } catch (e) {
      // fail silently; mock will still render
    } finally {
      setIsLoadingProfile(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadCarrierProfile();
      return () => {};
    }, [loadCarrierProfile])
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.push("/home/homePage")}
          >
            <Ionicons name="arrow-back" size={s(24)} />
          </TouchableOpacity>
          <Text style={styles.title}>Profile</Text>
          <TouchableOpacity onPress={() => setLogoutVisible(true)}>
            <Text style={styles.logout}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Profile Info */}
        {isLoadingProfile ? (
          <View style={[styles.profileCard, { overflow: "hidden" }]}>
            <Skeleton
              containerStyle={{
                flex: 1,
                flexDirection: "row",
                alignItems: "center",
              }}
              isLoading={true}
              boneColor="#E1D9E8"
              highlightColor="#F3EDF7"
              animationType="shiver"
              animationDirection="horizontalLeft"
              layout={[
                { width: 64, height: 64, borderRadius: 32, marginRight: s(12) },
                {
                  flex: 1,
                  children: [
                    {
                      width: "70%",
                      height: 18,
                      marginBottom: vs(8),
                      borderRadius: 8,
                    },
                    {
                      width: "85%",
                      height: 14,
                      marginBottom: vs(8),
                      borderRadius: 8,
                    },
                    {
                      width: "50%",
                      height: 12,
                      marginBottom: vs(12),
                      borderRadius: 8,
                    },
                    { width: 100, height: 28, borderRadius: 16 },
                  ],
                },
              ]}
            />
          </View>
        ) : (
          <View style={styles.profileCard}>
            <Image
              source={{
                uri:
                  profileData.profileImage ||
                  "https://randomuser.me/api/portraits/women/44.jpg",
              }}
              style={styles.avatar}
            />
            <View style={{ flex: 1, marginLeft: s(12) }}>
              <Text style={styles.name}>
                {`${displayName ?? (profileData.name || mockProfile.name)} | ${
                  profileData.gender || mockProfile.gender
                }${
                  calculateAge(profileData.dob)
                    ? ", " + calculateAge(profileData.dob)
                    : ""
                }`}
              </Text>
              <Text style={styles.email}>
                {displayEmail ?? mockProfile.email}
              </Text>
              <Text style={styles.memberId}>{`Member No. ${
                profileData.memberId || mockProfile.memberId
              }`}</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push({
                    pathname: "/rawPages/EditProfileScreen",
                    params: {
                      name:
                        displayName ?? (profileData.name || mockProfile.name),
                      email: displayEmail ?? mockProfile.email,
                      gender: profileData.gender || mockProfile.gender,
                      dob: profileData.dob || "",
                      profileImage: profileData.profileImage || "",
                      phone: profileData.mobileNumber
                        ? String(profileData.mobileNumber)
                        : "",
                    },
                  } as any)
                }
              >
                <Text style={styles.edit}>Edit Profile</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Overview */}
        <Text style={styles.sectionTitle}>Overview</Text>
        {isLoadingProfile ? (
          <Skeleton
            containerStyle={styles.cardRow}
            isLoading={true}
            boneColor="#E1D9E8"
            highlightColor="#F3EDF7"
            animationType="shiver"
            layout={[
              {
                flexDirection: "row",
                justifyContent: "space-between",
                children: [
                  {
                    flex: 1,
                    alignItems: "center",
                    children: [
                      {
                        width: "60%",
                        height: 12,
                        marginBottom: 4,
                        borderRadius: 6,
                      },
                      { width: "40%", height: 16, borderRadius: 8 },
                    ],
                  },
                  {
                    flex: 1,
                    alignItems: "center",
                    children: [
                      {
                        width: "50%",
                        height: 12,
                        marginBottom: 4,
                        borderRadius: 6,
                      },
                      { width: "30%", height: 16, borderRadius: 8 },
                    ],
                  },
                  {
                    flex: 1,
                    alignItems: "center",
                    children: [
                      {
                        width: "50%",
                        height: 12,
                        marginBottom: 4,
                        borderRadius: 6,
                      },
                      { width: "60%", height: 16, borderRadius: 8 },
                    ],
                  },
                  {
                    flex: 1,
                    alignItems: "center",
                    children: [
                      {
                        width: "60%",
                        height: 12,
                        marginBottom: 4,
                        borderRadius: 6,
                      },
                      { width: "50%", height: 16, borderRadius: 8 },
                    ],
                  },
                ],
              },
            ]}
          />
        ) : (
          <View style={styles.cardRow}>
            <View style={styles.overviewContainer}>
              {/* Total Shift */}
              <View style={styles.overviewItem}>
                <Text style={styles.infoLabel}>Total Shift</Text>
                <Text style={styles.infoValue}>
                  {profileData.totalShifts || mockProfile.totalShifts}
                </Text>
              </View>

              {/* Leaves */}
              <View style={styles.overviewItem}>
                <Text style={styles.infoLabel}>Leaves</Text>
                <Text style={styles.infoValue}>
                  {profileData.totalLeaves || mockProfile.leaves}
                </Text>
              </View>

              {/* Status with dropdown */}
              <View style={[styles.overviewItem, { position: "relative" }]}>
                <Text style={styles.infoLabel}>Status</Text>
                <TouchableOpacity
                  style={styles.dropdownTrigger}
                  onPress={() => setShowStatusDropdown(!showStatusDropdown)}
                >
                  <Text style={styles.infoValue}>
                    {profileData.availabilityStatus ||
                      selectedStatus ||
                      mockProfile.status}
                  </Text>
                  <Ionicons
                    name="caret-down-outline"
                    size={ms(11)}
                    color="#555"
                    style={styles.dropdownIcon}
                  />
                </TouchableOpacity>
                {showStatusDropdown && (
                  <View style={styles.dropdownBox}>
                    {statusOptions.map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={async () => {
                          setSelectedStatus(opt);
                          setShowStatusDropdown(false);
                          try {
                            const response =
                              await updateEmploymentOrAvailability({
                                carrierId: profileData.memberId,
                                availabilityStatus: opt,
                              });
                            if (response?.msg) {
                              showAlert("Success", response.msg, "success");
                            }
                            loadCarrierProfile();
                          } catch (error: any) {
                            const errorMsg =
                              error?.response?.data?.msg ||
                              "Failed to update status";
                            showAlert("Error", errorMsg, "error");
                          }
                        }}
                      >
                        <Text style={styles.dropdownItem}>{opt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>

              {/* Emp. Type with dropdown */}
              <View style={[styles.overviewItem, { position: "relative" }]}>
                <Text style={styles.infoLabel}>Emp. Type</Text>
                <TouchableOpacity
                  style={styles.dropdownTrigger}
                  onPress={() => setShowEmpTypeDropdown(!showEmpTypeDropdown)}
                >
                  <Text style={styles.infoValue}>
                    {(() => {
                      const getDisplayValue = (apiValue: string) => {
                        switch (apiValue) {
                          case "Full-Time":
                            return "Full Time";
                          case "Part-Time":
                            return "Part Time";
                          case "Sub-Contractor":
                            return "Sub Contractor";
                          case "Casual":
                            return "Casual";
                          default:
                            return apiValue;
                        }
                      };
                      return (
                        getDisplayValue(profileData.employmentType) ||
                        selectedEmpType ||
                        mockProfile.empType
                      );
                    })()}
                  </Text>
                  <Ionicons
                    name="caret-down-outline"
                    size={ms(11)}
                    color="#555"
                    style={styles.dropdownIconII}
                  />
                </TouchableOpacity>

                {showEmpTypeDropdown && (
                  <View style={styles.dropdownBox}>
                    {empTypeOptions.map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        onPress={async () => {
                          setSelectedEmpType(opt);
                          setShowEmpTypeDropdown(false);
                          try {
                            const getApiValue = (displayValue: string) => {
                              switch (displayValue) {
                                case "Full Time":
                                  return "Full-Time";
                                case "Part Time":
                                  return "Part-Time";
                                case "Sub Contractor":
                                  return "Sub-Contractor";
                                case "Casual":
                                  return "Casual";
                                default:
                                  return displayValue;
                              }
                            };
                            const apiValue = getApiValue(opt);
                            const response =
                              await updateEmploymentOrAvailability({
                                carrierId: profileData.memberId,
                                employmentType: apiValue,
                              });
                            if (response?.msg) {
                              showAlert("Success", response.msg, "success");
                            }
                            loadCarrierProfile();
                          } catch (error: any) {
                            const errorMsg =
                              error?.response?.data?.msg ||
                              "Failed to update employment type";
                            showAlert("Error", errorMsg, "error");
                          }
                        }}
                      >
                        <Text style={styles.dropdownItem}>{opt}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        )}

        {/* Vehicle Details */}
        <Text style={styles.sectionTitle}>Vehicle Details</Text>
        {isLoadingProfile ? (
          <Skeleton
            containerStyle={styles.cardRowVehicle}
            isLoading={true}
            boneColor="#E1D9E8"
            highlightColor="#F3EDF7"
            animationType="shiver"
            animationDirection="horizontalLeft"
            layout={[
              {
                width: "70%",
                height: 16,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "60%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(6),
              },
              {
                width: "65%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(6),
              },
              {
                width: "55%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(6),
              },
            ]}
          />
        ) : (
          <View style={styles.cardRowVehicle}>
            <View style={styles.vehicleRow}>
              <View>
                {profileData.vehicles.length > 0 ? (
                  <>
                    <Text style={styles.vehicleName}>
                      {profileData.vehicles[0].modelName}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      Model Number: {profileData.vehicles[0].modelNumber}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      Registration No: {profileData.vehicles[0].registrationNo}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      License Expiry:{" "}
                      {profileData.vehicles[0].documents?.uploadPoliceCheck?.[0]
                        ?.expiryDate
                        ? new Date(
                            profileData.vehicles[0].documents.uploadPoliceCheck[0].expiryDate
                          ).toLocaleDateString()
                        : "N/A"}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.vehicleName}>
                      {mockProfile.vehicle.name}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      Model Number: {mockProfile.vehicle.model}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      Registration No: {mockProfile.vehicle.licenseNo}
                    </Text>
                    <Text style={styles.vehicleInfo}>
                      License Expiry: {mockProfile.vehicle.expiry}
                    </Text>
                  </>
                )}
                <TouchableOpacity onPress={() => setShowVehicleModal(true)}>
                  <Text style={styles.link}>Change Vehicle</Text>
                </TouchableOpacity>
              </View>
              {profileData.vehicles?.length > 0 && profileData.vehicles[0]?.vehicleImage ? (
                <Image
                  source={{ uri: profileData.vehicles[0].vehicleImage }}
                  style={{
                    width: 100,
                    height: 60,
                    borderRadius: 8,
                    backgroundColor: '#f0f0f0'
                  }}
                  resizeMode="cover"
                />
              ) : (
                <Car width={100} height={50} />
              )}
            </View>
          </View>
        )}

        {/* Document Details */}
        <Text style={styles.sectionTitle}>Document Details</Text>
        {isLoadingProfile ? (
          <Skeleton
            containerStyle={styles.cardRowDocument}
            isLoading={true}
            boneColor="#ffffffff"
            highlightColor="#F3EDF7"
            animationType="shiver"
            animationDirection="horizontalLeft"
            layout={[
              {
                width: "90%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "88%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "92%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "86%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "80%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
              {
                width: "75%",
                height: 14,
                borderRadius: 8,
                marginBottom: vs(8),
              },
            ]}
          />
        ) : (
          <View style={styles.cardRowDocument}>
            <Text style={styles.document}>
              Tax File Number:{" "}
              {profileData.additionalDetails?.taxFileNumber ?? "-"}
            </Text>
            <Text style={styles.document}>
              ABN Number: {profileData.additionalDetails?.AbnNumber ?? "-"}
            </Text>
            <Text style={styles.document}>
              Workers Screening Check:{" "}
              {profileData.additionalDetails?.workersScreeningCheck ?? "-"}
            </Text>
            <Text style={styles.document}>
              Working with Children Check:{" "}
              {profileData.additionalDetails?.workingWithChildernCheck ?? "-"}
            </Text>
            <Text style={styles.document}>
              Police Check: {profileData.additionalDetails?.policeCheck ?? "-"}
            </Text>
            <Text style={styles.document}>
              First Aid: {profileData.additionalDetails?.firstAid ?? "-"}
            </Text>
          </View>
        )}

        {/* More Section */}
        <Text style={[styles.sectionTitle, { marginHorizontal: s(16) }]}>
          More
        </Text>
        <View style={styles.moreGrid}>
          {moreOptions.map(({ label, Icon, route }, i) => (
            <TouchableOpacity
              key={i}
              style={styles.moreItem}
              onPress={() => router.push(route as any)}
            >
              <Icon width={ms(24)} height={ms(24)} />
              <Text style={styles.moreText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Transparent backdrop when dropdown is open */}
      {(showStatusDropdown || showEmpTypeDropdown) && (
        <View style={styles.backdrop} pointerEvents="none" />
      )}

      {logoutVisible && (
        <View style={styles.modalOverlay}>
          <BlurView
            style={styles.absolute}
            tint="systemChromeMaterialDark"
            intensity={100}
            // reducedTransparencyFallbackColor="white"
          />
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>Confirm Logout</Text>
            <Text style={styles.modalText}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: "#69417E" }]}
                onPress={async () => {
                  setLogoutVisible(false);
                  await deleteTokens();
                  router.replace("/auth/login");
                }}
              >
                <Text style={{ color: "#fff", fontFamily: "InterMedium" }}>
                  Logout
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalButton,
                  {
                    backgroundColor: "#fff",
                    borderColor: "#69417E",
                    borderWidth: 1,
                  },
                ]}
                onPress={() => setLogoutVisible(false)}
              >
                <Text style={{ color: "#69417E", fontFamily: "InterMedium" }}>
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      <ChangeVehicleModal
        visible={showVehicleModal}
        onClose={() => setShowVehicleModal(false)}
        onSubmit={() => {
          setShowVehicleModal(false);
        }}
      />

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
  container: { flex: 1, backgroundColor: "#fff" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: s(16),
  },
  title: { fontSize: ms(18), fontWeight: "700", color: "#000" },
  logout: { fontSize: ms(14), color: "#69417E" },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: s(16),
    paddingVertical: vs(16),
    backgroundColor: "#F4EDFB",
    borderRadius: ms(16),
    marginHorizontal: s(16),
    marginBottom: vs(16),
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
    marginRight: s(12),
  },
  avatar: { width: 64, height: 64, borderRadius: 32 },

  name: { fontSize: ms(16), fontWeight: "700", color: "#000" },
  email: { fontSize: ms(12), color: "#444", marginVertical: 2 },
  memberId: { fontSize: ms(12), color: "#888" },
  edit: { color: "#69417E", fontSize: ms(12), marginTop: 4 },
  cardRow: {
    backgroundColor: "#218CC012",
    marginHorizontal: s(16),
    marginBottom: vs(16),
    borderRadius: ms(16),
    padding: s(16),
  },
  cardRowVehicle: {
    backgroundColor: "#81B29C1A",
    marginHorizontal: s(16),
    marginBottom: vs(16),
    borderRadius: ms(16),
    padding: s(16),
  },
  cardRowDocument: {
    backgroundColor: "#E7E9F74D",
    marginHorizontal: s(16),
    marginBottom: vs(16),
    borderRadius: ms(16),
    padding: s(16),
  },
  overviewContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  overviewItem: {
    alignItems: "center",
    flex: 1,
    position: "relative",
    zIndex: 1000, // ensure dropdown sits above backdrop
  },
  dropdownTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: s(4),
    zIndex: 2001,
  },
  dropdownIcon: {
    marginTop: vs(5),
    marginRight: s(6),
    marginLeft: -s(3),
  },
  dropdownIconII: {
    marginTop: vs(5),
    marginLeft: -s(3),
  },
  dropdownItem: {
    fontSize: ms(12),
    color: "#444",
    paddingVertical: vs(2),
    textAlign: "center",
  },
  dropdownBox: {
    position: "absolute",
    top: vs(48),
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    paddingVertical: vs(4),
    borderRadius: ms(8),
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    zIndex: 2000, // above backdrop
  },
  sectionTitle: {
    fontFamily: "InterMedium",
    fontSize: ms(14),
    marginBottom: vs(8),
    marginLeft: s(16),
    color: "#333",
  },
  infoLabel: {
    fontFamily: "InterVariable",
    fontSize: ms(12),
    color: "#12121D",
  },
  infoValue: {
    fontSize: ms(12),
    fontFamily: "InterSemiBold",
    color: "#69417E",
    marginTop: 4,
    textAlign: "center",
    flexWrap: "wrap",
  },
  vehicleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  vehicleName: {
    fontSize: ms(14),
    fontFamily: "InterSemiBold",
    marginBottom: 4,
    color: "#000",
  },
  vehicleInfo: {
    fontSize: ms(12),
    fontFamily: "InterVariable",
    marginBottom: 4,
    color: "#666",
  },
  link: {
    fontSize: ms(12),
    fontFamily: "InterVariable",
    color: "#69417E",
    marginTop: 4,
  },
  vehicleImage: {
    width: 100,
    height: 50,
    borderRadius: ms(8),
    resizeMode: "cover",
  },
  document: {
    fontSize: ms(12),
    fontFamily: "InterVariable",
    color: "#555",
    marginBottom: 5,
  },
  moreGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: s(16),
    rowGap: vs(16),
  },
  moreItem: {
    backgroundColor: "#F4EDFB",
    width: "30%",
    borderRadius: ms(12),
    padding: s(12),
    alignItems: "center",
  },
  moreText: {
    fontSize: ms(10),
    color: "#000",
    marginTop: 4,
    textAlign: "center",
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    zIndex: 5,
  },
  modalOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  modalContainer: {
    backgroundColor: "#fff",
    width: "80%",
    borderRadius: ms(12),
    padding: s(20),
    alignItems: "center",
  },
  modalTitle: {
    fontSize: ms(16),
    fontWeight: "700",
    marginBottom: vs(8),
  },
  modalText: {
    fontSize: ms(13),
    textAlign: "center",
    marginBottom: vs(16),
    color: "#333",
  },
  modalButtons: {
    flexDirection: "row",
    gap: s(12),
  },
  modalButton: {
    flex: 1,
    paddingVertical: vs(10),
    borderRadius: ms(8),
    alignItems: "center",
  },
  absolute: {
    ...StyleSheet.absoluteFillObject,
    zIndex: -1,
  },
});

export default ProfileScreen;
