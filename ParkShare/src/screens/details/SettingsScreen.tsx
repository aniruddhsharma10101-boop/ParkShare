// src/screens/details/SettingsScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Switch, Alert, TextInput, ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { authService } from '../../services/authService';
import { useAuthStore } from '../../store';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<any>();
  const { user, setUser } = useAuthStore();

  const [pushEnabled, setPushEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber ?? '');
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const handleSaveProfile = async () => {
    if (!user) return;
    setIsSaving(true);
    try {
      await authService.updateProfile(user.uid, { displayName: displayName.trim(), phoneNumber: phoneNumber.trim() });
      setUser({ ...user, displayName: displayName.trim(), phoneNumber: phoneNumber.trim() });
      setIsEditing(false);
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not save profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This will permanently delete your account and all data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Contact Support', 'Please email support@parkshare.app to delete your account.') },
      ],
    );
  };

  return (
    <ScrollView
      style={[styles.container, { paddingTop: insets.top }]}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile settings */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <TouchableOpacity onPress={() => setIsEditing(e => !e)}>
            <Text style={styles.editLink}>{isEditing ? 'Cancel' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Display Name</Text>
          {isEditing ? (
            <TextInput style={styles.fieldInput} value={displayName} onChangeText={setDisplayName} autoCapitalize="words" />
          ) : (
            <Text style={styles.fieldValue}>{user?.displayName}</Text>
          )}
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Email</Text>
          <Text style={styles.fieldValue}>{user?.email}</Text>
        </View>

        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Phone Number</Text>
          {isEditing ? (
            <TextInput style={styles.fieldInput} value={phoneNumber} onChangeText={setPhoneNumber} keyboardType="phone-pad" />
          ) : (
            <Text style={styles.fieldValue}>{user?.phoneNumber || 'Not set'}</Text>
          )}
        </View>

        {isEditing && (
          <TouchableOpacity
            style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
            onPress={handleSaveProfile}
            disabled={isSaving}
          >
            {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>Save Profile</Text>}
          </TouchableOpacity>
        )}
      </View>

      {/* Notifications */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        {[
          { label: 'Push Notifications', sub: 'Booking alerts and reminders', value: pushEnabled, set: setPushEnabled },
          { label: 'Email Notifications', sub: 'Receipts and summaries', value: emailEnabled, set: setEmailEnabled },
        ].map(item => (
          <View key={item.label} style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.toggleLabel}>{item.label}</Text>
              <Text style={styles.toggleSub}>{item.sub}</Text>
            </View>
            <Switch value={item.value} onValueChange={item.set} trackColor={{ true: COLORS.primary }} />
          </View>
        ))}
      </View>

      {/* About */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        {[
          { label: 'App Version', value: '1.0.0' },
          { label: 'Build', value: '100' },
        ].map(item => (
          <View key={item.label} style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>{item.label}</Text>
            <Text style={styles.aboutValue}>{item.value}</Text>
          </View>
        ))}
        {[
          { label: 'Privacy Policy', icon: 'document-text-outline' },
          { label: 'Terms of Service', icon: 'document-outline' },
          { label: 'Open Source Licenses', icon: 'code-outline' },
        ].map(item => (
          <TouchableOpacity key={item.label} style={styles.linkRow}>
            <Ionicons name={item.icon as any} size={18} color={COLORS.textMuted} />
            <Text style={styles.linkText}>{item.label}</Text>
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
          </TouchableOpacity>
        ))}
      </View>

      {/* Danger zone */}
      <View style={[styles.section, styles.dangerSection]}>
        <Text style={[styles.sectionTitle, styles.dangerTitle]}>Danger Zone</Text>
        <TouchableOpacity style={styles.dangerBtn} onPress={handleDeleteAccount}>
          <Ionicons name="warning-outline" size={18} color={COLORS.danger} />
          <Text style={styles.dangerBtnText}>Delete Account</Text>
        </TouchableOpacity>
      </View>

      <View style={{ height: insets.bottom + SPACING.xl }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: SPACING.md, gap: SPACING.md },
  section: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.lg, padding: SPACING.md, ...SHADOWS.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.md },
  sectionTitle: { fontSize: FONT_SIZE.md, fontWeight: '700', color: COLORS.text, marginBottom: SPACING.sm },
  editLink: { fontSize: FONT_SIZE.sm, color: COLORS.primary, fontWeight: '700' },
  field: { paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  fieldLabel: { fontSize: FONT_SIZE.xs, fontWeight: '600', color: COLORS.textMuted, marginBottom: 4 },
  fieldValue: { fontSize: FONT_SIZE.base, color: COLORS.text },
  fieldInput: {
    fontSize: FONT_SIZE.base, color: COLORS.text,
    borderWidth: 1.5, borderColor: COLORS.primary, borderRadius: BORDER_RADIUS.sm,
    paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs,
  },
  saveBtn: {
    backgroundColor: COLORS.primary, borderRadius: BORDER_RADIUS.md, height: 46,
    alignItems: 'center', justifyContent: 'center', marginTop: SPACING.md,
  },
  saveBtnText: { color: '#fff', fontSize: FONT_SIZE.base, fontWeight: '700' },
  saveBtnDisabled: { opacity: 0.6 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  toggleInfo: { flex: 1 },
  toggleLabel: { fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '600' },
  toggleSub: { fontSize: FONT_SIZE.xs, color: COLORS.textSecondary, marginTop: 2 },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  aboutLabel: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  aboutValue: { fontSize: FONT_SIZE.base, color: COLORS.text, fontWeight: '600' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  linkText: { flex: 1, fontSize: FONT_SIZE.base, color: COLORS.text },
  dangerSection: { borderWidth: 1, borderColor: COLORS.danger + '30' },
  dangerTitle: { color: COLORS.danger },
  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  dangerBtnText: { color: COLORS.danger, fontSize: FONT_SIZE.base, fontWeight: '600' },
});
