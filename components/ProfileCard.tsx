import { ms, s, vs } from "@/utils/scale";
import React, { useState } from "react";
import {
  Image,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Ionicons from "react-native-vector-icons/Ionicons";
import { SvgUri } from "react-native-svg";
import BeautifulAlert from "./BeautifulAlert";

interface BookingDetailsCardProps {
  name: string;
  gender: string;
  age: string;
  date: string; // Format: "YYYY-MM-DD"
  time: string;
  avatarUrl: string;
  email?: string;
  phoneNumber?: string;
  locationUrl?: string;
  address?: string;
  onOpenPress?: () => void;
  showOpenSection?: boolean;
  hasActiveJourney?: boolean;
  currentStep?: number;
  totalSteps?: number;
  statusName?: string; // optional booking status label
}

const BookingDetailsCard: React.FC<BookingDetailsCardProps> = ({
  name,
  gender,
  age,
  date,
  time,
  avatarUrl,
  email,
  phoneNumber,
  locationUrl,
  address,
  onOpenPress,
  showOpenSection,
  hasActiveJourney = false,
  currentStep = 0,
  totalSteps = 5,
  statusName,
}) => {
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

  const handlePhonePress = () => {
    if (phoneNumber) {
      const phoneUrl = `tel:${phoneNumber}`;
      Linking.canOpenURL(phoneUrl)
        .then((supported) => {
          if (supported) {
            Linking.openURL(phoneUrl);
          } else {
            showAlert(
              "Error",
              "Phone dialer is not available on this device",
              "error"
            );
          }
        })
        .catch((err) => {
          console.error("Error opening phone dialer:", err);
          showAlert("Error", "Failed to open phone dialer", "error");
        });
    } else {
      showAlert("No Phone Number", "Phone number is not available", "warning");
    }
  };

  const handleLocationPress = async () => {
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

      if (locationUrl && locationUrl.trim() !== "") {
        let target = locationUrl.trim();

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

      if (address && address.trim() !== "") {
        await openMapsQuery(address);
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
  return (
    <View style={styles.bookingCard}>
      <View style={styles.avatarContainer}>
        {avatarUrl?.endsWith('.svg') ? (
          <SvgUri
            uri={avatarUrl}
            width="100%"
            height="100%"
            onError={() => console.log('SVG failed to load:', avatarUrl)}
          />
        ) : (
          <Image
            source={{ 
              uri: avatarUrl || "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=No+Image" 
            }}
            style={styles.avatarImage}
            defaultSource={{ uri: "https://via.placeholder.com/132x151/E5E7EB/9CA3AF?text=Loading" }}
            onError={() => console.log('Image failed to load:', avatarUrl)}
          />
        )}
      </View>

      <View style={styles.bookingDetails}>
        {(() => {
          const raw = String(statusName ?? "")
            .toLowerCase()
            .trim();
          if (!raw) return null;
          const label = String(statusName ?? "").replace(/_/g, " ");
          const bg =
            raw === "in_progress"
              ? "rgba(59,130,246,0.12)"
              : raw === "completed"
              ? "rgba(34,197,94,0.12)"
              : raw === "cancel" || raw === "canceled" || raw === "cancelled"
              ? "rgba(239,68,68,0.12)"
              : ["assigned", "scheduled", "pending"].includes(raw)
              ? "rgba(234,179,8,0.12)"
              : "rgba(105,65,126,0.12)";
          const color =
            raw === "in_progress"
              ? "#2563EB"
              : raw === "completed"
              ? "#16A34A"
              : raw === "cancel" || raw === "canceled" || raw === "cancelled"
              ? "#DC2626"
              : ["assigned", "scheduled", "pending"].includes(raw)
              ? "#A16207"
              : "#69417E";
          const icon = (
            raw === "in_progress"
              ? "play-circle-outline"
              : raw === "completed"
              ? "checkmark-circle-outline"
              : raw === "cancel" || raw === "canceled" || raw === "cancelled"
              ? "close-circle-outline"
              : ["assigned", "scheduled", "pending"].includes(raw)
              ? "time-outline"
              : "pricetag-outline"
          ) as any;
          return (
            <View
              style={{
                width: "100%",
                flexDirection: "row",
                justifyContent: "flex-end",
                marginBottom: vs(6),
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  paddingVertical: 4,
                  paddingHorizontal: 10,
                  borderRadius: 999,
                  backgroundColor: bg,
                }}
              >
                <Ionicons
                  name={icon}
                  size={14}
                  color={color}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={{
                    fontFamily: "InterMedium",
                    fontSize: ms(12),
                    color,
                    textTransform: "capitalize",
                  }}
                >
                  {label}
                </Text>
              </View>
            </View>
          );
        })()}
        <Text style={styles.name}>{name}</Text>

        <Text style={styles.meta}>
          {gender} | {age} Years
        </Text>
        <View style={styles.metaRow}>
          <Ionicons name="calendar-outline" size={14} color="#6B7280" />
          <Text style={styles.metaWithIcon}>
            {date.split("-").reverse().join("/")}
          </Text>
        </View>
        <View style={styles.metaRow}>
          <Ionicons name="time-outline" size={14} color="#6B7280" />
          <Text style={styles.metaWithIcon}>{time}</Text>
        </View>
        <TouchableOpacity
          style={styles.locationRow}
          onPress={handleLocationPress}
        >
          <Ionicons name="location-outline" size={14} color="#69417E" />
          <Text style={styles.locationLink}>See Location</Text>
        </TouchableOpacity>

        {/* Active Journey Indicator */}
        {hasActiveJourney && currentStep > 0 && (
          <View style={styles.journeyIndicator}>
            <View style={styles.journeyDot} />
            <Text style={styles.journeyText}>
              Journey Active ({currentStep}/{totalSteps})
            </Text>
          </View>
        )}
        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={handlePhonePress}
          >
            <Ionicons name="call-outline" size={18} color="#69417E" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={async () => {
              if (!email || email.trim() === "") {
                showAlert("No Email", "Email is not available", "warning");
                return;
              }

              const to = email.trim();
              const subject = "Regarding your booking"; // default subject
              const body = ""; // default body

              const gmailAppUrl = `googlegmail://co?to=${encodeURIComponent(
                to
              )}&subject=${encodeURIComponent(
                subject
              )}&body=${encodeURIComponent(body)}`; // Gmail app
              const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                to
              )}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(
                body
              )}`; // Gmail web
              const mailtoUrl = `mailto:${encodeURIComponent(
                to
              )}?subject=${encodeURIComponent(
                subject
              )}&body=${encodeURIComponent(body)}`; // Default client

              try {
                // Try Gmail app first
                let supported = await Linking.canOpenURL(gmailAppUrl);
                if (supported) {
                  await Linking.openURL(gmailAppUrl);
                  return;
                }

                // Fallback to default mail client
                supported = await Linking.canOpenURL(mailtoUrl);
                if (supported) {
                  await Linking.openURL(mailtoUrl);
                  return;
                }

                // Final fallback to Gmail web compose
                await Linking.openURL(gmailWebUrl);
              } catch (err) {
                console.error("Error opening email:", err);
                showAlert("Error", "Failed to open email app", "error");
              }
            }}
          >
            <Ionicons name="mail-outline" size={18} color="#69417E" />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.actionButton,
              showOpenSection && { backgroundColor: "#F2C7AC" }, // ✅ conditional style for open state
              hasActiveJourney &&
                !showOpenSection && {
                  backgroundColor: "#E8F5E8",
                  borderWidth: 1,
                  borderColor: "#4CAF50",
                }, // ✅ active journey indicator
            ]}
            onPress={onOpenPress}
          >
            <Ionicons
              name="open-outline"
              size={18}
              color={
                hasActiveJourney && !showOpenSection ? "#4CAF50" : "#69417E"
              }
            />
            {hasActiveJourney && !showOpenSection && (
              <View style={styles.activeJourneyBadge}>
                <Text style={styles.badgeText}>{currentStep}</Text>
              </View>
            )}
          </TouchableOpacity>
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

const styles = StyleSheet.create({
  bookingCard: {
    flexDirection: "row",
    backgroundColor: "rgba(241, 230, 255, 0.2)",
    borderRadius: ms(16),
    padding: ms(12),
    marginBottom: vs(16),
    marginTop: vs(5),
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
    position: "relative",
  },
  journeyIndicator: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: vs(8),
    gap: ms(6),
  },
  journeyDot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
    backgroundColor: "#4CAF50",
  },
  journeyText: {
    fontFamily: "InterMedium",
    fontSize: ms(12),
    color: "#4CAF50",
  },
  activeJourneyBadge: {
    position: "absolute",
    top: -ms(4),
    right: -ms(4),
    backgroundColor: "#4CAF50",
    borderRadius: ms(8),
    width: ms(16),
    height: ms(16),
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFF",
  },
  badgeText: {
    fontFamily: "InterBold",
    fontSize: ms(10),
    color: "#FFF",
  },
});

export default BookingDetailsCard;
