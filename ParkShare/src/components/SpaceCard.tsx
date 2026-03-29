// src/components/SpaceCard.tsx
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ParkingSpace } from '../types';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS, SPACE_TYPES } from '../constants';

interface Props {
  space: ParkingSpace & { distance?: number };
  onPress: () => void;
  onClose?: () => void;
  showClose?: boolean;
  horizontal?: boolean;
}

export default function SpaceCard({ space, onPress, onClose, showClose, horizontal }: Props) {
  const priceLabel = space.pricing.hourly
    ? `₹${space.pricing.hourly}/hr`
    : space.pricing.daily
    ? `₹${space.pricing.daily}/day`
    : `₹${space.pricing.monthly}/mo`;

  const typeLabel = SPACE_TYPES.find(t => t.value === space.spaceType)?.label ?? space.spaceType;

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.9}>
      <View style={horizontal ? styles.horizontalLayout : styles.verticalLayout}>
        {/* Photo */}
        <View style={[styles.photoContainer, horizontal && styles.photoHorizontal]}>
          {space.photos?.[0] ? (
            <Image source={{ uri: space.photos[0] }} style={styles.photo} resizeMode="cover" />
          ) : (
            <View style={[styles.photo, styles.photoPlaceholder]}>
              <Ionicons name="car-outline" size={32} color={COLORS.textMuted} />
            </View>
          )}
          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{typeLabel}</Text>
          </View>
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.titleRow}>
            <Text style={styles.title} numberOfLines={1}>{space.title}</Text>
            {showClose && onClose && (
              <TouchableOpacity onPress={onClose}>
                <Ionicons name="close" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.addressRow}>
            <Ionicons name="location-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.address} numberOfLines={1}>{space.address}</Text>
          </View>

          <View style={styles.metaRow}>
            {space.rating > 0 ? (
              <View style={styles.ratingChip}>
                <Ionicons name="star" size={12} color={COLORS.accent} />
                <Text style={styles.rating}>{space.rating.toFixed(1)}</Text>
              </View>
            ) : (
              <View style={styles.ratingChip}>
                <Text style={styles.newLabel}>New</Text>
              </View>
            )}

            {space.distance !== undefined && (
              <View style={styles.distanceChip}>
                <Ionicons name="navigate-outline" size={12} color={COLORS.textMuted} />
                <Text style={styles.distance}>
                  {space.distance < 1
                    ? `${Math.round(space.distance * 1000)}m`
                    : `${space.distance.toFixed(1)}km`}
                </Text>
              </View>
            )}

            <Text style={styles.price}>{priceLabel}</Text>
          </View>

          {/* Amenities row */}
          {space.amenities.length > 0 && (
            <View style={styles.amenitiesRow}>
              {space.amenities.slice(0, 3).map(a => (
                <View key={a} style={styles.amenityDot}>
                  <Ionicons name={
                    a === 'ev_charging' ? 'flash-outline' :
                    a === 'security_camera' ? 'videocam-outline' :
                    a === 'gated' ? 'lock-closed-outline' :
                    'checkmark-outline'
                  } size={11} color={COLORS.primary} />
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, overflow: 'hidden', ...SHADOWS.md },
  verticalLayout: {},
  horizontalLayout: { flexDirection: 'row' },
  photoContainer: { position: 'relative' },
  photoHorizontal: { width: 120 },
  photo: { width: '100%', height: 160 },
  photoPlaceholder: { alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.surfaceAlt },
  typeBadge: {
    position: 'absolute', top: SPACING.sm, left: SPACING.sm,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm, paddingVertical: 3,
  },
  typeBadgeText: { fontSize: 10, color: '#fff', fontWeight: '700' },
  content: { padding: SPACING.md, flex: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  title: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text, flex: 1, marginRight: 8 },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginBottom: SPACING.sm },
  address: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary, flex: 1 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  ratingChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  rating: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: COLORS.text },
  newLabel: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: COLORS.secondary },
  distanceChip: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  distance: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted },
  price: { fontSize: FONT_SIZE.sm, fontWeight: '800', color: COLORS.primary, marginLeft: 'auto' },
  amenitiesRow: { flexDirection: 'row', gap: 4, marginTop: SPACING.sm },
  amenityDot: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: COLORS.primaryLight + '20', alignItems: 'center', justifyContent: 'center',
  },
});
