// src/screens/auth/SignupScreen.tsx
import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { authService } from '../../services/authService';
import { useAuthStore } from '../../store';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

const schema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

export default function SignupScreen() {
  const navigation = useNavigation<any>();
  const { setUser } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const { control, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    try {
      const user = await authService.signUp(data.email, data.password, data.displayName);
      setUser(user);
    } catch (err: any) {
      Alert.alert('Signup Failed', err.message || 'Please try again');
    } finally {
      setIsLoading(false);
    }
  };

  const fields: Array<{
    name: keyof FormData;
    label: string;
    placeholder: string;
    icon: string;
    secure?: boolean;
    keyboard?: any;
    autoCapitalize?: any;
  }> = [
    { name: 'displayName', label: 'Full Name', placeholder: 'John Doe', icon: 'person-outline', autoCapitalize: 'words' },
    { name: 'email', label: 'Email', placeholder: 'you@example.com', icon: 'mail-outline', keyboard: 'email-address', autoCapitalize: 'none' },
    { name: 'password', label: 'Password', placeholder: '••••••••', icon: 'lock-closed-outline', secure: true, autoCapitalize: 'none' },
    { name: 'confirmPassword', label: 'Confirm Password', placeholder: '••••••••', icon: 'lock-closed-outline', secure: true, autoCapitalize: 'none' },
  ];

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.logoContainer}>
            <Ionicons name="car" size={32} color={COLORS.primary} />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join ParkShare today</Text>
        </View>

        <View style={styles.form}>
          {fields.map(field => (
            <Controller
              key={field.name}
              control={control}
              name={field.name}
              render={({ field: { onChange, value } }) => (
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>{field.label}</Text>
                  <View style={[styles.inputWrapper, errors[field.name] && styles.inputError]}>
                    <Ionicons name={field.icon as any} size={20} color={COLORS.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder={field.placeholder}
                      placeholderTextColor={COLORS.textMuted}
                      secureTextEntry={field.secure && !showPassword}
                      keyboardType={field.keyboard || 'default'}
                      autoCapitalize={field.autoCapitalize || 'sentences'}
                      value={value}
                      onChangeText={onChange}
                    />
                    {field.secure && (
                      <TouchableOpacity onPress={() => setShowPassword(p => !p)}>
                        <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textMuted} />
                      </TouchableOpacity>
                    )}
                  </View>
                  {errors[field.name] && (
                    <Text style={styles.errorText}>{errors[field.name]?.message}</Text>
                  )}
                </View>
              )}
            />
          ))}

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
          >
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Create Account</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Login')}>
            <Text style={styles.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { flexGrow: 1, paddingHorizontal: SPACING.lg, paddingTop: 60, paddingBottom: 40 },
  header: { alignItems: 'center', marginBottom: SPACING.xl },
  backBtn: { position: 'absolute', left: 0, top: 0, padding: SPACING.sm },
  logoContainer: {
    width: 64, height: 64, borderRadius: BORDER_RADIUS.xl,
    backgroundColor: COLORS.primaryLight + '30', alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md,
  },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, marginTop: 4 },
  form: { backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.xl, padding: SPACING.lg, ...SHADOWS.md },
  inputGroup: { marginBottom: SPACING.md },
  label: { fontSize: FONT_SIZE.sm, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md, height: 52,
  },
  inputError: { borderColor: COLORS.danger },
  inputIcon: { marginRight: SPACING.sm },
  input: { flex: 1, fontSize: FONT_SIZE.base, color: COLORS.text },
  errorText: { fontSize: FONT_SIZE.xs, color: COLORS.danger, marginTop: 4 },
  button: {
    height: 52, borderRadius: BORDER_RADIUS.md, backgroundColor: COLORS.primary,
    alignItems: 'center', justifyContent: 'center', marginTop: SPACING.sm,
  },
  buttonText: { color: '#fff', fontSize: FONT_SIZE.md, fontWeight: '700' },
  buttonDisabled: { opacity: 0.6 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: SPACING.xl },
  footerText: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary },
  footerLink: { fontSize: FONT_SIZE.base, color: COLORS.primary, fontWeight: '700' },
});
