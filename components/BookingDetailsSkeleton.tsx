import { ms, s, vs } from "@/utils/scale";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Skeleton from "react-native-reanimated-skeleton";

const BookingDetailsSkeleton: React.FC = () => {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <Skeleton
          containerStyle={{ flex: 1 }}
          isLoading={true}
          boneColor="#E1D9E8"
          highlightColor="#F3EDF7"
          animationType="shiver"
          animationDirection="horizontalLeft"
          layout={[
            // Header: back button + title
            {
              flexDirection: "row" as const,
              alignItems: "center",
              marginBottom: vs(12),
              children: [
                {
                  width: s(34),
                  height: s(34),
                  borderRadius: s(17),
                  marginRight: s(12),
                },
                { width: 160, height: 20 },
              ],
            },

            // Profile card area: avatar (left) + details (right)
            {
              flexDirection: "row" as const,
              alignItems: "flex-start",
              marginBottom: vs(16),
              children: [
                // Avatar
                {
                  width: s(132),
                  height: vs(151),
                  borderRadius: ms(10),
                  marginRight: s(12),
                },

                // Right column (name, meta, calendar/time rows, location, journey, actions)
                {
                  flex: 1,
                  children: [
                    { width: 140, height: 16, marginBottom: vs(8) }, // name
                    { width: 110, height: 12, marginBottom: vs(10) }, // gender/age

                    // Calendar row
                    {
                      flexDirection: "row" as const,
                      alignItems: "center",
                      marginBottom: vs(6),
                      children: [
                        {
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          marginRight: s(6),
                        },
                        { width: "60%", height: 12 },
                      ],
                    },
                    // Time row
                    {
                      flexDirection: "row" as const,
                      alignItems: "center",
                      marginBottom: vs(10),
                      children: [
                        {
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          marginRight: s(6),
                        },
                        { width: "50%", height: 12 },
                      ],
                    },
                    // Location row (link style)
                    {
                      flexDirection: "row" as const,
                      alignItems: "center",
                      marginBottom: vs(12),
                      children: [
                        {
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          marginRight: s(6),
                        },
                        { width: 90, height: 12 },
                      ],
                    },
                    // Journey indicator (optional visual hint)
                    {
                      flexDirection: "row" as const,
                      alignItems: "center",
                      marginBottom: vs(8),
                      children: [
                        {
                          width: 8,
                          height: 8,
                          borderRadius: 4,
                          marginRight: s(6),
                        },
                        { width: 140, height: 12 },
                      ],
                    },
                    // Actions row (call, mail, open)
                    {
                      flexDirection: "row" as const,
                      alignItems: "center",
                      gap: 12,
                      children: [
                        { width: 36, height: 36, borderRadius: 18 },
                        { width: 36, height: 36, borderRadius: 18 },
                        { width: 36, height: 36, borderRadius: 18 },
                      ],
                    },
                  ],
                },
              ],
            },

            // Tabs container + tabs
            {
              marginBottom: vs(16),
              children: [
                // Simulate tab pill row
                {
                  flexDirection: "row" as const,
                  gap: 10,
                  marginBottom: vs(8),
                  children: [
                    { width: 72, height: 28, borderRadius: 8 },
                    { width: 108, height: 28, borderRadius: 8 },
                    { width: 104, height: 28, borderRadius: 8 },
                    { width: 90, height: 28, borderRadius: 8 },
                    { width: 120, height: 28, borderRadius: 8 },
                  ],
                },
              ],
            },

            // Content box: label + value groups
            {
              padding: s(16),
              borderRadius: ms(16),
              marginBottom: vs(16),
              children: [
                { width: 140, height: 12, marginBottom: vs(6) }, // label
                { width: "90%", height: 14, marginBottom: vs(10) }, // value

                { width: 120, height: 12, marginBottom: vs(6) }, // label
                { width: "70%", height: 14, marginBottom: vs(10) }, // value

                { width: 120, height: 12, marginBottom: vs(6) }, // label
                { width: "85%", height: 14 }, // value
              ],
            },
          ]}
        />
      </ScrollView>

      {/* Bottom slider button placeholder */}
      <View style={styles.bottomButton}>
        <Skeleton
          isLoading
          layout={[{ width: "100%", height: vs(56), borderRadius: vs(28) }]}
          boneColor="#E1D9E8"
          highlightColor="#F3EDF7"
        />
      </View>
    </View>
  );
};

export default BookingDetailsSkeleton;

const styles = StyleSheet.create({
  wrapper: {
    marginTop: vs(30),
    flex: 1,
    backgroundColor: "#fff", // Matches bookingDetails container background
  },
  container: {
    padding: s(16),
    paddingTop: vs(20),
    paddingBottom: vs(100),
  },
  bottomButton: {
    position: "absolute",
    left: s(18),
    right: s(18),
    bottom: vs(49),
  },
});
