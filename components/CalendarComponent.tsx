/* eslint-disable react-hooks/exhaustive-deps */
import { ms, s, vs } from "@/utils/scale";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Calendar } from "react-native-calendars";
import Ionicons from "react-native-vector-icons/Ionicons";

interface Booking {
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

interface CalendarComponentProps {
  isExpanded: boolean;
  bookings?: Booking[];
  showMonthYear?: boolean;
  withBackgroundColor?: boolean;
  onDateChange?: (date: Date) => void;
  selectedDate?: Date;
  selectedRange?: { startDate: Date | null; endDate: Date | null };
  disablePastNavigation?: boolean;
  disableFutureNavigation?: boolean;
}

const CalendarComponent: React.FC<CalendarComponentProps> = ({
  isExpanded,
  bookings = [],
  showMonthYear = false,
  withBackgroundColor = false,
  onDateChange,
  selectedDate,
  selectedRange,
  disablePastNavigation = false,
  disableFutureNavigation = false,
}) => {
  // Today
  const today = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);
  const todayStr = today.toISOString().split("T")[0];

  const [visibleDate, setVisibleDate] = useState<Date>(selectedDate || today);
  const [weekOffset, setWeekOffset] = useState(0);

  // Reset only when expand/collapse changes
  useEffect(() => {
    if (!isExpanded) {
      setVisibleDate(selectedDate || today);
      setWeekOffset(0);
    }
  }, [isExpanded]);

  // Get bookings for selected date
  const selectedDateStr = selectedDate ? `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}` : todayStr;
  const selectedDateBookings = bookings.filter(b => b.date === selectedDateStr);

  // Week calculation
  const getWeekDates = (baseDate: Date, offset = 0) => {
    const startOfWeek = new Date(baseDate);
    const dow = startOfWeek.getDay(); // Sun=0, Mon=1...
    const deltaToMonday = dow === 0 ? -6 : 1 - dow;
    startOfWeek.setDate(startOfWeek.getDate() + deltaToMonday + offset * 7);

    const week: Date[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(
        startOfWeek.getFullYear(),
        startOfWeek.getMonth(),
        startOfWeek.getDate() + i
      );
      week.push(d);
    }
    return week;
  };

