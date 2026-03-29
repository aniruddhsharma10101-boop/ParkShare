// src/constants/index.ts

export const COLORS = {
  primary: '#3B82F6',       // Blue
  primaryDark: '#1D4ED8',
  primaryLight: '#93C5FD',
  secondary: '#10B981',     // Emerald
  accent: '#F59E0B',        // Amber
  danger: '#EF4444',
  warning: '#F97316',
  success: '#22C55E',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textInverse: '#FFFFFF',
  dark: '#0F172A',
  cardShadow: 'rgba(15, 23, 42, 0.08)',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FONT_SIZE = {
  xs: 11,
  sm: 13,
  base: 15,
  md: 16,
  lg: 18,
  xl: 20,
  xxl: 24,
  xxxl: 30,
  display: 36,
};

export const BORDER_RADIUS = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
};

export const SPACE_TYPES = [
  { value: 'covered', label: 'Covered', icon: 'car-outline' },
  { value: 'uncovered', label: 'Uncovered', icon: 'sunny-outline' },
  { value: 'garage', label: 'Garage', icon: 'home-outline' },
  { value: 'carport', label: 'Carport', icon: 'umbrella-outline' },
  { value: 'underground', label: 'Underground', icon: 'arrow-down-circle-outline' },
  { value: 'street', label: 'Street', icon: 'map-outline' },
];

export const VEHICLE_TYPES = [
  { value: 'car', label: 'Car', icon: 'car-outline' },
  { value: 'motorcycle', label: 'Motorcycle', icon: 'bicycle-outline' },
  { value: 'suv', label: 'SUV', icon: 'car-sport-outline' },
  { value: 'truck', label: 'Truck', icon: 'bus-outline' },
  { value: 'van', label: 'Van', icon: 'bus-outline' },
  { value: 'rv', label: 'RV', icon: 'bus-outline' },
];

export const AMENITIES = [
  { value: 'ev_charging', label: 'EV Charging', icon: 'flash-outline' },
  { value: 'security_camera', label: 'Security Camera', icon: 'videocam-outline' },
  { value: 'lighting', label: 'Lighting', icon: 'bulb-outline' },
  { value: '24_7_access', label: '24/7 Access', icon: 'time-outline' },
  { value: 'gated', label: 'Gated', icon: 'lock-closed-outline' },
  { value: 'handicap_accessible', label: 'Accessible', icon: 'accessibility-outline' },
];

export const BOOKING_STATUS_LABELS: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  active: 'Active',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

export const BOOKING_STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B',
  confirmed: '#3B82F6',
  active: '#10B981',
  completed: '#64748B',
  cancelled: '#EF4444',
  rejected: '#EF4444',
};

export const MAX_PHOTOS = 5;
export const DEFAULT_SEARCH_RADIUS = 5; // km
export const DEFAULT_MAP_DELTA = 0.05;

export const CURRENCY = {
  USD: { symbol: '$', name: 'US Dollar' },
  INR: { symbol: '₹', name: 'Indian Rupee' },
  GBP: { symbol: '£', name: 'British Pound' },
  EUR: { symbol: '€', name: 'Euro' },
};

export const DEFAULT_CURRENCY = 'INR';

export const FIRESTORE_COLLECTIONS = {
  USERS: 'users',
  SPACES: 'parking_spaces',
  BOOKINGS: 'bookings',
  REVIEWS: 'reviews',
  CONVERSATIONS: 'conversations',
  MESSAGES: 'messages',
  TRANSACTIONS: 'transactions',
  NOTIFICATIONS: 'notifications',
};
