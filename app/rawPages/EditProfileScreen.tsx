import {
  getCarrierProfile,
  updateCarrierProfile,
  uploadDocument,
} from "@/api/client";
import StarW from "@/assets/StarW.svg";
import LoadingScreen from "@/components/LoadingScreen";
import * as DocumentPicker from "expo-document-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Dropdown } from "react-native-element-dropdown";
import Modal from "react-native-modal";
import Skeleton from "react-native-reanimated-skeleton";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { ms, s, vs } from "react-native-size-matters";
import Toast from "react-native-toast-message";
import Ionicons from "react-native-vector-icons/Ionicons";

const genderOptions = [
  { label: "Male", value: "Male" },
  { label: "Female", value: "Female" },
  { label: "Other", value: "Other" },
];

// Helper function to convert gender codes to full names
const mapGenderToFullName = (gender?: string) => {
  if (!gender) return "";
  const genderLower = gender.toLowerCase();
  if (genderLower === "f" || genderLower === "female") return "Female";
  if (genderLower === "m" || genderLower === "male") return "Male";
  if (genderLower === "o" || genderLower === "other") return "Other";
  return gender; // return as-is if no mapping found
};

const EditProfileScreen = () => {
  const params = useLocalSearchParams<{
    name?: string;
    email?: string;
    gender?: string;
    dob?: string;
    profileImage?: string;
    phone?: string;
  }>();
  const insets = useSafeAreaInsets();

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [name, setName] = useState(params.name || "");
  const [email, setEmail] = useState(params.email || "");
  const [phone, setPhone] = useState(params.phone || "");
  const [gender, setGender] = useState(
    mapGenderToFullName(params.gender) || ""
  );
  const [age, setAge] = useState("");
  const [isFocus, setIsFocus] = useState(false);

  // image state
  const [profileImageUri, setProfileImageUri] = useState<string | undefined>(
    (params.profileImage as string) || undefined
  );
  // keep original image to restore on discard
  const originalProfileImageRef = useRef<string | undefined>(
    (params.profileImage as string) || undefined
  );
  const [showImageModal, setShowImageModal] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | undefined>(
    undefined
  );
  const [selectedImageAsset, setSelectedImageAsset] = useState<
    { uri: string; name?: string; mimeType?: string } | undefined
  >(undefined);

  const openImagePicker = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["image/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled) return;
      const file = result.assets?.[0];
      if (!file) return;
      // use uri for preview and store asset for upload
      setLocalPreview(file.uri);
      setSelectedImageAsset({
        uri: file.uri,
        name: file.name,
        mimeType: file.mimeType as any,
      });
      setShowImageModal(true);
    } catch (_) {
      // no-op
    }
  };

  useEffect(() => {
    // derive age if dob passed
    if (params.dob) {
      const dob = new Date(params.dob);
      if (!isNaN(dob.getTime())) {
        const today = new Date();
        let a = today.getFullYear() - dob.getFullYear();
        const m = today.getMonth() - dob.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) a--;
        setAge(String(a));
      }
    }

    const load = async () => {
      try {
        setIsLoading(true);
        const res = await getCarrierProfile();
        const d = res?.data ?? {};

        // Only update if params don't have values, otherwise keep params values
        if (!params.name) setName(d?.name || "");
        if (!params.email) setEmail(d?.email || "");
        if (!params.gender) setGender(mapGenderToFullName(d?.gender) || "");

        // For phone, prioritize params first, then API data
        if (!params.phone && d?.mobileNumber) {
          setPhone(String(d.mobileNumber));
        }

        if (!age && d?.DOB) {
          const dd = new Date(d.DOB);
          if (!isNaN(dd.getTime())) {
            const today = new Date();
            let a = today.getFullYear() - dd.getFullYear();
            const m = today.getMonth() - dd.getMonth();
            if (m < 0 || (m === 0 && today.getDate() < dd.getDate())) a--;
            setAge(String(a));
          }
        }
      } catch (_) {
        // keep params as fallback
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <StatusBar
        barStyle="dark-content"
        backgroundColor="rgba(224,233,247, 0.4)"
      />

      <LinearGradient
        colors={["rgba(224,233,247, 0.3)", "rgba(239,219,244, 0.5)"]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={styles.gradient}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Profile</Text>
        </View>

        <View style={styles.starWrapper}>
          <StarW width={128} height={128} />
        </View>

        {isLoading ? (
          <Skeleton
            containerStyle={styles.card}
            isLoading
            boneColor="#E1D9E8"
            highlightColor="#F3EDF7"
            animationType="shiver"
            animationDirection="horizontalLeft"
            layout={[
              {
                width: 100,
                height: 100,
                borderRadius: 50,
                alignSelf: "center",
                marginBottom: vs(20),
              },
              { width: 120, height: 14, marginBottom: vs(6) },
              {
                width: "100%",
                height: 44,
                borderRadius: 10,
                marginBottom: vs(10),
              },
              { width: 80, height: 14, marginBottom: vs(6) },
              {
                width: "100%",
                height: 44,
                borderRadius: 10,
                marginBottom: vs(10),
              },
              { width: 120, height: 14, marginBottom: vs(6) },
              {
                width: "100%",
                height: 44,
                borderRadius: 10,
                marginBottom: vs(16),
              },
              {
                flexDirection: "row" as const,
                justifyContent: "space-between",
                children: [
                  {
                    flex: 0.48,
                    children: [
                      { width: 80, height: 14, marginBottom: vs(6) },
                      { width: "100%", height: 44, borderRadius: 10 },
                    ],
                  },
                  {
                    flex: 0.48,
                    children: [
                      { width: 60, height: 14, marginBottom: vs(6) },
                      { width: "100%", height: 44, borderRadius: 10 },
                    ],
                  },
                ],
              },
            ]}
          />
        ) : (
          <>
            <View style={styles.card}>
              {/* Avatar with overlay actions */}
              <View style={styles.avatarWrapper}>
                <Image
                  source={{
                    uri:
                      localPreview ||
                      profileImageUri ||
                      (params.profileImage as string) ||
                      "https://randomuser.me/api/portraits/women/44.jpg",
                  }}
                  style={styles.avatar}
                />
                <TouchableOpacity
                  style={styles.cameraBadge}
                  onPress={openImagePicker}
                >
                  <Ionicons name="camera" size={18} color="#fff" />
                </TouchableOpacity>
                {localPreview && (
                  <TouchableOpacity
                    style={styles.clearBadge}
                    onPress={() => {
                      // Discard selected photo and restore original
                      setLocalPreview(undefined);
                      setSelectedImageAsset(undefined);
                      setProfileImageUri(originalProfileImageRef.current);
                      Toast.show({ type: "info", text1: "Photo discarded" });
                    }}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Preview modal */}
              <Modal
                isVisible={showImageModal}
                onBackdropPress={() => setShowImageModal(false)}
                onBackButtonPress={() => setShowImageModal(false)}
              >
                <View style={styles.modalContent}>
                  {localPreview ? (
                    <Image
                      source={{ uri: localPreview }}
                      style={styles.modalImage}
                    />
                  ) : null}
                  <Text style={styles.modalTitle}>Use this photo?</Text>
                  <View style={styles.modalActions}>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalCancel]}
                      onPress={() => {
                        setShowImageModal(false);
                        setLocalPreview(undefined);
                      }}
                    >
                      <Text style={styles.modalButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.modalButton, styles.modalConfirm]}
                      onPress={() => {
                        setProfileImageUri(localPreview);
                        setShowImageModal(false);
                      }}
                    >
                      <Text style={[styles.modalButtonText, { color: "#fff" }]}>
                        Use
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Modal>

              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
              />

              <View style={styles.row}>
                <View style={styles.half}>
                  <Text style={styles.label}>Gender</Text>
                  <View style={styles.dropdownContainer}>
                    <Dropdown
                      style={[
                        styles.input,
                        isFocus && { borderColor: "#69417E" },
                      ]}
                      placeholderStyle={styles.placeholderStyle}
                      selectedTextStyle={styles.selectedTextStyle}
                      itemTextStyle={styles.itemTextStyle}
                      data={genderOptions}
                      labelField="label"
                      valueField="value"
                      placeholder="Select Gender"
                      value={gender}
                      onFocus={() => setIsFocus(true)}
                      onBlur={() => setIsFocus(false)}
                      onChange={(item) => {
                        setGender(item.value);
                        setIsFocus(false);
                      }}
                      mode="default"
                      dropdownPosition="auto"
                      renderItem={(item) => {
                        if (!item || !item.label) return null;
                        return (
                          <View style={styles.dropdownItem}>
                            <Text style={styles.itemTextStyle}>
                              {item.label}
                            </Text>
                          </View>
                        );
                      }}
                    />
                  </View>
                </View>
                <View style={styles.half}>
                  <Text style={styles.label}>Age</Text>
                  <TextInput
                    style={styles.input}
                    value={age}
                    onChangeText={setAge}
                  />
                </View>
              </View>
              <View style={styles.bottomAccent} />
            </View>

            <TouchableOpacity
              style={[styles.saveButton, isSaving && styles.saveButtonLoading]}
              disabled={isSaving}
              onPress={async () => {
                // Validate fields (only those the API accepts now)
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (email && !emailRegex.test(email)) {
                  Toast.show({ type: "error", text1: "Enter a valid email" });
                  return;
                }
                if (
                  phone &&
                  phone.replace(/\D/g, "").length > 0 &&
                  phone.replace(/\D/g, "").length < 7
                ) {
                  Toast.show({
                    type: "error",
                    text1: "Enter a valid phone number",
                  });
                  return;
                }
                if (
                  gender &&
                  ![
                    "Male",
                    "Female",
                    "Other",
                    "M",
                    "F",
                    "O",
                    "male",
                    "female",
                    "other",
                  ].includes(gender)
                ) {
                  Toast.show({ type: "error", text1: "Select a valid gender" });
                  return;
                }

                setIsSaving(true);
                try {
                  // Build payload only with changed fields that backend currently accepts
                  const payload: any = {};
                  if (email && email !== (params.email || ""))
                    payload.email = email;
                  if (
                    gender &&
                    gender !== (mapGenderToFullName(params.gender) || "")
                  )
                    payload.gender = gender;
                  if (phone && phone !== (params.phone || ""))
                    payload.mobileNumber = phone;

                  // Upload local image (if any) to obtain URL
                  if (
                    selectedImageAsset &&
                    localPreview &&
                    !/^https?:\/\//i.test(localPreview)
                  ) {
                    try {
                      const fileName =
                        selectedImageAsset.name || `profile_${Date.now()}.jpg`;
                      const mimeType =
                        selectedImageAsset.mimeType || "image/jpeg";
                      const uploadRes = await uploadDocument(
                        selectedImageAsset.uri,
                        fileName,
                        mimeType
                      );
                      const docId = uploadRes?.documentId;
                      const uploadedUrl = Array.isArray(docId)
                        ? docId[0]
                        : docId;
                      if (uploadedUrl) {
                        payload.profileImage = uploadedUrl;
                        Toast.show({
                          type: "success",
                          text1: "Image uploaded successfully",
                        });
                      } else {
                        Toast.show({
                          type: "error",
                          text1: "Image upload failed",
                          text2: "No URL returned",
                        });
                        return;
                      }
                    } catch (err: any) {
                      Toast.show({
                        type: "error",
                        text1: "Image upload failed",
                        text2: err?.message || "",
                      });
                      return;
                    }
                  } else if (
                    profileImageUri &&
                    /^https?:\/\//i.test(profileImageUri)
                  ) {
                    payload.profileImage = profileImageUri;
                  }

                  if (Object.keys(payload).length === 0) {
                    Toast.show({ type: "info", text1: "No changes to save" });
                    return;
                  }

                  const res = await updateCarrierProfile(payload);
                  Toast.show({
                    type: "success",
                    text1: res?.msg || "Profile updated",
                  });
                  try {
                    await getCarrierProfile();
                  } catch {}
                  router.back();
                } catch (e: any) {
                  Toast.show({
                    type: "error",
                    text1: "Update failed",
                    text2: e?.message || "",
                  });
                } finally {
                  setIsSaving(false);
                }
              }}
            >
              {isSaving ? (
                <LoadingScreen size="xs" style={styles.buttonLoader} />
              ) : (
                <Text style={styles.saveText}>Save</Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </LinearGradient>
    </SafeAreaView>
  );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  gradient: {
    borderBottomLeftRadius: ms(40),
    borderBottomRightRadius: ms(40),
    paddingBottom: vs(150),
    paddingHorizontal: s(2),
  },
  starWrapper: {
    position: "absolute",
    top: vs(30),
    right: s(10),
    zIndex: -1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: s(16),
    gap: s(61),
    marginTop: vs(3),
  },
  backButton: {
    width: s(34),
    height: s(34),
    borderRadius: s(22),
    backgroundColor: "#fff",
    borderColor: "#fff",
    borderWidth: 0.3,
    justifyContent: "center",
    alignItems: "center",
    marginRight: s(20),
  },
  headerTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(18),
    fontWeight: "600",
  },
  card: {
    backgroundColor: "#fff",
    marginHorizontal: s(10),
    marginTop: vs(36),
    borderRadius: ms(16),
    padding: s(29),
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.07,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 8 },
    overflow: "visible",
    position: "relative",
  },
  bottomAccent: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: vs(6),
    backgroundColor: "#FFD347",
    borderBottomLeftRadius: ms(16),
    borderBottomRightRadius: ms(16),
  },
  avatarWrapper: {
    alignSelf: "center",
    marginBottom: vs(20),
  },
  avatar: {
    width: ms(100),
    height: ms(100),
    borderRadius: 99,
    borderWidth: 2,
    borderColor: "#FFD700",
  },
  cameraBadge: {
    position: "absolute",
    right: -2,
    bottom: -2,
    width: ms(32),
    height: ms(32),
    borderRadius: 16,
    backgroundColor: "#69417E",
    alignItems: "center",
    justifyContent: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  clearBadge: {
    position: "absolute",
    left: -2,
    top: -2,
    width: ms(26),
    height: ms(26),
    borderRadius: 13,
    backgroundColor: "#E53935",
    alignItems: "center",
    justifyContent: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: ms(12),
    padding: s(16),
  },
  modalImage: {
    width: "100%",
    height: vs(240),
    borderRadius: ms(10),
    marginBottom: vs(12),
  },
  modalTitle: {
    fontSize: ms(16),
    fontWeight: "600",
    textAlign: "center",
    marginBottom: vs(12),
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: s(10),
  },
  modalButton: {
    flex: 1,
    paddingVertical: vs(12),
    borderRadius: 99,
    alignItems: "center",
  },
  modalCancel: {
    backgroundColor: "#F3EDF7",
  },
  modalConfirm: {
    backgroundColor: "#69417E",
  },
  modalButtonText: {
    color: "#333",
    fontSize: ms(14),
    fontWeight: "600",
  },
  label: {
    fontSize: ms(13),
    fontWeight: "500",
    color: "#333",
    marginBottom: vs(4),
    marginTop: vs(10),
  },
  input: {
    backgroundColor: "#FAFAFA",
    borderRadius: ms(10),
    paddingHorizontal: s(11),
    paddingVertical: vs(13),
    fontSize: ms(13),
    borderColor: "#ddd",
    borderWidth: 1,
  },
  disabledInput: {
    backgroundColor: "#F5F5F5",
    color: "#999",
    borderColor: "#E0E0E0",
  },
  placeholderStyle: {
    fontSize: ms(13),
    color: "#999",
  },
  selectedTextStyle: {
    fontSize: ms(13),
    color: "#333",
  },
  itemTextStyle: {
    fontSize: ms(13),
    color: "#333",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  half: {
    flex: 0.48,
  },
  saveButton: {
    backgroundColor: "#69417E",
    paddingVertical: vs(14),
    marginHorizontal: s(16),
    marginTop: vs(44),
    borderRadius: 99,
    alignItems: "center",
  },
  saveText: {
    color: "#fff",
    fontSize: ms(16),
    fontWeight: "600",
  },
  saveButtonLoading: {
    backgroundColor: "#FFFFFF",
  },
  buttonLoader: {
    flex: 0,
    height: vs(20),
  },
  dropdownContainer: {
    position: "relative",
    zIndex: 1000,
  },
  dropdownItem: {
    paddingHorizontal: s(11),
    paddingVertical: vs(10),
    borderBottomWidth: 0.5,
    borderBottomColor: "#eee",
  },
  dropdownList: {
    position: "absolute",
    top: vs(50),
    left: 0,
    right: 0,
    backgroundColor: "#FAFAFA",
    borderRadius: ms(10),
    borderColor: "#ddd",
    borderWidth: 1,
    maxHeight: vs(150),
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 1001,
  },
});
