// src/store/index.ts
import { create } from 'zustand';
import { User, ParkingSpace, Booking, SearchFilters } from '../types';
import { DEFAULT_SEARCH_RADIUS } from '../constants';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
}

interface SpaceState {
  hostSpaces: ParkingSpace[];
  searchResults: ParkingSpace[];
  selectedSpace: ParkingSpace | null;
  searchFilters: SearchFilters;
  isSearching: boolean;
  setHostSpaces: (spaces: ParkingSpace[]) => void;
  setSearchResults: (spaces: ParkingSpace[]) => void;
  setSelectedSpace: (space: ParkingSpace | null) => void;
  updateSearchFilters: (filters: Partial<SearchFilters>) => void;
  setSearching: (loading: boolean) => void;
}

interface BookingState {
  myBookings: Booking[];
  hostBookings: Booking[];
  selectedBooking: Booking | null;
  setMyBookings: (bookings: Booking[]) => void;
  setHostBookings: (bookings: Booking[]) => void;
  setSelectedBooking: (booking: Booking | null) => void;
  updateBooking: (bookingId: string, updates: Partial<Booking>) => void;
}

interface UIState {
  unreadMessageCount: number;
  setUnreadMessageCount: (count: number) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setLoading: (isLoading) => set({ isLoading }),
}));

export const useSpaceStore = create<SpaceState>((set) => ({
  hostSpaces: [],
  searchResults: [],
  selectedSpace: null,
  isSearching: false,
  searchFilters: {
    latitude: 0,
    longitude: 0,
    radius: DEFAULT_SEARCH_RADIUS,
    sortBy: 'distance',
  },
  setHostSpaces: (hostSpaces) => set({ hostSpaces }),
  setSearchResults: (searchResults) => set({ searchResults }),
  setSelectedSpace: (selectedSpace) => set({ selectedSpace }),
  updateSearchFilters: (filters) =>
    set((state) => ({ searchFilters: { ...state.searchFilters, ...filters } })),
  setSearching: (isSearching) => set({ isSearching }),
}));

export const useBookingStore = create<BookingState>((set) => ({
  myBookings: [],
  hostBookings: [],
  selectedBooking: null,
  setMyBookings: (myBookings) => set({ myBookings }),
  setHostBookings: (hostBookings) => set({ hostBookings }),
  setSelectedBooking: (selectedBooking) => set({ selectedBooking }),
  updateBooking: (bookingId, updates) =>
    set((state) => ({
      myBookings: state.myBookings.map((b) =>
        b.id === bookingId ? { ...b, ...updates } : b,
      ),
      hostBookings: state.hostBookings.map((b) =>
        b.id === bookingId ? { ...b, ...updates } : b,
      ),
    })),
}));

export const useUIStore = create<UIState>((set) => ({
  unreadMessageCount: 0,
  setUnreadMessageCount: (unreadMessageCount) => set({ unreadMessageCount }),
}));
