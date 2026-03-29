// src/hooks/useLocation.ts
import { useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { GeoPoint } from '../types';

interface LocationState {
  location: GeoPoint | null;
  address: string | null;
  error: string | null;
  isLoading: boolean;
}

export function useLocation() {
  const [state, setState] = useState<LocationState>({
    location: null,
    address: null,
    error: null,
    isLoading: true,
  });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          if (isMounted) setState(s => ({ ...s, error: 'Location permission denied', isLoading: false }));
          return;
        }
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const { latitude, longitude } = loc.coords;

        let address: string | null = null;
        try {
          const [geo] = await Location.reverseGeocodeAsync({ latitude, longitude });
          address = [geo.streetNumber, geo.street, geo.city].filter(Boolean).join(', ');
        } catch (_) {}

        if (isMounted) setState({ location: { latitude, longitude }, address, error: null, isLoading: false });
      } catch (err: any) {
        if (isMounted) setState(s => ({ ...s, error: err.message, isLoading: false }));
      }
    })();
    return () => { isMounted = false; };
  }, []);

  return state;
}

// ─────────────────────────────────────────────────────────────────────────────
// src/hooks/useRealtimeBooking.ts
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useRef } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { Booking } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';

export function useRealtimeBooking(
  bookingId: string | null,
  onUpdate: (booking: Booking) => void,
) {
  const unsubRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    unsubRef.current = onSnapshot(
      doc(db, FIRESTORE_COLLECTIONS.BOOKINGS, bookingId),
      snap => {
        if (snap.exists()) onUpdate({ id: snap.id, ...snap.data() } as Booking);
      },
    );
    return () => unsubRef.current?.();
  }, [bookingId]);
}

// ─────────────────────────────────────────────────────────────────────────────
// src/hooks/useDebounce.ts
// ─────────────────────────────────────────────────────────────────────────────
import { useState, useEffect as useEffect2 } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect2(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}
