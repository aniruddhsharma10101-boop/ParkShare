// src/screens/details/BookingFlowScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Platform,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarList } from 'react-native-calendars';
import { format, addHours, setHours, setMinutes } from 'date-fns';
import { useStripe } from '@stripe/stripe-react-native';

import { spaceService } from '../../services/spaceService';
import { bookingService } from '../../services/bookingService';
import { paymentService } from '../../services/paymentService';
import { useAuthStore } from '../../store';
import { ParkingSpace } from '../../types';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

const HOURS = Array.from({ length: 24 }, (_, i) => {
  const h = i.toString().padStart(2, '0');
  return { label: `${h}:00`, value: i };
});

export default function BookingFlowScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const { spaceId } = route.params;
  const [space, setSpace] = useState<ParkingSpace | null>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);

  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [startHour, setStartHour] = useState(9);
  const [endHour, setEndHour] = useState(17);

  useEffect(() => {
    spaceService.getSpace(spaceId).then(s => { setSpace(s); setIsLoading(false); });
  }, [spaceId]);

  const getStartTime = (): Date => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return setMinutes(setHours(new Date(y, m - 1, d), startHour), 0);
  };

  const getEndTime = (): Date => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return setMinutes(setHours(new Date(y, m - 1, d), endHour), 0);
  };

  const totalPrice = space ? bookingService.calculatePrice(space, getStartTime(), getEndTime()) : 0;

  const handleStripePayment = async (bookingId: string) => {
    if (!space || !user) return;
    const amountInPaise = Math.round(totalPrice * 100);

    const { clientSecret } = await paymentService.createStripePaymentIntent({
      amount: amountInPaise,
      currency: space.pricing.currency.toLowerCase(),
      bookingId,
    });

    const { error: initError } = await initPaymentSheet({
      paymentIntentClientSecret: clientSecret,
      merchantDisplayName: 'ParkShare',
    });
    if (initError) throw new Error(initError.message);

    const { error: presentError } = await presentPaymentSheet();
    if (presentError) throw new Error(presentError.message);
  };

  const handleRazorpayPayment = async (bookingId: string) => {
    if (!space) return;
    // Razorpay React Native SDK call
    const { orderId, keyId, amount, currency } = await paymentService.createRazorpayOrder({
      amount: Math.round(totalPrice * 100),
      currency: space.pricing.currency,
      bookingId,
    });

    // Open Razorpay checkout
    const { RazorpayCheckout } = await import('react-native-razorpay');
    const options = {
      description: `Parking booking at ${space.title}`,
      image: 'https://your-logo-url.png',
      currency,
      key: keyId,
      amount,
      name: 'ParkShare',
      order_id: orderId,
      prefill: { email: user?.email, contact: user?.phoneNumber },
      theme: { color: COLORS.primary },
    };

    const paymentData = await RazorpayCheckout.open(options);
    await paymentService.verifyRazorpayPayment({
      razorpay_order_id: paymentData.razorpay_order_id,
      razorpay_payment_id: paymentData.razorpay_payment_id,
      razorpay_signature: paymentData.razorpay_signature,
      bookingId,
    });
  };

  const handleBooking = async () => {
    if (!space || !user) return;
    const startTime = getStartTime();
    const endTime = getEndTime();

    if (endHour <= startHour) { Alert.alert('Invalid Time', 'End time must be after start time'); return; }

    setIsProcessing(true);
    try {
      // Check availability
      const isAvailable = await bookingService.checkAvailability(spaceId, startTime, endTime);
      if (!isAvailable) { Alert.alert('Not Available', 'This space is already booked for the selected time'); return; }

      // Create booking (pending)
      const booking = await bookingService.createBooking({ spaceId, space, renterId: user.uid, startTime, endTime });

      // Process payment
      const currency = space.pricing.currency;
      if (currency === 'INR') {
        await handleRazorpayPayment(booking.id);
      } else {
        await handleStripePayment(booking.id);
      }

      navigation.navigate('BookingDetail', { bookingId: booking.id });
    } catch (err: any) {
      if (err.message !== 'cancelled') {
        Alert.alert('Booking Failed', err.message || 'Please try again');
      }
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading || !space) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    <View style={styles.container}>
      {/* Step indicators */}
      <View style={styles.stepBar}>
        {(['Select Date', 'Select Time', 'Confirm') as const].map((label, i) => (
          <React.Fragment key={label}>
            <TouchableOpacity
              style={[styles.stepItem, step === i + 1 && styles.stepActive]}
              onPress={() => step > i + 1 && setStep(i + 1 as any)}
            >
              <View style={[styles.stepCircle, step >= i + 1 && styles.stepCircleActive]}>
                {step > i + 1
                  ? <Ionicons name="checkmark" size={14} color="#fff" />
                  : <Text style={[styles.stepNum, step >= i + 1 && styles.stepNumActive]}>{i + 1}</Text>
                }
              </View>
              <Text style={[styles.stepLabel, step >= i + 1 && styles.stepLabelActive]}>{label}</Text>
            </TouchableOpacity>
            {i < 2 && <View style={[styles.stepLine, step > i + 1 && styles.stepLineActive]} />}
          </React.Fragment>
        ))}
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Step 1: Date */}
        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>Select Date</Text>
            <CalendarList
              onDayPress={day => setSelectedDate(day.dateString)}
              markedDates={{ [selectedDate]: { selected: true, selectedColor: COLORS.primary } }}
              minDate={format(new Date(), 'yyyy-MM-dd')}
              pastScrollRange={0}
              futureScrollRange={3}
              scrollEnabled
              showScrollIndicator
              calendarStyle={styles.calendar}
              theme={{
                selectedDayBackgroundColor: COLORS.primary,
                todayTextColor: COLORS.primary,
                arrowColor: COLORS.primary,
              }}
            />
          </View>
        )}

        {/* Step 2: Time */}
        {step === 2 && (
          <View>
            <Text style={styles.stepTitle}>Select Time on {format(new Date(selectedDate), 'MMM d, yyyy')}</Text>

            <View style={styles.timeCard}>
              <Text style={styles.timeCardLabel}>Start Time</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourRow}>
                {HOURS.map(h => (
                  <TouchableOpacity
                    key={h.value}
                    style={[styles.hourChip, startHour === h.value && styles.hourChipActive]}
                    onPress={() => setStartHour(h.value)}
                  >
                    <Text style={[styles.hourText, startHour === h.value && styles.hourTextActive]}>{h.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.timeCard}>
              <Text style={styles.timeCardLabel}>End Time</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hourRow}>
                {HOURS.filter(h => h.value > startHour).map(h => (
                  <TouchableOpacity
                    key={h.value}
                    style={[styles.hourChip, endHour === h.value && styles.hourChipActive]}
                    onPress={() => setEndHour(h.value)}
                  >
                    <Text style={[styles.hourText, endHour === h.value && styles.hourTextActive]}>{h.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Duration</Text>
                <Text style={styles.summaryValue}>{endHour - startHour} hours</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Rate</Text>
                <Text style={styles.summaryValue}>₹{space.pricing.hourly}/hr</Text>
              </View>
            </View>
          </View>
        )}

        {/* Step 3: Confirm */}
        {step === 3 && (
          <View>
            <Text style={styles.stepTitle}>Confirm Booking</Text>

            <View style={styles.confirmCard}>
              <Text style={styles.confirmSpaceName}>{space.title}</Text>
              <Text style={styles.confirmAddress}>{space.address}</Text>

              {[
                { icon: 'calendar-outline', label: 'Date', value: format(new Date(selectedDate), 'EEEE, MMMM d, yyyy') },
                { icon: 'time-outline', label: 'Time', value: `${HOURS[startHour].label} – ${HOURS[endHour].label}` },
                { icon: 'hourglass-outline', label: 'Duration', value: `${endHour - startHour} hours` },
              ].map(item => (
                <View key={item.label} style={styles.confirmRow}>
                  <Ionicons name={item.icon as any} size={18} color={COLORS.primary} />
                  <View>
                    <Text style={styles.confirmRowLabel}>{item.label}</Text>
                    <Text style={styles.confirmRowValue}>{item.value}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.priceBreakdown}>
              <Text style={styles.priceBreakdownTitle}>Price Breakdown</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>₹{space.pricing.hourly}/hr × {endHour - startHour} hrs</Text>
                <Text style={styles.summaryValue}>₹{totalPrice}</Text>
              </View>
              <View style={[styles.summaryRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>Total</Text>
                <Text style={styles.totalValue}>₹{totalPrice}</Text>
              </View>
            </View>

            <Text style={styles.disclaimer}>
              Payment is processed securely. You can cancel up to 24 hours before the booking.
            </Text>
          </View>
        )}
        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Footer navigation */}
      <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.sm }]}>
        {step > 1 && (
          <TouchableOpacity style={styles.backBtn} onPress={() => setStep(s => (s - 1) as any)}>
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>
        )}
        {step < 3 ? (
          <TouchableOpacity style={styles.nextBtn} onPress={() => setStep(s => (s + 1) as any)}>
            <Text style={styles.nextBtnText}>Continue</Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextBtn, isProcessing && styles.nextBtnDisabled]}
            onPress={handleBooking}
            disabled={isProcessing}
          >
            {isProcessing ? <ActivityIndicator color="#fff" /> : (
              <>
                <Ionicons name="lock-closed-outline" size={18} color="#fff" />
                <Text style={styles.nextBtnText}>Pay ₹{totalPrice}</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  stepBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    padding: SPACING.md, backgroundColor: COLORS.surface,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  stepItem: { alignItems: 'center', gap: 4 },
  stepActive: {},
  stepCircle: {
    width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
    backgroundColor: COLORS.border,
  },
  stepCircleActive: { backgroundColor: COLORS.primary },
  stepNum: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: COLORS.textMuted },
  stepNumActive: { color: '#fff' },
  stepLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600' },
  stepLabelActive: { color: COLORS.primary },
  stepLine: { flex: 1, height: 2, backgroundColor: COLORS.border, marginHorizontal: SPACING.sm, marginBottom: SPACING.md },
  stepLineActive: { backgroundColor: COLORS.primary },
  content: { flex: 1 },
  stepTitle: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.text, padding: SPACING.lg, paddingBottom: SPACING.md },
  calendar: { borderRadius: BORDER_RADIUS.lg },
  timeCard: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginBottom: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  timeCardLabel: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  hourRow: { gap: SPACING.sm, paddingRight: SPACING.sm },
  hourChip: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: BORDER_RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border },
  hourChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  hourText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.text },
  hourTextActive: { color: '#fff' },
  summaryCard: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.xs },
  summaryLabel: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  summaryValue: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  confirmCard: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginBottom: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  confirmSpaceName: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  confirmAddress: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginBottom: SPACING.md },
  confirmRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'flex-start', marginBottom: SPACING.sm },
  confirmRowLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, fontWeight: '600' },
  confirmRowValue: { fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '600' },
  priceBreakdown: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginBottom: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  priceBreakdownTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  totalRow: { borderTopWidth: 1, borderTopColor: COLORS.border, marginTop: SPACING.xs, paddingTop: SPACING.sm },
  totalLabel: { fontSize: FONT_SIZE.md, fontWeight: '800', color: COLORS.text },
  totalValue: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.primary },
  disclaimer: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, textAlign: 'center', paddingHorizontal: SPACING.xl, lineHeight: 18 },
  footer: {
    flexDirection: 'row', gap: SPACING.md, paddingHorizontal: SPACING.md, paddingTop: SPACING.md,
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  backBtn: {
    paddingHorizontal: SPACING.lg, height: 52, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center',
  },
  backBtnText: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  nextBtn: {
    flex: 1, height: 52, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md,
    alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: SPACING.sm,
  },
  nextBtnText: { color: '#fff', fontSize: FONT_SIZE.base, fontWeight: '700' },
  nextBtnDisabled: { opacity: 0.6 },
});
