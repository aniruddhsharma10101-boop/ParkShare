// src/screens/main/BookingsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format } from 'date-fns';

import { bookingService } from '../../services/bookingService';
import { useAuthStore, useBookingStore } from '../../store';
import { Booking } from '../../types';
import {
  COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS,
  BOOKING_STATUS_COLORS, BOOKING_STATUS_LABELS,
} from '../../constants';

const TABS = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'past', label: 'Past' },
  { key: 'hosting', label: 'Hosting' },
];

export default function BookingsScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { myBookings, hostBookings, setMyBookings, setHostBookings } = useBookingStore();

  const [activeTab, setActiveTab] = useState('upcoming');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    if (!user) return;
    try {
      const [renter, host] = await Promise.all([
        bookingService.getRenterBookings(user.uid),
        bookingService.getHostBookings(user.uid),
      ]);
      setMyBookings(renter);
      setHostBookings(host);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => { loadBookings(); }, [loadBookings]));

  const getFilteredBookings = (): Booking[] => {
    const now = new Date();
    if (activeTab === 'hosting') return hostBookings;
    const filtered = myBookings.filter(b => {
      const end = b.endTime.toDate();
      if (activeTab === 'upcoming') return end >= now && !['cancelled', 'rejected'].includes(b.status);
      return end < now || ['completed', 'cancelled', 'rejected'].includes(b.status);
    });
    return filtered.sort((a, b) =>
      activeTab === 'upcoming'
        ? a.startTime.seconds - b.startTime.seconds
        : b.startTime.seconds - a.startTime.seconds,
    );
  };

  const renderBooking = ({ item }: { item: Booking }) => {
    const start = item.startTime.toDate();
    const end = item.endTime.toDate();
    const statusColor = BOOKING_STATUS_COLORS[item.status] ?? COLORS.textMuted;

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('BookingDetail', { bookingId: item.id })}
        activeOpacity={0.85}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.statusText, { color: statusColor }]}>
              {BOOKING_STATUS_LABELS[item.status]}
            </Text>
          </View>
          <Text style={styles.amount}>₹{item.totalAmount}</Text>
        </View>

        <Text style={styles.spaceId} numberOfLines={1}>Space #{item.spaceId.slice(-6).toUpperCase()}</Text>

        <View style={styles.timeRow}>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Check-in</Text>
            <Text style={styles.timeValue}>{format(start, 'MMM d, h:mm a')}</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color={COLORS.textMuted} />
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Check-out</Text>
            <Text style={styles.timeValue}>{format(end, 'MMM d, h:mm a')}</Text>
          </View>
        </View>

        {item.status === 'completed' && !item.hostReviewId && activeTab !== 'hosting' && (
          <TouchableOpacity
            style={styles.reviewBtn}
            onPress={() => navigation.navigate('ReviewScreen', {
              bookingId: item.id,
              targetId: item.spaceId,
              targetType: 'space',
            })}
          >
            <Ionicons name="star-outline" size={16} color={COLORS.primary} />
            <Text style={styles.reviewBtnText}>Leave a Review</Text>
          </TouchableOpacity>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Bookings</Text>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        {TABS.map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.tabTextActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={getFilteredBookings()}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadBookings(); }} />}
          renderItem={renderBooking}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={52} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No bookings yet</Text>
              <Text style={styles.emptySubtitle}>
                {activeTab === 'hosting'
                  ? 'No one has booked your spaces yet'
                  : 'Find a parking space to get started'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: COLORS.text },
  tabs: {
    flexDirection: 'row', paddingHorizontal: SPACING.lg,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  tab: { paddingVertical: SPACING.md, paddingHorizontal: SPACING.md, marginRight: SPACING.sm },
  tabActive: { borderBottomWidth: 2, borderBottomColor: COLORS.primary },
  tabText: { fontSize: FONT_SIZE.base, fontWeight: '600', color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  list: { padding: SPACING.md, gap: SPACING.md },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: BORDER_RADIUS.full },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: FONT_SIZE.xs, fontWeight: '700' },
  amount: { fontSize: FONT_SIZE.lg, fontWeight: '800', color: COLORS.text },
  spaceId: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  timeBlock: { flex: 1 },
  timeLabel: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, fontWeight: '600', marginBottom: 2 },
  timeValue: { fontSize: FONT_SIZE.sm, color: COLORS.text, fontWeight: '600' },
  reviewBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.xs,
    marginTop: SPACING.md, paddingTop: SPACING.md,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  reviewBtnText: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontWeight: '700' },
  empty: { alignItems: 'center', marginTop: 80, gap: SPACING.sm },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: COLORS.text },
  emptySubtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: SPACING.xl },
});