  // Marked bookings
  const markedDates = useMemo(() => {
    const marks: { [key: string]: any } = {};
    bookings.forEach((b) => {
      marks[b.date] = { marked: true, dotColor: "#69417E" };
    });

    // Add disabled styling for past dates when disablePastNavigation is true
    if (disablePastNavigation) {
      const currentWeekDates = getWeekDates(today, 0);
      const currentWeekStrings = currentWeekDates.map(date => 
        `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
      );
      
      // Mark past dates (not in current week) as disabled
      const currentDate = new Date(today);
      for (let i = 0; i < 60; i++) { // Check last 60 days
        currentDate.setDate(currentDate.getDate() - 1);
        const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
        if (!currentWeekStrings.includes(dateStr)) {
          marks[dateStr] = {
            ...marks[dateStr],
            disabled: true,
            disableTouchEvent: true,
            textColor: '#d3d3d3'
          };
        }
      }
    }

    // Mark selected date
    if (selectedDate) {
      const selectedStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, '0')}-${String(selectedDate.getDate()).padStart(2, '0')}`;
      marks[selectedStr] = {
        ...marks[selectedStr],
        selected: true,
        selectedColor: "#69417E",
        selectedTextColor: "#FFF"
      };
    }

    if (selectedRange?.startDate) {
      const start = selectedRange.startDate;
      const end = selectedRange.endDate || start;

      const startStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      const endStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;

      const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
      const endDate = new Date(end.getFullYear(), end.getMonth(), end.getDate());
      
      while (cur <= endDate) {
        const ds = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
        marks[ds] = {
          selected: true,
          selectedColor: "#69417E",
          selectedTextColor: "#FFF",
          ...(ds === startStr && { startingDay: true }),
          ...(ds === endStr && { endingDay: true }),
        };
        cur.setDate(cur.getDate() + 1);
      }
    }

    return marks;
  }, [bookings, selectedRange, selectedDate, disablePastNavigation, today]);

  const currentWeekDates = getWeekDates(today, weekOffset);
  // Show month based on today's date when weekOffset is 0, otherwise use the week's date
  const displayDate = weekOffset === 0 ? today : currentWeekDates[3]; // Use middle of week for other weeks
  const formattedMonthYear = displayDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
  const daysOfWeek = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

  const renderCalendarContent = () => (
    <>
      {isExpanded ? (
        <Calendar
          onDayPress={(day) => {
            const d = new Date(day.year, day.month - 1, day.day);
            
            // Allow dates in current week when disablePastNavigation is true
            if (disablePastNavigation) {
              const currentWeekDates = getWeekDates(today, 0);
              const clickedDateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              const isInCurrentWeek = currentWeekDates.some(weekDate => {
                const weekDateStr = `${weekDate.getFullYear()}-${String(weekDate.getMonth() + 1).padStart(2, '0')}-${String(weekDate.getDate()).padStart(2, '0')}`;
                return weekDateStr === clickedDateStr;
              });
              
              if (!isInCurrentWeek && d < today) return;
            }
            
            if (disableFutureNavigation && d > today) return;
            setVisibleDate(d);
            onDateChange?.(d);
          }}
          current={selectedRange?.startDate ? `${selectedRange.startDate.getFullYear()}-${String(selectedRange.startDate.getMonth() + 1).padStart(2, '0')}-${String(selectedRange.startDate.getDate()).padStart(2, '0')}` : `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`}
          firstDay={1}
          markedDates={markedDates}
          renderArrow={(direction) => (
            <Ionicons
              name={direction === "left" ? "chevron-back" : "chevron-forward"}
              size={ms(20)}
              color="#69417E"
            />
          )}
          disableArrowLeft={false}
          onPressArrowLeft={(subtractMonth) => {
            const now = new Date();
            const currentMonth = now.getMonth();
            const currentYear = now.getFullYear();

            if (
              visibleDate.getFullYear() > currentYear ||
              (visibleDate.getFullYear() === currentYear &&
                visibleDate.getMonth() > currentMonth)
            ) {
              subtractMonth();
              setVisibleDate(
                new Date(
                  visibleDate.getFullYear(),
                  visibleDate.getMonth() - 1,
                  1
                )
              );
            }
          }}
          onPressArrowRight={(addMonth) => {
            addMonth();
            setVisibleDate(
              new Date(visibleDate.getFullYear(), visibleDate.getMonth() + 1, 1)
            );
          }}
          onMonthChange={(m) => {
            setVisibleDate(new Date(m.year, m.month - 1, 1));
          }}
        />
      ) : (
        <View>
          {/* Week header with arrows */}
          <View style={styles.weekHeader}>
            <TouchableOpacity
              disabled={disablePastNavigation && weekOffset <= -1}
              onPress={() => {
                if (!disablePastNavigation || weekOffset > -1) {
                  setWeekOffset((prev) => prev - 1);
                }
              }}
              style={[
                styles.arrowButton,
                (disablePastNavigation && weekOffset <= -1) && styles.arrowDisabled,
              ]}
            >
              <Ionicons name="chevron-back" size={20} color="#69417E" />
            </TouchableOpacity>

            <Text style={styles.monthText}>{formattedMonthYear}</Text>

            <TouchableOpacity
              disabled={disableFutureNavigation && weekOffset >= 0}
              onPress={() => {
                if (!disableFutureNavigation) {
                  setWeekOffset((prev) => prev + 1);
                }
              }}
              style={[
                styles.arrowButton,
                disableFutureNavigation && weekOffset >= 0 && styles.arrowDisabled,
              ]}
            >
              <Ionicons name="chevron-forward" size={20} color="#69417E" />
            </TouchableOpacity>
          </View>

          {/* Week days */}
          <View style={styles.weekContainer}>
            {currentWeekDates.map((date, index) => {
              const dateStart = new Date(
                date.getFullYear(),
                date.getMonth(),
                date.getDate()
              );

              const isSelected =
                (selectedDate
                  ? new Date(
                      selectedDate.getFullYear(),
                      selectedDate.getMonth(),
                      selectedDate.getDate()
                    )
                  : today
                ).getTime() === dateStart.getTime();

              // Compare using local date (avoid UTC shifting)
              const localDateStr = `${date.getFullYear()}-${String(
                date.getMonth() + 1
              ).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
              const hasBooking = bookings.some((b) => b.date === localDateStr);

              return (
                <TouchableOpacity
                  key={index}
                  onPress={() => {
                    const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
                    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                    
                    // Allow clicking dates in current week and future weeks only
                    if (disablePastNavigation && weekOffset < -1) return;
                    // Prevent selecting future dates when disableFutureNavigation is true
                    if (disableFutureNavigation && dateStart > todayStart) return;
                    
                    setVisibleDate(date);
                    onDateChange?.(new Date(date));
                  }}
                  style={styles.weekDateContainer}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.dateDayWrapper,
                      isSelected && styles.currentDateDayWrapper,
                    ]}
                  >
                    <Text
                      style={[
                        styles.weekDayText,
                        isSelected && styles.currentWeekText,
                      ]}
                    >
                      {daysOfWeek[index].slice(0, 1)}
                    </Text>
                    <Text
                      style={[
                        styles.weekDateText,
                        isSelected && styles.currentWeekText,
                      ]}
                    >
                      {date.getDate()}
                    </Text>
                    {hasBooking && <View style={styles.bookingDot} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </>
  );

  const renderBookingSlots = () => {
    // Only show booking slots when withBackgroundColor is true (BookingScreen)
    if (!withBackgroundColor || selectedDateBookings.length === 0) return null;

    return (
      <View style={styles.bookingSlotsContainer}>
        <Text style={styles.slotsTitle}>Bookings for {selectedDate?.toLocaleDateString()}</Text>
        {selectedDateBookings.map((booking) => (
          <View key={booking.id} style={styles.bookingSlot}>
            <View style={styles.timeSlot}>
              <Text style={styles.timeText}>{booking.details.time}</Text>
              {booking.slotStatusLabel && (
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(booking.slotStatusLabel) }]}>
                  <Text style={[styles.statusText, { color: getStatusTextColor(booking.slotStatusLabel) }]}>
                    {booking.slotStatusLabel.replace(/_/g, ' ')}
                  </Text>
                </View>
              )}
            </View>
            <View style={styles.bookingInfo}>
              <Text style={styles.clientName}>{booking.details.name}</Text>
              <Text style={styles.clientDetails}>{booking.details.gender} | {booking.details.age} Years</Text>
            </View>
          </View>
        ))}
      </View>
    );
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "in_progress": return "rgba(59,130,246,0.12)";
      case "completed": return "rgba(34,197,94,0.12)";
      case "cancel":
      case "canceled":
      case "cancelled": return "rgba(248, 38, 38, 0.12)";
      case "assigned":
      case "scheduled":
      case "pending": return "rgba(234,179,8,0.12)";
      default: return "rgba(105,65,126,0.12)";
    }
  };

  const getStatusTextColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "in_progress": return "#2563EB";
      case "completed": return "#16A34A";
      case "cancel":
      case "canceled":
      case "cancelled": return "#DC2626";
      case "assigned":
      case "scheduled":
      case "pending": return "#A16207";
      default: return "#69417E";
    }
  };

  return (
    <View style={styles.calendarWrapper}>
      {withBackgroundColor ? (
        <LinearGradient
          colors={["#F6E8FF", "#FAF5FF"]}
          style={styles.gradientBackground}
        >
          {renderCalendarContent()}
          {renderBookingSlots()}
        </LinearGradient>
      ) : (
        <View style={styles.calendarContainer}>
          {renderCalendarContent()}
          {renderBookingSlots()}
        </View>
      )}
    </View>
  );
};

export default CalendarComponent;

const styles = StyleSheet.create({
  calendarWrapper: {
    width: "100%",
    marginBottom: vs(16),
    borderRadius: ms(16),
    overflow: "hidden",
  },
  calendarContainer: {
    width: "100%",
    borderRadius: ms(16),
    padding: s(12),
  },
  gradientBackground: {
    padding: s(12),
    borderRadius: ms(16),
    width: "100%",
  },
  weekHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: vs(8),
  },
  arrowButton: {
    padding: s(6),
  },
  arrowDisabled: {
    opacity: 0.3,
  },
  weekContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekDateContainer: {
    alignItems: "center",
    flex: 1,
  },
  dateDayWrapper: {
    alignItems: "center",
    paddingVertical: vs(6),
    paddingHorizontal: s(8),
  },
  currentDateDayWrapper: {
    backgroundColor: "#F1E6FF",
    borderRadius: ms(20),
  },
  weekDayText: {
    fontFamily: "InterRegular",
    fontSize: ms(12),
    color: "#6B7280",
  },
  weekDateText: {
    fontFamily: "InterMedium",
    fontSize: ms(16),
    color: "#000",
    marginTop: vs(2),
  },
  currentWeekText: {
    color: "#69417E",
  },
  bookingDot: {
    width: ms(4),
    height: ms(4),
    backgroundColor: "rgba(105, 65, 126, 1)",
    borderRadius: ms(3),
    marginTop: vs(1),
  },
  monthText: {
    fontFamily: "InterSemiBold",
    fontSize: ms(16),
    color: "#111827",
  },
  bookingSlotsContainer: {
    marginTop: vs(16),
    paddingTop: vs(16),
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
  },
  slotsTitle: {
    fontFamily: "InterSemiBold",
    fontSize: ms(14),
    color: "#374151",
    marginBottom: vs(12),
  },
  bookingSlot: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(241, 230, 255, 0.3)",
    borderRadius: ms(12),
    padding: s(12),
    marginBottom: vs(8),
  },
  timeSlot: {
    minWidth: s(80),
    alignItems: "flex-start",
  },
  timeText: {
    fontFamily: "InterSemiBold",
    fontSize: ms(12),
    color: "#69417E",
    marginBottom: vs(4),
  },
  statusBadge: {
    paddingVertical: vs(2),
    paddingHorizontal: s(6),
    borderRadius: ms(8),
  },
  statusText: {
    fontFamily: "InterMedium",
    fontSize: ms(9),
    textTransform: "capitalize",
  },
  bookingInfo: {
    flex: 1,
    marginLeft: s(12),
  },
  clientName: {
    fontFamily: "InterSemiBold",
    fontSize: ms(13),
    color: "#1F2937",
    marginBottom: vs(2),
  },
  clientDetails: {
    fontFamily: "InterRegular",
    fontSize: ms(11),
    color: "#6B7280",
  },
});
