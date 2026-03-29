// src/screens/details/ReviewScreen.tsx
import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import StarRating from 'react-native-star-rating-widget';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { reviewService } from '../../services/reviewService';
import { useAuthStore } from '../../store';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

export default function ReviewScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const { bookingId, targetId, targetType } = route.params;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    if (!user) return;
    if (!comment.trim()) { Alert.alert('Please write a comment'); return; }
    setIsLoading(true);
    try {
      await reviewService.createReview({
        bookingId, reviewerId: user.uid,
        reviewerName: user.displayName, reviewerPhoto: user.photoURL,
        targetId, targetType, rating, comment: comment.trim(),
      });
      Alert.alert('Thanks!', 'Your review has been submitted.', [{ text: 'OK', onPress: () => navigation.goBack() }]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not submit review');
    } finally {
      setIsLoading(false);
    }
  };

  const labels = ['Terrible', 'Bad', 'OK', 'Good', 'Excellent'];

  return (
    <View style={[styles.container, { paddingTop: insets.top + SPACING.md }]}>
      <View style={styles.content}>
        <Text style={styles.title}>How was your experience?</Text>
        <Text style={styles.subtitle}>Your honest review helps the community</Text>

        <View style={styles.ratingCard}>
          <StarRating rating={rating} onChange={setRating} starSize={40} color={COLORS.accent} />
          <Text style={styles.ratingLabel}>{labels[rating - 1]}</Text>
        </View>

        <View style={styles.inputCard}>
          <Text style={styles.label}>Tell us more</Text>
          <TextInput
            style={styles.textarea}
            placeholder="Share details about your experience..."
            placeholderTextColor={COLORS.textMuted}
            multiline numberOfLines={5}
            value={comment} onChangeText={setComment}
            textAlignVertical="top"
          />
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitDisabled]}
          onPress={handleSubmit} disabled={isLoading}
        >
          {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit Review</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.lg },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.xs },
  subtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, marginBottom: SPACING.xl },
  ratingCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.xl, alignItems: 'center', gap: SPACING.sm, ...SHADOWS.sm, marginBottom: SPACING.md },
  ratingLabel: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: COLORS.text },
  inputCard: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm, marginBottom: SPACING.md },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.sm },
  textarea: { fontSize: FONT_SIZE.base, color: COLORS.text, minHeight: 120, borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md, padding: SPACING.md },
  submitBtn: { backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, height: 52, alignItems: 'center', justifyContent: 'center' },
  submitText: { color: '#fff', fontSize: FONT_SIZE.md, fontWeight: '700' },
  submitDisabled: { opacity: 0.6 },
});

// ─────────────────────────────────────────────────────────────────────────────
// src/screens/details/EditListingScreen.tsx
// Re-uses AddListingScreen logic but pre-populates from existing space
// ─────────────────────────────────────────────────────────────────────────────
export { default as EditListingScreen } from '../main/AddListingScreen'; // swap with full impl as needed

// ─────────────────────────────────────────────────────────────────────────────
// src/screens/details/PaymentMethodsScreen.tsx
// ─────────────────────────────────────────────────────────────────────────────
import React2 from 'react';
import { View as View2, Text as Text2, StyleSheet as SS2 } from 'react-native';
export function PaymentMethodsScreen() {
  return (
    <View2 style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text2 style={{ fontSize: 16, color: COLORS.textSecondary }}>Payment methods coming soon</Text2>
    </View2>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// src/screens/details/SettingsScreen.tsx
// ─────────────────────────────────────────────────────────────────────────────
export function SettingsScreen() {
  return (
    <View2 style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Text2 style={{ fontSize: 16, color: COLORS.textSecondary }}>Settings coming soon</Text2>
    </View2>
  );
}

export default ReviewScreen;
