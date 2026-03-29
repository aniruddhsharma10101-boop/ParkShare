// src/screens/details/PaymentMethodsScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { paymentService } from '../../services/paymentService';
import { useAuthStore } from '../../store';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

export default function PaymentMethodsScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const [isConnectingStripe, setIsConnectingStripe] = useState(false);

  const handleConnectStripe = async () => {
    if (!user) return;
    setIsConnectingStripe(true);
    try {
      const { url } = await paymentService.getStripeConnectOnboardingUrl(user.uid);
      await Linking.openURL(url);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not open Stripe onboarding');
    } finally {
      setIsConnectingStripe(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Payout account */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payout Account</Text>
        <Text style={styles.sectionSubtitle}>
          Connect your bank account to receive payments when your space is rented.
        </Text>

        <View style={styles.connectCard}>
          <View style={styles.connectIcon}>
            <Ionicons name="card-outline" size={28} color={COLORS.primary} />
          </View>
          <View style={styles.connectInfo}>
            <Text style={styles.connectTitle}>
              {user?.stripeAccountId ? 'Stripe Account Connected' : 'Connect with Stripe'}
            </Text>
            <Text style={styles.connectSubtitle}>
              {user?.stripeAccountId
                ? 'Payouts are automatically sent after completed bookings.'
                : 'Secure payouts directly to your bank account via Stripe.'}
            </Text>
          </View>
          {user?.stripeAccountId ? (
            <View style={styles.connectedBadge}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.connectBtn, isConnectingStripe && styles.connectBtnDisabled]}
              onPress={handleConnectStripe}
              disabled={isConnectingStripe}
            >
              {isConnectingStripe
                ? <ActivityIndicator size="small" color="#fff" />
                : <Text style={styles.connectBtnText}>Connect</Text>}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Payment Methods for renting */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Payment Methods</Text>
        <Text style={styles.sectionSubtitle}>Saved cards for booking parking spaces.</Text>

        <View style={styles.emptyCard}>
          <Ionicons name="wallet-outline" size={36} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No saved cards</Text>
          <Text style={styles.emptySubtitle}>Cards are saved automatically when you make a payment.</Text>
        </View>
      </View>

      {/* Transaction history link */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Transaction History</Text>
        {[
          { icon: 'shield-checkmark-outline', label: 'Secure payments via Stripe & Razorpay', color: COLORS.success },
          { icon: 'time-outline', label: 'Payouts within 2–5 business days', color: COLORS.primary },
          { icon: 'refresh-outline', label: 'Refunds within 5–7 business days', color: COLORS.accent },
        ].map((item, i) => (
          <View key={i} style={styles.infoRow}>
            <Ionicons name={item.icon as any} size={18} color={item.color} />
            <Text style={styles.infoText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: SPACING.md },
  section: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  sectionSubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginBottom: SPACING.md, lineHeight: 20 },
  connectCard: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.surfaceAlt, borderRadius: BORDER_RADIUS.md, padding: SPACING.md },
  connectIcon: {
    width: 52, height: 52, borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primaryLight + '20', alignItems: 'center', justifyContent: 'center',
  },
  connectInfo: { flex: 1 },
  connectTitle: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  connectSubtitle: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary, marginTop: 3, lineHeight: 16 },
  connectedBadge: {},
  connectBtn: {
    backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
  },
  connectBtnText: { color: '#fff', fontSize: FONT_SIZE.sm, fontWeight: '700' },
  connectBtnDisabled: { opacity: 0.6 },
  emptyCard: { alignItems: 'center', padding: SPACING.xl, gap: SPACING.sm },
  emptyTitle: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  emptySubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, textAlign: 'center' },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, paddingVertical: SPACING.sm },
  infoText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, flex: 1 },
});
