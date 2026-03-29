// src/screens/main/ProfileScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Image, Alert, Switch, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

import { authService } from '../../services/authService';
import { storage } from '../../services/firebase';
import { useAuthStore } from '../../store';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user, setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);

  if (!user) return null;

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out', style: 'destructive',
        onPress: async () => {
          await authService.signOut();
          setUser(null);
        },
      },
    ]);
  };

  const handlePhotoChange = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;

    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    if (result.canceled) return;

    setIsLoading(true);
    try {
      const uri = result.assets[0].uri;
      const resp = await fetch(uri);
      const blob = await resp.blob();
      const storageRef = ref(storage, `users/${user.uid}/avatar.jpg`);
      await uploadBytes(storageRef, blob);
      const url = await getDownloadURL(storageRef);
      await authService.updateProfile(user.uid, { photoURL: url });
      setUser({ ...user, photoURL: url });
    } catch (err) {
      Alert.alert('Error', 'Failed to update photo');
    } finally {
      setIsLoading(false);
    }
  };

  const menuItems = [
    { icon: 'car-outline', label: 'My Listings', onPress: () => {}, badge: null },
    { icon: 'wallet-outline', label: 'Payment Methods', onPress: () => navigation.navigate('PaymentMethods'), badge: null },
    { icon: 'star-outline', label: 'Reviews', onPress: () => {}, badge: null },
    { icon: 'notifications-outline', label: 'Notifications', onPress: () => {}, badge: null },
    { icon: 'settings-outline', label: 'Settings', onPress: () => navigation.navigate('Settings'), badge: null },
    { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {}, badge: null },
    { icon: 'document-text-outline', label: 'Terms & Privacy', onPress: () => {}, badge: null },
  ];

  return (
    <ScrollView style={[styles.container, { paddingTop: insets.top }]} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.avatarContainer} onPress={handlePhotoChange}>
          {user.photoURL ? (
            <Image source={{ uri: user.photoURL }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{user.displayName[0]?.toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.editBadge}>
            {isLoading ? <ActivityIndicator size="small" color="#fff" /> : <Ionicons name="camera" size={14} color="#fff" />}
          </View>
        </TouchableOpacity>

        <Text style={styles.name}>{user.displayName}</Text>
        <Text style={styles.email}>{user.email}</Text>

        {/* Rating */}
        {user.reviewCount > 0 && (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={16} color={COLORS.accent} />
            <Text style={styles.rating}>{user.rating.toFixed(1)}</Text>
            <Text style={styles.reviewCount}>({user.reviewCount} reviews)</Text>
          </View>
        )}

        {/* Verified badge */}
        <View style={[styles.badge, user.isVerified ? styles.verifiedBadge : styles.unverifiedBadge]}>
          <Ionicons
            name={user.isVerified ? 'shield-checkmark' : 'shield-outline'}
            size={14}
            color={user.isVerified ? COLORS.secondary : COLORS.textMuted}
          />
          <Text style={[styles.badgeText, { color: user.isVerified ? COLORS.secondary : COLORS.textMuted }]}>
            {user.isVerified ? 'Verified' : 'Not Verified'}
          </Text>
        </View>
      </View>

      {/* Host toggle */}
      <View style={styles.card}>
        <View style={styles.hostToggleRow}>
          <View>
            <Text style={styles.hostToggleTitle}>Host Mode</Text>
            <Text style={styles.hostToggleSubtitle}>List your parking spaces and earn</Text>
          </View>
          <Switch
            value={user.isHost}
            onValueChange={async (val) => {
              await authService.updateProfile(user.uid, { isHost: val });
              setUser({ ...user, isHost: val });
            }}
            trackColor={{ true: COLORS.primary }}
          />
        </View>
      </View>

      {/* Stats */}
      <View style={styles.statsCard}>
        {[
          { label: 'Bookings', value: '12' },
          { label: 'Reviews', value: user.reviewCount.toString() },
          { label: 'Rating', value: user.rating > 0 ? user.rating.toFixed(1) : '-' },
        ].map((stat, i) => (
          <React.Fragment key={stat.label}>
            {i > 0 && <View style={styles.statDivider} />}
            <View style={styles.stat}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      {/* Menu */}
      <View style={styles.menu}>
        {menuItems.map((item, i) => (
          <TouchableOpacity key={i} style={styles.menuItem} onPress={item.onPress}>
            <View style={styles.menuIcon}>
              <Ionicons name={item.icon as any} size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.menuLabel}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Sign Out */}
      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
        <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
        <Text style={styles.signOutText}>Sign Out</Text>
      </TouchableOpacity>

      <View style={{ height: insets.bottom + SPACING.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { alignItems: 'center', padding: SPACING.lg, paddingBottom: SPACING.xl, backgroundColor: COLORS.surface, ...SHADOWS.sm },
  avatarContainer: { position: 'relative', marginBottom: SPACING.md },
  avatar: { width: 90, height: 90, borderRadius: 45 },
  avatarFallback: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: COLORS.primaryLight + '30', alignItems: 'center', justifyContent: 'center',
  },
  avatarInitial: { fontSize: 36, fontWeight: '800', color: COLORS.primary },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: COLORS.surface,
  },
  name: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.text },
  email: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: 2, marginBottom: SPACING.sm },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: SPACING.sm },
  rating: { fontSize: FONT_SIZE.base, fontWeight: '700', color: COLORS.text },
  reviewCount: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SPACING.md, paddingVertical: 4, borderRadius: BORDER_RADIUS.full },
  verifiedBadge: { backgroundColor: COLORS.secondary + '15' },
  unverifiedBadge: { backgroundColor: COLORS.surfaceAlt },
  badgeText: { fontSize: FONT_SIZE.xs, fontWeight: '700' },
  card: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginTop: SPACING.md, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  hostToggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  hostToggleTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text },
  hostToggleSubtitle: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: 2 },
  statsCard: {
    flexDirection: 'row', backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md, marginTop: SPACING.md,
    borderRadius: BORDER_RADIUS.lg, padding: SPACING.lg, ...SHADOWS.sm,
  },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: FONT_SIZE.xl, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary, marginTop: 2 },
  statDivider: { width: 1, backgroundColor: COLORS.border },
  menu: { backgroundColor: COLORS.surface, marginHorizontal: SPACING.md, marginTop: SPACING.md, borderRadius: BORDER_RADIUS.lg, overflow: 'hidden', ...SHADOWS.sm },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  menuIcon: { width: 38, height: 38, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.primaryLight + '20', alignItems: 'center', justifyContent: 'center' },
  menuLabel: { flex: 1, fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '500' },
  signOutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm,
    margin: SPACING.lg, padding: SPACING.md, borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5, borderColor: COLORS.danger + '40', backgroundColor: COLORS.danger + '08',
  },
  signOutText: { fontSize: FONT_SIZE.base, color: COLORS.danger, fontWeight: '700' },
});
