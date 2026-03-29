// src/screens/main/AddListingScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Image, Alert, ActivityIndicator, Switch,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spaceService } from '../../services/spaceService';
import { useAuthStore } from '../../store';
import { SpaceType, VehicleType, Amenity } from '../../types';
import {
  COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS,
  SPACE_TYPES, AMENITIES, MAX_PHOTOS, DEFAULT_CURRENCY,
} from '../../constants';

export default function AddListingScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const [isLoading, setIsLoading] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceType>('uncovered');
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [instructions, setInstructions] = useState('');
  const [hourlyPrice, setHourlyPrice] = useState('');
  const [dailyPrice, setDailyPrice] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [pinLocation, setPinLocation] = useState<{ latitude: number; longitude: number } | null>(null);

  const pickPhotos = async () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert('Limit reached', `You can add up to ${MAX_PHOTOS} photos`);
      return;
    }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed', 'Please allow photo access'); return; }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: MAX_PHOTOS - photos.length,
    });

    if (!result.canceled) {
      setPhotos(prev => [...prev, ...result.assets.map(a => a.uri)].slice(0, MAX_PHOTOS));
    }
  };

  const useCurrentLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permission needed'); return; }
    const loc = await Location.getCurrentPositionAsync({});
    setPinLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });

    // Reverse geocode
    const [geo] = await Location.reverseGeocodeAsync(loc.coords);
    if (geo) {
      const addr = [geo.streetNumber, geo.street, geo.city, geo.region].filter(Boolean).join(', ');
      setAddress(addr);
    }
  };

  const toggleAmenity = (amenity: Amenity) => {
    setAmenities(prev =>
      prev.includes(amenity) ? prev.filter(a => a !== amenity) : [...prev, amenity],
    );
  };

  const handleSubmit = async () => {
    if (!title.trim()) { Alert.alert('Validation', 'Please enter a title'); return; }
    if (!address.trim()) { Alert.alert('Validation', 'Please enter an address'); return; }
    if (!pinLocation) { Alert.alert('Validation', 'Please set the location on the map'); return; }
    if (photos.length === 0) { Alert.alert('Validation', 'Please add at least one photo'); return; }
    if (!hourlyPrice && !dailyPrice && !monthlyPrice) {
      Alert.alert('Validation', 'Please set at least one price'); return;
    }
    if (!user) return;

    setIsLoading(true);
    try {
      await spaceService.createSpace(
        user.uid,
        {
          title: title.trim(),
          description: description.trim(),
          address: address.trim(),
          location: pinLocation,
          photos: [],
          spaceType,
          vehicleRestrictions: [],
          maxVehicleSize: 'standard',
          pricing: {
            hourly: hourlyPrice ? Number(hourlyPrice) : undefined,
            daily: dailyPrice ? Number(dailyPrice) : undefined,
            monthly: monthlyPrice ? Number(monthlyPrice) : undefined,
            currency: DEFAULT_CURRENCY,
          },
          amenities,
          instructions: instructions.trim(),
          isActive,
          availability: { type: 'always' },
        },
        photos,
      );
      Alert.alert('Success! 🎉', 'Your parking space is now listed', [
        { text: 'OK', onPress: () => { setTitle(''); setDescription(''); setPhotos([]); setAddress(''); setPinLocation(null); setHourlyPrice(''); setDailyPrice(''); setMonthlyPrice(''); } },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to create listing');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>List Your Space</Text>
        <Text style={styles.subtitle}>Earn money by renting out your parking spot</Text>
      </View>

      {/* Photos */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Photos ({photos.length}/{MAX_PHOTOS})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          {photos.map((uri, i) => (
            <View key={i} style={styles.photoContainer}>
              <Image source={{ uri }} style={styles.photo} />
              <TouchableOpacity style={styles.removePhoto} onPress={() => setPhotos(p => p.filter((_, j) => j !== i))}>
                <Ionicons name="close-circle" size={22} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity style={styles.addPhoto} onPress={pickPhotos}>
              <Ionicons name="camera-outline" size={28} color={COLORS.textMuted} />
              <Text style={styles.addPhotoText}>Add Photo</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>

      {/* Basic Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Basic Info</Text>
        <Text style={styles.label}>Title</Text>
        <TextInput style={styles.input} placeholder="e.g., Covered spot near Mumbai Central" placeholderTextColor={COLORS.textMuted} value={title} onChangeText={setTitle} />

        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Describe access instructions, nearby landmarks, etc."
          placeholderTextColor={COLORS.textMuted}
          multiline numberOfLines={4}
          value={description} onChangeText={setDescription}
        />
      </View>

      {/* Location */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location</Text>
        <TextInput style={styles.input} placeholder="Street address" placeholderTextColor={COLORS.textMuted} value={address} onChangeText={setAddress} />
        <TouchableOpacity style={styles.locationBtn} onPress={useCurrentLocation}>
          <Ionicons name="locate-outline" size={18} color={COLORS.primary} />
          <Text style={styles.locationBtnText}>Use my current location</Text>
        </TouchableOpacity>
        <View style={styles.mapContainer}>
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{ latitude: 19.076, longitude: 72.877, latitudeDelta: 0.05, longitudeDelta: 0.05 }}
            region={pinLocation ? { ...pinLocation, latitudeDelta: 0.01, longitudeDelta: 0.01 } : undefined}
            onPress={e => setPinLocation(e.nativeEvent.coordinate)}
          >
            {pinLocation && <Marker coordinate={pinLocation} />}
          </MapView>
          <Text style={styles.mapHint}>Tap on map to pin exact location</Text>
        </View>
      </View>

      {/* Space Type */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Space Type</Text>
        <View style={styles.chipRow}>
          {SPACE_TYPES.map(type => (
            <TouchableOpacity
              key={type.value}
              style={[styles.chip, spaceType === type.value && styles.chipActive]}
              onPress={() => setSpaceType(type.value as SpaceType)}
            >
              <Ionicons name={type.icon as any} size={16} color={spaceType === type.value ? '#fff' : COLORS.text} />
              <Text style={[styles.chipText, spaceType === type.value && styles.chipTextActive]}>{type.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Amenities */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Amenities</Text>
        <View style={styles.chipRow}>
          {AMENITIES.map(a => (
            <TouchableOpacity
              key={a.value}
              style={[styles.chip, amenities.includes(a.value as Amenity) && styles.chipActive]}
              onPress={() => toggleAmenity(a.value as Amenity)}
            >
              <Ionicons name={a.icon as any} size={16} color={amenities.includes(a.value as Amenity) ? '#fff' : COLORS.text} />
              <Text style={[styles.chipText, amenities.includes(a.value as Amenity) && styles.chipTextActive]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Pricing */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pricing (₹)</Text>
        {[
          { label: 'Per Hour', value: hourlyPrice, set: setHourlyPrice, placeholder: 'e.g. 50' },
          { label: 'Per Day', value: dailyPrice, set: setDailyPrice, placeholder: 'e.g. 300' },
          { label: 'Per Month', value: monthlyPrice, set: setMonthlyPrice, placeholder: 'e.g. 3000' },
        ].map(p => (
          <View key={p.label} style={styles.priceRow}>
            <Text style={styles.priceLabel}>{p.label}</Text>
            <View style={styles.priceInput}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.priceValue}
                placeholder={p.placeholder}
                placeholderTextColor={COLORS.textMuted}
                keyboardType="numeric"
                value={p.value}
                onChangeText={p.set}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Instructions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Access Instructions</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Gate code, parking spot number, etc."
          placeholderTextColor={COLORS.textMuted}
          multiline numberOfLines={3}
          value={instructions} onChangeText={setInstructions}
        />
      </View>

      {/* Status toggle */}
      <View style={styles.section}>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.sectionTitle}>Publish Listing</Text>
            <Text style={styles.toggleSubtitle}>Make this space visible to renters</Text>
          </View>
          <Switch value={isActive} onValueChange={setIsActive} trackColor={{ true: COLORS.primary }} />
        </View>
      </View>

      {/* Submit */}
      <View style={[styles.section, { paddingBottom: insets.bottom + SPACING.xl }]}>
        <TouchableOpacity
          style={[styles.submitBtn, isLoading && styles.submitDisabled]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
              <Text style={styles.submitText}>Publish Listing</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { padding: SPACING.lg, paddingBottom: SPACING.md },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, marginTop: 4 },
  section: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginBottom: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4, marginTop: SPACING.sm },
  input: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, height: 48, fontSize: FONT_SIZE.base, color: COLORS.text,
  },
  textarea: { height: 96, paddingTop: SPACING.sm, textAlignVertical: 'top' },
  photoRow: { gap: SPACING.sm, paddingRight: SPACING.sm },
  photoContainer: { position: 'relative' },
  photo: { width: 100, height: 100, borderRadius: BORDER_RADIUS.md },
  removePhoto: { position: 'absolute', top: -8, right: -8 },
  addPhoto: {
    width: 100, height: 100, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  addPhotoText: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted },
  locationBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, marginVertical: SPACING.sm },
  locationBtnText: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontWeight: '600' },
  mapContainer: { borderRadius: BORDER_RADIUS.md, overflow: 'hidden', marginTop: SPACING.sm },
  map: { height: 200 },
  mapHint: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZE.sm, color: COLORS.text, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  priceRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  priceLabel: { fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '600' },
  priceInput: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, height: 44, width: 140,
  },
  currencySymbol: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, marginRight: 4 },
  priceValue: { flex: 1, fontSize: FONT_SIZE.base, color: COLORS.text },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleSubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: 2 },
  submitBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, height: 56,
  },
  submitText: { color: '#fff', fontSize: FONT_SIZE.lg, fontWeight: '700' },
  submitDisabled: { opacity: 0.6 },
});
