// src/types/index.ts
// Central type definitions for ParkShare

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phoneNumber?: string;
  address?: string;
  isVerified: boolean;
  isHost: boolean;
  stripeCustomerId?: string;
  stripeAccountId?: string; // For hosts
  pushToken?: string;
  rating: number;
  reviewCount: number;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export interface ParkingSpace {
  id: string;
  hostId: string;
  host?: User;
  title: string;
  description: string;
  address: string;
  location: GeoPoint;
  photos: string[]; // Firebase Storage URLs
  spaceType: SpaceType;
  vehicleRestrictions: VehicleType[];
  maxVehicleSize: VehicleSize;
  pricing: Pricing;
  amenities: Amenity[];
  instructions: string;
  isActive: boolean;
  rating: number;
  reviewCount: number;
  availability: Availability;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type SpaceType = 'covered' | 'uncovered' | 'garage' | 'carport' | 'underground' | 'street';
export type VehicleType = 'car' | 'motorcycle' | 'suv' | 'truck' | 'van' | 'rv';
export type VehicleSize = 'compact' | 'standard' | 'large' | 'oversized';
export type Amenity = 'ev_charging' | 'security_camera' | 'lighting' | '24_7_access' | 'gated' | 'handicap_accessible';

export interface Pricing {
  hourly?: number;
  daily?: number;
  weekly?: number;
  monthly?: number;
  currency: string; // 'USD' | 'INR' etc.
}

export interface Availability {
  type: 'always' | 'custom';
  schedule?: WeeklySchedule;
  blockedDates?: string[]; // ISO date strings
}

export interface WeeklySchedule {
  monday?: TimeRange;
  tuesday?: TimeRange;
  wednesday?: TimeRange;
  thursday?: TimeRange;
  friday?: TimeRange;
  saturday?: TimeRange;
  sunday?: TimeRange;
}

export interface TimeRange {
  open: string;  // "08:00"
  close: string; // "22:00"
}

export interface Booking {
  id: string;
  spaceId: string;
  space?: ParkingSpace;
  renterId: string;
  renter?: User;
  hostId: string;
  host?: User;
  startTime: FirestoreTimestamp;
  endTime: FirestoreTimestamp;
  durationHours: number;
  totalAmount: number;
  currency: string;
  status: BookingStatus;
  paymentIntentId?: string;
  paymentStatus: PaymentStatus;
  qrCode?: string;
  checkInTime?: FirestoreTimestamp;
  checkOutTime?: FirestoreTimestamp;
  hostReviewId?: string;
  renterReviewId?: string;
  cancellationReason?: string;
  createdAt: FirestoreTimestamp;
  updatedAt: FirestoreTimestamp;
}

export type BookingStatus = 'pending' | 'confirmed' | 'active' | 'completed' | 'cancelled' | 'rejected';
export type PaymentStatus = 'pending' | 'authorized' | 'captured' | 'refunded' | 'failed';

export interface Review {
  id: string;
  bookingId: string;
  reviewerId: string;
  reviewerName: string;
  reviewerPhoto?: string;
  targetId: string; // userId or spaceId
  targetType: 'space' | 'host' | 'renter';
  rating: number; // 1-5
  comment: string;
  createdAt: FirestoreTimestamp;
}

export interface Message {
  _id: string;
  text: string;
  createdAt: Date | number;
  user: {
    _id: string;
    name: string;
    avatar?: string;
  };
  image?: string;
  system?: boolean;
  pending?: boolean;
}

export interface Conversation {
  id: string;
  participants: string[]; // [userId1, userId2]
  participantDetails: { [uid: string]: { name: string; photoURL?: string } };
  bookingId?: string;
  lastMessage?: string;
  lastMessageTime?: FirestoreTimestamp;
  unreadCount: { [uid: string]: number };
  createdAt: FirestoreTimestamp;
}

export interface Transaction {
  id: string;
  bookingId: string;
  userId: string;
  type: 'payment' | 'payout' | 'refund';
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed';
  stripeId?: string;
  createdAt: FirestoreTimestamp;
}

// Utility types
export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface FirestoreTimestamp {
  seconds: number;
  nanoseconds: number;
  toDate: () => Date;
}

// Navigation types
export type RootStackParamList = {
  Auth: undefined;
  Main: undefined;
};

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
  ForgotPassword: undefined;
  PhoneVerification: { phone: string };
};

export type MainTabParamList = {
  MapSearch: undefined;
  Bookings: undefined;
  AddListing: undefined;
  Messages: undefined;
  Profile: undefined;
};

export type MainStackParamList = {
  HomeTabs: undefined;
  SpaceDetail: { spaceId: string };
  BookingFlow: { spaceId: string };
  BookingDetail: { bookingId: string };
  EditListing: { spaceId: string };
  Chat: { conversationId: string; otherUserId: string; otherUserName: string };
  ReviewScreen: { bookingId: string; targetId: string; targetType: 'space' | 'host' | 'renter' };
  PaymentMethods: undefined;
  Settings: undefined;
  HostOnboarding: undefined;
};

// API Response types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface SearchFilters {
  latitude: number;
  longitude: number;
  radius: number; // km
  startTime?: Date;
  endTime?: Date;
  spaceType?: SpaceType[];
  minPrice?: number;
  maxPrice?: number;
  amenities?: Amenity[];
  vehicleType?: VehicleType;
  sortBy?: 'distance' | 'price_asc' | 'price_desc' | 'rating';
}
