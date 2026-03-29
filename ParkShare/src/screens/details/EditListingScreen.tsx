// src/screens/details/EditListingScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  TouchableOpacity, Image, Alert, ActivityIndicator, Switch,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spaceService } from '../../services/spaceService';
import { useAuthStore } from '../../store';
import { ParkingSpace, SpaceType, Amenity } from '../../types';
import {
  COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS,
  SPACE_TYPES, AMENITIES, MAX_PHOTOS,
} from '../../constants';

export default function EditListingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const { spaceId } = route.params;
  const [space, setSpace] = useState<ParkingSpace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [spaceType, setSpaceType] = useState<SpaceType>('uncovered');
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [instructions, setInstructions] = useState('');
  const [hourlyPrice, setHourlyPrice] = useState('');
  const [dailyPrice, setDailyPrice] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [photos, setPhotos] = useState<string[]>([]);

  useEffect(() => {
    loadSpace();
  }, [spaceId]);

  const loadSpace = async () => {
    try {
      const s = await spaceService.getSpace(spaceId);
      if (s) {
        setSpace(s);
        setTitle(s.title);
        setDescription(s.description);
        setSpaceType(s.spaceType);
        setAmenities(s.amenities);
        setInstructions(s.instructions);
        setHourlyPrice(s.pricing.hourly?.toString() ?? '');
        setDailyPrice(s.pricing.daily?.toString() ?? '');
        setMonthlyPrice(s.pricing.monthly?.toString() ?? '');
        setIsActive(s.isActive);
        setPhotos(s.photos);
      }
    } catch (err) {
      Alert.alert('Error', 'Could not load listing');
    } finally {
      setIsLoading(false);
    }
  };

  const addPhotos = async () => {
    if (photos.length >= MAX_PHOTOS) { Alert.alert('Limit reached', `Max ${MAX_PHOTOS} photos`); return; }
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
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

  const toggleAmenity = (a: Amenity) => {
    setAmenities(prev => prev.includes(a) ? prev.filter(x => x !== a) : [...prev, a]);
  };

  const handleDelete = () => {
    Alert.alert('Delete Listing', 'This action cannot be undone. Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          setIsSaving(true);
          try {
            await spaceService.deleteSpace(spaceId);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Could not delete listing');
          } finally {
            setIsSaving(false);
          }
        },
      },
    ]);
  };

  const handleSave = async () => {
    if (!title.trim()) { Alert.alert('Validation', 'Please enter a title'); return; }
    setIsSaving(true);
    try {
      const newPhotoUris = photos.filter(p => p.startsWith('file://') || p.startsWith('content://'));
      await spaceService.updateSpace(
        spaceId,
        {
          title: title.trim(),
          description: description.trim(),
          spaceType,
          amenities,
          instructions: instructions.trim(),
          pricing: {
            hourly: hourlyPrice ? Number(hourlyPrice) : undefined,
            daily: dailyPrice ? Number(dailyPrice) : undefined,
            monthly: monthlyPrice ? Number(monthlyPrice) : undefined,
            currency: space?.pricing.currency ?? 'INR',
          },
          isActive,
        },
        newPhotoUris.length > 0 ? photos : undefined,
      );
      Alert.alert('Saved!', 'Your listing has been updated.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save changes');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Photos */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Photos ({photos.length}/{MAX_PHOTOS})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoRow}>
          {photos.map((uri, i) => (
            <View key={i} style={styles.photoWrap}>
              <Image source={{ uri }} style={styles.photo} />
              <TouchableOpacity style={styles.removePhoto} onPress={() => setPhotos(p => p.filter((_, j) => j !== i))}>
                <Ionicons name="close-circle" size={22} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity style={styles.addPhoto} onPress={addPhotos}>
              <Ionicons name="add" size={28} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </ScrollView>
      </View>

      {/* Title & Description */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Details</Text>
        <Text style={styles.label}>Title</Text>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholderTextColor={COLORS.textMuted} />
        <Text style={styles.label}>Description</Text>
        <TextInput
          style={[styles.input, styles.textarea]} value={description} onChangeText={setDescription}
          multiline numberOfLines={4} textAlignVertical="top" placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {/* Space Type */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Space Type</Text>
        <View style={styles.chipRow}>
          {SPACE_TYPES.map(t => (
            <TouchableOpacity
              key={t.value}
              style={[styles.chip, spaceType === t.value && styles.chipActive]}
              onPress={() => setSpaceType(t.value as SpaceType)}
            >
              <Ionicons name={t.icon as any} size={15} color={spaceType === t.value ? '#fff' : COLORS.text} />
              <Text style={[styles.chipText, spaceType === t.value && styles.chipTextActive]}>{t.label}</Text>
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
              <Ionicons name={a.icon as any} size={15} color={amenities.includes(a.value as Amenity) ? '#fff' : COLORS.text} />
              <Text style={[styles.chipText, amenities.includes(a.value as Amenity) && styles.chipTextActive]}>{a.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Pricing */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pricing (₹)</Text>
        {[
          { label: 'Hourly', value: hourlyPrice, set: setHourlyPrice },
          { label: 'Daily', value: dailyPrice, set: setDailyPrice },
          { label: 'Monthly', value: monthlyPrice, set: setMonthlyPrice },
        ].map(p => (
          <View key={p.label} style={styles.priceRow}>
            <Text style={styles.priceLabel}>{p.label}</Text>
            <View style={styles.priceInput}>
              <Text style={styles.currencySymbol}>₹</Text>
              <TextInput
                style={styles.priceValue} keyboardType="numeric"
                value={p.value} onChangeText={p.set} placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>
        ))}
      </View>

      {/* Instructions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Access Instructions</Text>
        <TextInput
          style={[styles.input, styles.textarea]} value={instructions} onChangeText={setInstructions}
          multiline numberOfLines={3} textAlignVertical="top" placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {/* Active toggle */}
      <View style={styles.section}>
        <View style={styles.toggleRow}>
          <View>
            <Text style={styles.sectionTitle}>Listing Active</Text>
            <Text style={styles.toggleSub}>Visible to renters when on</Text>
          </View>
          <Switch value={isActive} onValueChange={setIsActive} trackColor={{ true: COLORS.primary }} />
        </View>
      </View>

      {/* Buttons */}
      <View style={[styles.section, { paddingBottom: insets.bottom + SPACING.xl }]}>
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.btnDisabled]}
          onPress={handleSave} disabled={isSaving}
        >
          {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Changes</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} disabled={isSaving}>
          <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          <Text style={styles.deleteBtnText}>Delete Listing</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  section: {
    backgroundColor: COLORS.surface, marginHorizontal: SPACING.md,
    marginBottom: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm,
  },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 4, marginTop: SPACING.sm },
  input: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, height: 48, fontSize: FONT_SIZE.base, color: COLORS.text,
  },
  textarea: { height: 96, paddingTop: SPACING.sm, textAlignVertical: 'top' },
  photoRow: { gap: SPACING.sm },
  photoWrap: { position: 'relative' },
  photo: { width: 100, height: 100, borderRadius: BORDER_RADIUS.md },
  removePhoto: { position: 'absolute', top: -8, right: -8 },
  addPhoto: {
    width: 100, height: 100, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },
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
  toggleSub: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: 2 },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, height: 52,
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
  },
  saveBtnText: { color: '#fff', fontSize: FONT_SIZE.md, fontWeight: '700' },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    borderWidth: 1.5, borderColor: COLORS.danger + '50', borderRadius: BORDER_RADIUS.md, height: 52,
    backgroundColor: COLORS.danger + '08',
  },
  deleteBtnText: { color: COLORS.danger, fontSize: FONT_SIZE.base, fontWeight: '700' },
  btnDisabled: { opacity: 0.6 },
});
