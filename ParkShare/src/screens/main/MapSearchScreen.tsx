// src/screens/main/MapSearchScreen.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  FlatList, ActivityIndicator, Modal, ScrollView, Dimensions,
} from 'react-native';
import MapView, { Marker, Callout, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { spaceService } from '../../services/spaceService';
import { useSpaceStore } from '../../store';
import { ParkingSpace, SpaceType } from '../../types';
import {
  COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS,
  SPACE_TYPES, DEFAULT_SEARCH_RADIUS, DEFAULT_MAP_DELTA,
} from '../../constants';
import SpaceCard from '../../components/SpaceCard';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function MapSearchScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);

  const { searchResults, searchFilters, isSearching, setSearchResults, updateSearchFilters, setSearching } = useSpaceStore();

  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [selectedSpace, setSelectedSpace] = useState<ParkingSpace | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [region, setRegion] = useState<Region>({
    latitude: 21.1702,
    longitude: 72.8311,
    latitudeDelta: DEFAULT_MAP_DELTA,
    longitudeDelta: DEFAULT_MAP_DELTA,
  });

  useEffect(() => {
    requestLocationAndSearch();
  }, []);

  const requestLocationAndSearch = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;

      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;

      const newRegion = { latitude, longitude, latitudeDelta: DEFAULT_MAP_DELTA, longitudeDelta: DEFAULT_MAP_DELTA };
      setRegion(newRegion);
      mapRef.current?.animateToRegion(newRegion, 1000);

      updateSearchFilters({ latitude, longitude });
      await doSearch(latitude, longitude);
    } catch (err) {
      console.error('Location error:', err);
    }
  };

  const doSearch = useCallback(async (lat?: number, lng?: number) => {
    setSearching(true);
    try {
      const results = await spaceService.searchSpaces({
        ...searchFilters,
        latitude: lat ?? searchFilters.latitude,
        longitude: lng ?? searchFilters.longitude,
      });
      setSearchResults(results);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  }, [searchFilters]);

  const handleRegionChangeComplete = (newRegion: Region) => {
    setRegion(newRegion);
    updateSearchFilters({ latitude: newRegion.latitude, longitude: newRegion.longitude });
  };

  const formatPrice = (space: ParkingSpace) => {
    const price = space.pricing.hourly ?? space.pricing.daily ?? 0;
    const unit = space.pricing.hourly ? '/hr' : '/day';
    const sym = space.pricing.currency === 'INR' ? '₹' : '$';
    return `${sym}${price}${unit}`;
  };

  return (
    <View style={styles.container}>
      {/* Search bar */}
      <View style={[styles.searchBar, { top: insets.top + SPACING.sm }]}>
        <View style={styles.searchInput}>
          <Ionicons name="search" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchText}
            placeholder="Search location..."
            placeholderTextColor={COLORS.textMuted}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={() => doSearch()}
          />
          {isSearching && <ActivityIndicator size="small" color={COLORS.primary} />}
        </View>
        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilters(true)}>
          <Ionicons name="options-outline" size={22} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* View toggle */}
      <View style={[styles.viewToggle, { top: insets.top + 68 }]}>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'map' && styles.toggleActive]}
          onPress={() => setViewMode('map')}
        >
          <Ionicons name="map-outline" size={16} color={viewMode === 'map' ? '#fff' : COLORS.text} />
          <Text style={[styles.toggleText, viewMode === 'map' && styles.toggleTextActive]}>Map</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.toggleBtn, viewMode === 'list' && styles.toggleActive]}
          onPress={() => setViewMode('list')}
        >
          <Ionicons name="list-outline" size={16} color={viewMode === 'list' ? '#fff' : COLORS.text} />
          <Text style={[styles.toggleText, viewMode === 'list' && styles.toggleTextActive]}>List</Text>
        </TouchableOpacity>
      </View>

      {/* Map */}
      {viewMode === 'map' && (
        <>
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFillObject}
            provider={PROVIDER_GOOGLE}
            region={region}
            onRegionChangeComplete={handleRegionChangeComplete}
            showsUserLocation
            showsMyLocationButton={false}
          >
            {searchResults.map(space => (
              <Marker
                key={space.id}
                coordinate={{ latitude: space.location.latitude, longitude: space.location.longitude }}
                onPress={() => setSelectedSpace(space)}
              >
                <View style={[styles.marker, selectedSpace?.id === space.id && styles.markerSelected]}>
                  <Text style={[styles.markerText, selectedSpace?.id === space.id && styles.markerTextSelected]}>
                    {formatPrice(space)}
                  </Text>
                </View>
              </Marker>
            ))}
          </MapView>

          {/* My location button */}
          <TouchableOpacity
            style={[styles.myLocationBtn, { bottom: selectedSpace ? 280 : 100 }]}
            onPress={requestLocationAndSearch}
          >
            <Ionicons name="locate" size={22} color={COLORS.primary} />
          </TouchableOpacity>

          {/* Results count */}
          {!isSearching && (
            <View style={styles.resultsCount}>
              <Text style={styles.resultsCountText}>{searchResults.length} spaces found</Text>
            </View>
          )}

          {/* Space card preview */}
          {selectedSpace && (
            <View style={styles.previewCard}>
              <SpaceCard
                space={selectedSpace}
                onPress={() => navigation.navigate('SpaceDetail', { spaceId: selectedSpace.id })}
                onClose={() => setSelectedSpace(null)}
                showClose
              />
            </View>
          )}
        </>
      )}

      {/* List view */}
      {viewMode === 'list' && (
        <View style={[styles.listContainer, { paddingTop: insets.top + 120 }]}>
          {isSearching ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Finding spaces...</Text>
            </View>
          ) : (
            <FlatList
              data={searchResults}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <SpaceCard
                  space={item}
                  onPress={() => navigation.navigate('SpaceDetail', { spaceId: item.id })}
                />
              )}
              ListEmptyComponent={
                <View style={styles.empty}>
                  <Ionicons name="car-outline" size={48} color={COLORS.textMuted} />
                  <Text style={styles.emptyTitle}>No spaces found</Text>
                  <Text style={styles.emptySubtitle}>Try adjusting your filters or search area</Text>
                </View>
              }
            />
          )}
        </View>
      )}

      {/* Filter Modal */}
      <FilterModal
        visible={showFilters}
        filters={searchFilters}
        onApply={(filters) => {
          updateSearchFilters(filters);
          setShowFilters(false);
          doSearch();
        }}
        onClose={() => setShowFilters(false)}
      />
    </View>
  );
}

