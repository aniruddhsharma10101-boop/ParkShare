// src/screens/details/BookingDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Share,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';

import { bookingService } from '../../services/bookingService';
import { useAuthStore } from '../../store';
import { Booking } from '../../types';
import {
  COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS,
  BOOKING_STATUS_COLORS, BOOKING_STATUS_LABELS,
} from '../../constants';

export default function BookingDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const { bookingId } = route.params;
  const [booking, setBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCancelling, setIsCancelling] = useState(false);

  useEffect(() => { loadBooking(); }, [bookingId]);

  const loadBooking = async () => {
    try {
      const b = await bookingService.getBooking(bookingId);
      setBooking(b);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  const handleCancel = () => {
    Alert.alert('Cancel Booking', 'Are you sure? Cancellation policy applies.', [
      { text: 'Keep Booking', style: 'cancel' },
      {
        text: 'Cancel Booking', style: 'destructive',
        onPress: async () => {
          setIsCancelling(true);
          try {
            await bookingService.cancelBooking(bookingId, 'User requested cancellation');
            await loadBooking();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not cancel booking');
          } finally {
            setIsCancelling(false);
          }
        },
      },
    ]);
  };

  const handleShare = async () => {
    if (!booking) return;
    await Share.share({
      message: `ParkShare Booking #${booking.id.slice(-6).toUpperCase()}\nSpace: ${booking.spaceId}\nFrom: ${format(booking.startTime.toDate(), 'MMM d, h:mm a')} to ${format(booking.endTime.toDate(), 'MMM d, h:mm a')}\nTotal: ₹${booking.totalAmount}`,
    });
  };

  if (isLoading) return <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  if (!booking) return <View style={styles.loading}><Text>Booking not found</Text></View>;

  const start = booking.startTime.toDate();
  const end = booking.endTime.toDate();
  const statusColor = BOOKING_STATUS_COLORS[booking.status] ?? COLORS.textMuted;
  const qrData = bookingService.generateQRData(booking);
  const isRenter = user?.uid === booking.renterId;
  const canCancel = ['pending', 'confirmed'].includes(booking.status);
  const canReview = booking.status === 'completed' && isRenter && !booking.hostReviewId;

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Status header */}
        <View style={[styles.statusHeader, { backgroundColor: statusColor + '15' }]}>
          <View style={[styles.statusIcon, { backgroundColor: statusColor + '25' }]}>
            <Ionicons
              name={
                booking.status === 'confirmed' ? 'checkmark-circle' :
                booking.status === 'completed' ? 'flag' :
                booking.status === 'cancelled' ? 'close-circle' :
                'time'
              }
              size={32}
              color={statusColor}
            />
          </View>
          <Text style={[styles.statusTitle, { color: statusColor }]}>
            {BOOKING_STATUS_LABELS[booking.status]}
          </Text>
          <Text style={styles.bookingRef}>Booking #{booking.id.slice(-6).toUpperCase()}</Text>
        </View>

        {/* QR Code (shown for confirmed/active bookings) */}
        {['confirmed', 'active'].includes(booking.status) && (
          <View style={styles.qrCard}>
            <Text style={styles.qrTitle}>Your Access QR Code</Text>
            <Text style={styles.qrSubtitle}>Show this to the host on arrival</Text>
            <View style={styles.qrContainer}>
              <QRCode value={qrData} size={180} color={COLORS.text} backgroundColor={COLORS.surface} />
            </View>
            <TouchableOpacity style={styles.shareBtn} onPress={handleShare}>
              <Ionicons name="share-outline" size={18} color={COLORS.primary} />
              <Text style={styles.shareBtnText}>Share Booking Details</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Details card */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Booking Details</Text>

          {[
            { icon: 'calendar-outline', label: 'Date', value: format(start, 'EEEE, MMMM d, yyyy') },
            { icon: 'time-outline', label: 'Check-in', value: format(start, 'h:mm a') },
            { icon: 'time-outline', label: 'Check-out', value: format(end, 'h:mm a') },
            { icon: 'hourglass-outline', label: 'Duration', value: `${booking.durationHours} hours` },
          ].map(item => (
            <View key={item.label} style={styles.detailRow}>
              <View style={styles.detailIcon}>
                <Ionicons name={item.icon as any} size={18} color={COLORS.primary} />
              </View>
              <View style={styles.detailContent}>
                <Text style={styles.detailLabel}>{item.label}</Text>
                <Text style={styles.detailValue}>{item.value}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Payment card */}
        <View style={styles.detailsCard}>
          <Text style={styles.cardTitle}>Payment</Text>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Total Paid</Text>
            <Text style={styles.paymentAmount}>₹{booking.totalAmount}</Text>
          </View>
          <View style={styles.paymentRow}>
            <Text style={styles.paymentLabel}>Status</Text>
            <Text style={[styles.paymentStatus, { color: booking.paymentStatus === 'captured' ? COLORS.success : COLORS.warning }]}>
              {booking.paymentStatus?.charAt(0).toUpperCase() + booking.paymentStatus?.slice(1)}
            </Text>
          </View>
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          {canReview && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.reviewBtn]}
              onPress={() => navigation.navigate('ReviewScreen', { bookingId: booking.id, targetId: booking.spaceId, targetType: 'space' })}
            >
              <Ionicons name="star-outline" size={18} color={COLORS.primary} />
              <Text style={styles.reviewBtnText}>Leave a Review</Text>
            </TouchableOpacity>
          )}

          {canCancel && (
            <TouchableOpacity
              style={[styles.actionBtn, styles.cancelBtn, isCancelling && styles.btnDisabled]}
              onPress={handleCancel}
              disabled={isCancelling}
            >
              {isCancelling ? <ActivityIndicator color={COLORS.danger} /> : (
                <>
                  <Ionicons name="close-circle-outline" size={18} color={COLORS.danger} />
                  <Text style={styles.cancelBtnText}>Cancel Booking</Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        <View style={{ height: insets.bottom + SPACING.xl }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: SPACING.md },
  statusHeader: {
    alignItems: 'center', borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl, marginBottom: SPACING.md,
  },
  statusIcon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  statusTitle: { fontSize: FONT_SIZE.xl, fontWeight: '800', marginBottom: 4 },
  bookingRef: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, fontWeight: '600' },
  qrCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, alignItems: 'center', marginBottom: SPACING.md, ...SHADOWS.md },
  qrTitle: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  qrSubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginBottom: SPACING.lg },
  qrContainer: {
    padding: SPACING.md, borderRadius: BORDER_RADIUS.lg, backgroundColor: COLORS.surface,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginTop: SPACING.lg },
  shareBtnText: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontWeight: '600' },
  detailsCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.sm },
  cardTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.xs },
  detailIcon: { width: 36, height: 36, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.primaryLight + '20', alignItems: 'center', justifyContent: 'center' },
  detailContent: {},
  detailLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, fontWeight: '600' },
  detailValue: { fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '600' },
  paymentRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.xs },
  paymentLabel: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  paymentAmount: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.text },
  paymentStatus: { fontSize: FONT_SIZE.base, fontWeight: '700' },
  actions: { gap: SPACING.sm },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, height: 52, borderRadius: BORDER_RADIUS.md, borderWidth: 1.5,
  },
  reviewBtn: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '10' },
  reviewBtnText: { fontSize: FONT_SIZE.base, color: COLORS.primary, fontWeight: '700' },
  cancelBtn: { borderColor: COLORS.danger, backgroundColor: COLORS.danger + '08' },
  cancelBtnText: { fontSize: FONT_SIZE.base, color: COLORS.danger, fontWeight: '700' },
  btnDisabled: { opacity: 0.6 },
});
