/* eslint-disable @typescript-eslint/no-unused-vars */
import { attendanceLogin, getAttendance, uploadDocument } from "@/api/client";
import BeautifulAlert from "@/components/BeautifulAlert";
import { useJourneyStore } from "@/store/useJourneyStore";
import { ms, s, vs } from "@/utils/scale";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";

import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
dayjs.extend(utc);
dayjs.extend(timezone);
export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [type, setType] = useState<CameraType>("front");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    title: "",
    message: "",
    type: "error" as "error" | "success" | "warning" | "info",
  });
  const cameraRef = useRef<CameraView | null>(null);
  const router = useRouter();
  const { setDestinationReached, setImageUploaded, progressToNextStep } =
    useJourneyStore();

  if (!permission?.granted) {
    requestPermission();
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.permissionText}>
          Requesting camera permission...
        </Text>
      </SafeAreaView>
    );
  }

  const takePicture = async () => {
    if (cameraRef.current) {
      setLoading(true);
      try {
        const photo = await cameraRef.current.takePictureAsync();

        // Get image dimensions
        const { width: imageWidth, height: imageHeight } = photo;

        // Calculate face area as percentage of image
        const faceWidthPercent = 0.6; // 60% of image width
        const faceHeightPercent = 0.7; // 80% of image height

        const cropWidth = imageWidth * faceWidthPercent;
        const cropHeight = imageHeight * faceHeightPercent;
        const cropX = (imageWidth - cropWidth) / 2;
        const cropY = (imageHeight - cropHeight) / 2;

        const croppedPhoto = await manipulateAsync(
          photo.uri,
          [
            {
              crop: {
                originX: cropX,
                originY: cropY,
                width: cropWidth,
                height: cropHeight,
              },
            },
          ],
          { compress: 0.8, format: SaveFormat.JPEG }
        );

        setPhotoUri(croppedPhoto.uri);
      } catch (error) {
        console.error("Capture error:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  const confirmPicture = async () => {
    if (!photoUri) return;
    setLoading(true);

    try {
      // Upload the image first
      const fileName = `selfie_${Date.now()}.jpg`;
      const uploadResult = await uploadDocument(
        photoUri,
        fileName,
        "image/jpeg"
      );

      if (
        !uploadResult?.documentId ||
        !Array.isArray(uploadResult.documentId) ||
        uploadResult.documentId.length === 0
      ) {
        throw new Error("Failed to upload image");
      }

      // Extract the S3 URL from the documentId array
      const s3Url = uploadResult.documentId[0];

      // Check existing attendance first
      let attendanceId = null;
      try {
        const existingAttendance = await getAttendance();
        if (existingAttendance?.data && existingAttendance.data._id) {
          attendanceId = existingAttendance.data._id;
        }
      } catch (error) {
        console.log("No existing attendance found");
      }

      // Call attendance login with the S3 URL and optional attendanceId
      if (__DEV__) {
        console.log("=== ATTENDANCE LOGIN DEBUG ===");
        console.log("📤 Calling attendanceLogin with:", {
          s3Url,
          attendanceId,
        });
        console.log("📤 S3 URL type:", typeof s3Url);
        console.log("📤 Attendance ID type:", typeof attendanceId);
      }

      const attendanceResult = await attendanceLogin(s3Url, attendanceId);

      if (__DEV__) {
        console.log("=== ATTENDANCE RESPONSE ===");
        console.log(
          "🔍 Attendance Result:",
          JSON.stringify(attendanceResult, null, 2)
        );
        console.log("🔍 Has data?", !!attendanceResult?.data);
        console.log("🔍 Data type:", typeof attendanceResult?.data);
      }

      // Handle success response
      if (attendanceResult?.data) {
        if (__DEV__) console.log("✅ Success block reached");
        const isLogout = attendanceResult.msg?.includes("logout");

        // Get current Australia time and date
        const now = new Date();
        const currentAusTime = new Intl.DateTimeFormat("en-AU", {
          timeZone: "Australia/Sydney",
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        }).format(now);
        const currentAusDate = new Intl.DateTimeFormat("en-AU", {
          timeZone: "Australia/Sydney",
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(now);

        if (__DEV__) {
          console.log("🕐 Current Australia Time:", currentAusTime);
          console.log("📅 Current Australia Date:", currentAusDate);
          console.log("🔄 Is Logout:", isLogout);
        }

        setAlertConfig({
          visible: true,
          title: "Attendance Marked Successfully",
          message: isLogout
            ? `Logout Time: ${currentAusTime}\nDate: ${currentAusDate}`
            : `Login Time: ${currentAusTime}\nDate: ${currentAusDate}`,
          type: "success",
        });

        // Update journey state when attendance is successful
        setDestinationReached(true);
        setImageUploaded(true);
        progressToNextStep();
      }
    } catch (error: any) {
      console.error("Error processing attendance:", error);

      // Check if it's a server error with specific message
      const serverMessage = error?.response?.data?.msg;

      setAlertConfig({
        visible: true,
        title: "Attendance Failed",
        message:
          serverMessage || "Failed to process attendance. Please try again.",
        type: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const retakePicture = () => {
    setPhotoUri(null);
  };

  const flipCamera = () => {
    setType((prev) => (prev === "back" ? "front" : "back"));
  };

  if (photoUri) {
    // Preview screen
    return (
      <SafeAreaView style={styles.previewContainer}>
        <StatusBar
          translucent
          backgroundColor="transparent"
          barStyle="dark-content"
        />
        <Image
          source={{ uri: photoUri }}
          style={[styles.previewImage, type === "front" && styles.mirrored]}
        />
        <View style={styles.previewControls}>
          <TouchableOpacity onPress={retakePicture} style={styles.retakeBtn}>
            <MaterialCommunityIcons
              name="camera-retake-outline"
              size={32}
              color="#fff"
            />
            {/* <Text style={styles.previewBtnText}>Retake</Text> */}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={confirmPicture}
            style={styles.confirmBtn}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size={32} />
            ) : (
              <Ionicons
                name="checkmark-circle-outline"
                size={32}
                color="#fff"
              />
            )}
          </TouchableOpacity>
        </View>
        <BeautifulAlert
          visible={alertConfig.visible}
          title={alertConfig.title}
          message={alertConfig.message}
          type={alertConfig.type}
          onClose={() => {
            setAlertConfig((prev) => ({ ...prev, visible: false }));
            if (alertConfig.type === "success") {
              router.push({
                pathname: "/home/homePage",
                params: { capturedImage: String(photoUri) },
              });
            }
          }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <CameraView
        style={styles.camera}
        ref={cameraRef}
        facing={type}
        mode="picture"
        pictureSize="1920x1080"
      />
      <View style={styles.overlay}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Attendance Verification</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.centerContent}>
          <View style={styles.faceFrame}>
            <View style={styles.faceOval} />
            <View style={[styles.frameCorner, styles.topLeft]} />
            <View style={[styles.frameCorner, styles.topRight]} />
            <View style={[styles.frameCorner, styles.bottomLeft]} />
            <View style={[styles.frameCorner, styles.bottomRight]} />
          </View>
          <Text style={styles.instructionText}>
            Center your face in the oval
          </Text>
          <Text style={styles.subInstructionText}>
            Keep your face well-lit and look straight ahead
          </Text>
        </View>

        <View style={styles.bottomControls}>
          <View style={styles.controls}>
            <View style={styles.controlPlaceholder} />
            <TouchableOpacity onPress={takePicture} style={styles.captureBtn}>
              {loading ? (
                <ActivityIndicator color="#69417E" size={24} />
              ) : (
                <Ionicons name="camera" size={28} color="#69417E" />
              )}
            </TouchableOpacity>
            {type === "back" && (
              <TouchableOpacity onPress={flipCamera} style={styles.flipBtn}>
                <Ionicons
                  name="camera-reverse-outline"
                  size={24}
                  color="#fff"
                />
              </TouchableOpacity>
            )}
            {type === "front" && <View style={styles.controlPlaceholder} />}
          </View>
        </View>
      </View>
      <BeautifulAlert
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => {
          setAlertConfig((prev) => ({ ...prev, visible: false }));
          if (alertConfig.type === "success") {
            router.push({
              pathname: "/home/homePage",
              params: { capturedImage: String(photoUri) },
            });
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "space-between",
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: vs(30),
    paddingHorizontal: s(20),
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    paddingBottom: vs(15),
  },
  backBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: ms(20),
    padding: ms(8),
  },
  headerTitle: {
    color: "#fff",
    fontSize: ms(18),
    fontFamily: "InterSemiBold",
    fontWeight: "600",
  },
  placeholder: {
    width: ms(40),
  },
  centerContent: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: s(20),
  },
  faceFrame: {
    width: s(220),
    height: vs(280),
    position: "relative",
    marginBottom: vs(30),
    justifyContent: "center",
    alignItems: "center",
  },
  faceOval: {
    position: "absolute",
    width: s(180),
    height: vs(240),
    borderRadius: s(90),
    borderWidth: 2,
    borderColor: "rgba(105, 65, 126, 0.6)",
    borderStyle: "dashed",
  },
  frameCorner: {
    position: "absolute",
    width: s(25),
    height: vs(25),
    borderColor: "#69417E",
    borderWidth: 2,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
  },
  instructionText: {
    textAlign: "center",
    color: "#fff",
    fontSize: ms(16),
    fontFamily: "InterSemiBold",
    fontWeight: "600",
    marginBottom: vs(8),
  },
  subInstructionText: {
    textAlign: "center",
    color: "rgba(255, 255, 255, 0.8)",
    fontSize: ms(14),
    fontFamily: "InterRegular",
  },
  bottomControls: {
    backgroundColor: "rgba(0, 0, 0, 0.3)",
    paddingTop: vs(15),
    paddingBottom: vs(39),
    paddingHorizontal: s(20),
  },
  controls: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  controlPlaceholder: {
    width: ms(50),
  },
  captureBtn: {
    backgroundColor: "#fff",
    width: ms(80),
    height: ms(80),
    borderRadius: ms(40),
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  flipBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: ms(25),
    padding: ms(12),
    borderColor: "rgba(255, 255, 255, 0.3)",
    borderWidth: 1,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: "#000",
  },
  previewImage: {
    flex: 1,
    resizeMode: "cover",
    borderRadius: ms(12),
  },
  previewControls: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: vs(20),
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  mirrored: {
    transform: [{ scaleX: -1 }], // Flip horizontally for front camera preview
  },
  retakeBtn: {
    alignItems: "center",
    padding: ms(12),
    borderRadius: ms(40),
  },
  confirmBtn: {
    alignItems: "center",
    padding: ms(12),
    borderRadius: ms(40),
  },
  previewBtnText: {
    color: "#fff",
    marginTop: vs(4),
    fontSize: ms(13),
  },
  permissionText: {
    fontSize: ms(16),
    textAlign: "center",
    marginTop: vs(30),
    color: "#aaa",
  },
});