function FilterModal({ visible, filters, onApply, onClose }: any) {
  const [radius, setRadius] = useState(filters.radius ?? DEFAULT_SEARCH_RADIUS);
  const [selectedTypes, setSelectedTypes] = useState<SpaceType[]>(filters.spaceType ?? []);
  const [maxPrice, setMaxPrice] = useState(filters.maxPrice?.toString() ?? '');
  const [sortBy, setSortBy] = useState(filters.sortBy ?? 'distance');

  const toggleType = (type: SpaceType) => {
    setSelectedTypes(prev =>
      prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type],
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={filterStyles.container}>
        <View style={filterStyles.header}>
          <Text style={filterStyles.title}>Filters</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={COLORS.text} />
          </TouchableOpacity>
        </View>
        <ScrollView style={filterStyles.content} showsVerticalScrollIndicator={false}>
          <Text style={filterStyles.sectionTitle}>Search Radius: {radius} km</Text>
          {[1, 2, 5, 10, 20].map(r => (
            <TouchableOpacity key={r} style={[filterStyles.chip, radius === r && filterStyles.chipActive]} onPress={() => setRadius(r)}>
              <Text style={[filterStyles.chipText, radius === r && filterStyles.chipTextActive]}>{r} km</Text>
            </TouchableOpacity>
          ))}

          <Text style={filterStyles.sectionTitle}>Space Type</Text>
          <View style={filterStyles.chipRow}>
            {SPACE_TYPES.map(type => (
              <TouchableOpacity
                key={type.value}
                style={[filterStyles.chip, selectedTypes.includes(type.value as SpaceType) && filterStyles.chipActive]}
                onPress={() => toggleType(type.value as SpaceType)}
              >
                <Ionicons name={type.icon as any} size={14} color={selectedTypes.includes(type.value as SpaceType) ? '#fff' : COLORS.text} />
                <Text style={[filterStyles.chipText, selectedTypes.includes(type.value as SpaceType) && filterStyles.chipTextActive]}>
                  {type.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={filterStyles.sectionTitle}>Max Price (per hour)</Text>
          <TextInput
            style={filterStyles.input}
            placeholder="e.g. 200"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="numeric"
            value={maxPrice}
            onChangeText={setMaxPrice}
          />

          <Text style={filterStyles.sectionTitle}>Sort By</Text>
          <View style={filterStyles.chipRow}>
            {[['distance', 'Nearest'], ['price_asc', 'Cheapest'], ['rating', 'Top Rated']].map(([val, label]) => (
              <TouchableOpacity key={val} style={[filterStyles.chip, sortBy === val && filterStyles.chipActive]} onPress={() => setSortBy(val)}>
                <Text style={[filterStyles.chipText, sortBy === val && filterStyles.chipTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        <View style={filterStyles.footer}>
          <TouchableOpacity style={filterStyles.resetBtn} onPress={() => { setRadius(DEFAULT_SEARCH_RADIUS); setSelectedTypes([]); setMaxPrice(''); setSortBy('distance'); }}>
            <Text style={filterStyles.resetText}>Reset</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={filterStyles.applyBtn}
            onPress={() => onApply({ radius, spaceType: selectedTypes.length ? selectedTypes : undefined, maxPrice: maxPrice ? Number(maxPrice) : undefined, sortBy })}
          >
            <Text style={filterStyles.applyText}>Apply Filters</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  searchBar: {
    position: 'absolute', left: SPACING.md, right: SPACING.md, zIndex: 10,
    flexDirection: 'row', gap: SPACING.sm,
  },
  searchInput: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md, height: 48, ...SHADOWS.md,
  },
  searchText: { flex: 1, fontSize: FONT_SIZE.base, color: COLORS.text },
  filterBtn: {
    width: 48, height: 48, backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.full, alignItems: 'center', justifyContent: 'center', ...SHADOWS.md,
  },
  viewToggle: {
    position: 'absolute', right: SPACING.md, zIndex: 10,
    flexDirection: 'row', backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.full,
    padding: 3, ...SHADOWS.md,
  },
  toggleBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.full,
  },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.text },
  toggleTextActive: { color: '#fff' },
  marker: {
    backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm, paddingVertical: 5,
    borderWidth: 1.5, borderColor: COLORS.primary, ...SHADOWS.md,
  },
  markerSelected: { backgroundColor: COLORS.primary },
  markerText: { fontSize: FONT_SIZE.xs, fontWeight: '700', color: COLORS.primary },
  markerTextSelected: { color: '#fff' },
  myLocationBtn: {
    position: 'absolute', right: SPACING.md,
    width: 48, height: 48, backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.full, alignItems: 'center', justifyContent: 'center', ...SHADOWS.md,
  },
  resultsCount: {
    position: 'absolute', bottom: 100, alignSelf: 'center',
    backgroundColor: COLORS.dark + 'CC', borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.xs,
  },
  resultsCountText: { color: '#fff', fontSize: FONT_SIZE.sm, fontWeight: '600' },
  previewCard: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: SPACING.md, paddingBottom: SPACING.xl,
  },
  listContainer: { flex: 1 },
  listContent: { padding: SPACING.md, gap: SPACING.md },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: SPACING.md, marginTop: 100 },
  loadingText: { color: COLORS.textSecondary, fontSize: FONT_SIZE.base },
  empty: { alignItems: 'center', marginTop: 80, gap: SPACING.sm },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: COLORS.text },
  emptySubtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
});

const filterStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: SPACING.lg, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  title: { fontSize: FONT_SIZE.xl, fontWeight: '700', color: COLORS.text },
  content: { flex: 1, padding: SPACING.lg },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full, borderWidth: 1.5, borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: FONT_SIZE.sm, color: COLORS.text, fontWeight: '600' },
  chipTextActive: { color: '#fff' },
  input: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, height: 48, fontSize: FONT_SIZE.base, color: COLORS.text,
    backgroundColor: COLORS.surface,
  },
  footer: {
    flexDirection: 'row', padding: SPACING.lg, gap: SPACING.md,
    borderTopWidth: 1, borderTopColor: COLORS.border,
  },
  resetBtn: {
    flex: 1, height: 52, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center',
  },
  resetText: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text },
  applyBtn: { flex: 2, height: 52, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  applyText: { fontSize: FONT_SIZE.md, fontWeight: '700', color: '#fff' },
});
