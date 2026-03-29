// src/screens/details/SpaceDetailScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, ActivityIndicator, Dimensions, Alert,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ImageViewing from 'react-native-image-viewing';

import { spaceService } from '../../services/spaceService';
import { reviewService } from '../../services/reviewService';
import { chatService } from '../../services/chatService';
import { useAuthStore } from '../../store';
import { ParkingSpace, Review } from '../../types';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS, SPACE_TYPES, AMENITIES } from '../../constants';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function SpaceDetailScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const { spaceId } = route.params;
  const [space, setSpace] = useState<ParkingSpace | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [showImages, setShowImages] = useState(false);
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  useEffect(() => {
    loadSpace();
  }, [spaceId]);

  const loadSpace = async () => {
    setIsLoading(true);
    try {
      const [s, r] = await Promise.all([
        spaceService.getSpace(spaceId),
        reviewService.getSpaceReviews(spaceId),
      ]);
      setSpace(s);
      setReviews(r);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChat = async () => {
    if (!space || !user) return;
    try {
      const convId = await chatService.getOrCreateConversation(
        user.uid, user.displayName, user.photoURL,
        space.hostId, 'Host', undefined,
      );
      navigation.navigate('Chat', {
        conversationId: convId,
        otherUserId: space.hostId,
        otherUserName: 'Host',
      });
    } catch (err) {
      Alert.alert('Error', 'Could not open chat');
    }
  };

  if (isLoading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }
  if (!space) {
    return <View style={styles.loading}><Text>Space not found</Text></View>;
  }

  const priceLabel = space.pricing.hourly
    ? `₹${space.pricing.hourly}/hr`
    : space.pricing.daily
    ? `₹${space.pricing.daily}/day`
    : `₹${space.pricing.monthly}/month`;

  const spaceTypeLabel = SPACE_TYPES.find(t => t.value === space.spaceType)?.label ?? space.spaceType;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Photos carousel */}
        <View style={styles.photoCarousel}>
          <ScrollView
            horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH))}
          >
            {(space.photos.length > 0 ? space.photos : ['placeholder']).map((photo, i) => (
              <TouchableOpacity key={i} onPress={() => { setActivePhotoIdx(i); setShowImages(true); }}>
                <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
          {space.photos.length > 1 && (
            <View style={styles.photoDots}>
              {space.photos.map((_, i) => (
                <View key={i} style={[styles.dot, i === photoIndex && styles.dotActive]} />
              ))}
            </View>
          )}
          {/* Back button */}
          <TouchableOpacity style={[styles.backBtn, { top: insets.top + 12 }]} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={COLORS.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {/* Title + price */}
          <View style={styles.titleRow}>
            <View style={styles.titleBlock}>
              <Text style={styles.title}>{space.title}</Text>
              <View style={styles.typeChip}>
                <Text style={styles.typeText}>{spaceTypeLabel}</Text>
              </View>
            </View>
            <Text style={styles.price}>{priceLabel}</Text>
          </View>

          {/* Rating */}
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={16} color={COLORS.accent} />
            <Text style={styles.ratingText}>
              {space.rating > 0 ? space.rating.toFixed(1) : 'New'}
            </Text>
            <Text style={styles.ratingCount}>({space.reviewCount} reviews)</Text>
            <View style={styles.dot2} />
            <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.address} numberOfLines={1}>{space.address}</Text>
          </View>

          {/* Pricing breakdown */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pricing</Text>
            {[
              { label: 'Hourly', value: space.pricing.hourly },
              { label: 'Daily', value: space.pricing.daily },
              { label: 'Weekly', value: space.pricing.weekly },
              { label: 'Monthly', value: space.pricing.monthly },
            ].filter(p => p.value).map(p => (
              <View key={p.label} style={styles.priceRow}>
                <Text style={styles.priceLabel}>{p.label}</Text>
                <Text style={styles.priceValue}>₹{p.value}</Text>
              </View>
            ))}
          </View>

          {/* Amenities */}
          {space.amenities.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Amenities</Text>
              <View style={styles.amenitiesGrid}>
                {space.amenities.map(a => {
                  const amenity = AMENITIES.find(x => x.value === a);
                  return (
                    <View key={a} style={styles.amenityItem}>
                      <Ionicons name={amenity?.icon as any ?? 'checkmark'} size={20} color={COLORS.primary} />
                      <Text style={styles.amenityText}>{amenity?.label ?? a}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* Description */}
          {space.description && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>About this space</Text>
              <Text style={styles.description}>{space.description}</Text>
            </View>
          )}

          {/* Map */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Location</Text>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.map}
                provider={PROVIDER_GOOGLE}
                region={{ ...space.location, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
                scrollEnabled={false} zoomEnabled={false}
              >
                <Marker coordinate={space.location} />
              </MapView>
            </View>
            <Text style={styles.address2}>{space.address}</Text>
          </View>

          {/* Reviews */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Reviews ({reviews.length})</Text>
            {reviews.slice(0, 5).map(review => (
              <View key={review.id} style={styles.review}>
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewAvatar}>
                    {review.reviewerPhoto ? (
                      <Image source={{ uri: review.reviewerPhoto }} style={styles.reviewAvatarImg} />
                    ) : (
                      <Text style={styles.reviewAvatarText}>{review.reviewerName[0]}</Text>
                    )}
                  </View>
                  <View>
                    <Text style={styles.reviewerName}>{review.reviewerName}</Text>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Ionicons key={s} name={s <= review.rating ? 'star' : 'star-outline'} size={12} color={COLORS.accent} />
                      ))}
                    </View>
                  </View>
                </View>
                <Text style={styles.reviewText}>{review.comment}</Text>
              </View>
            ))}
            {reviews.length === 0 && (
              <Text style={styles.noReviews}>No reviews yet. Be the first!</Text>
            )}
          </View>

          <View style={{ height: 100 }} />
        </View>
      </ScrollView>

      {/* Bottom CTA */}
      {user?.uid !== space.hostId && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + SPACING.sm }]}>
          <TouchableOpacity style={styles.chatBtn} onPress={handleChat}>
            <Ionicons name="chatbubble-outline" size={20} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.bookBtn}
            onPress={() => navigation.navigate('BookingFlow', { spaceId: space.id })}
          >
            <Text style={styles.bookBtnText}>Book Now · {priceLabel}</Text>
          </TouchableOpacity>
        </View>
      )}

      <ImageViewing
        images={space.photos.map(uri => ({ uri }))}
        imageIndex={activePhotoIdx}
        visible={showImages}
        onRequestClose={() => setShowImages(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  photoCarousel: { height: 280, position: 'relative' },
  photo: { width: SCREEN_WIDTH, height: 280 },
  photoDots: { position: 'absolute', bottom: 12, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotActive: { backgroundColor: '#fff', width: 18 },
  backBtn: {
    position: 'absolute', left: SPACING.md,
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.9)', alignItems: 'center', justifyContent: 'center',
    ...SHADOWS.md,
  },
  content: { padding: SPACING.md },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  titleBlock: { flex: 1, marginRight: SPACING.md },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.text },
  typeChip: { backgroundColor: COLORS.primaryLight + '25', paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: BORDER_RADIUS.full, alignSelf: 'flex-start', marginTop: 4 },
  typeText: { fontSize: FONT_SIZE.xs, color: COLORS.primary, fontWeight: '700' },
  price: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.primary },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: SPACING.md },
  ratingText: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: COLORS.text },
  ratingCount: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  dot2: { width: 3, height: 3, borderRadius: 2, backgroundColor: COLORS.textMuted },
  address: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, flex: 1 },
  card: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, ...SHADOWS.sm },
  cardTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.md },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.xs },
  priceLabel: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  priceValue: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  amenitiesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  amenityItem: { flexDirection: 'row', alignItems: 'center', gap: 6, width: '45%' },
  amenityText: { fontSize: FONT_SIZE.sm, color: COLORS.text },
  description: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, lineHeight: 22 },
  mapContainer: { borderRadius: BORDER_RADIUS.md, overflow: 'hidden', marginBottom: SPACING.sm },
  map: { height: 160 },
  address2: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  review: { paddingVertical: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.border },
  reviewHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.xs },
  reviewAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  reviewAvatarImg: { width: 36, height: 36, borderRadius: 18 },
  reviewAvatarText: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.primary },
  reviewerName: { fontSize: FONT_SIZE.sm, fontWeight: '700', color: COLORS.text },
  starsRow: { flexDirection: 'row', gap: 2, marginTop: 2 },
  reviewText: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, lineHeight: 20 },
  noReviews: { fontSize: FONT_SIZE.base, color: COLORS.textMuted, textAlign: 'center', paddingVertical: SPACING.md },
  footer: {
    flexDirection: 'row', gap: SPACING.md, paddingHorizontal: SPACING.md, paddingTop: SPACING.md,
    backgroundColor: COLORS.surface, borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  chatBtn: {
    width: 52, height: 52, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
  bookBtn: { flex: 1, height: 52, backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  bookBtnText: { color: '#fff', fontSize: FONT_SIZE.base, fontWeight: '700' },
});
