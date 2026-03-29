// src/services/bookingService.ts
import {
  collection, doc, addDoc, updateDoc, getDoc,
  getDocs, query, where, orderBy, serverTimestamp, Timestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from './firebase';
import { Booking, BookingStatus, ParkingSpace, User } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';
import { differenceInHours } from 'date-fns';

export const bookingService = {
  // --- Calculate total price ---
  calculatePrice(
    space: ParkingSpace,
    startTime: Date,
    endTime: Date,
  ): number {
    const hours = Math.ceil(differenceInHours(endTime, startTime));
    const days = Math.ceil(hours / 24);
    const weeks = Math.ceil(days / 7);

    // Use best rate for the duration
    if (hours < 24 || !space.pricing.daily) {
      return hours * (space.pricing.hourly || 0);
    } else if (days < 7 || !space.pricing.weekly) {
      return days * (space.pricing.daily || 0);
    } else if (days < 30 || !space.pricing.monthly) {
      return weeks * (space.pricing.weekly || 0);
    } else {
      const months = Math.ceil(days / 30);
      return months * (space.pricing.monthly || 0);
    }
  },

  // --- Create booking ---
  async createBooking(params: {
    spaceId: string;
    space: ParkingSpace;
    renterId: string;
    startTime: Date;
    endTime: Date;
  }): Promise<Booking> {
    const totalAmount = this.calculatePrice(params.space, params.startTime, params.endTime);

    const bookingData = {
      spaceId: params.spaceId,
      renterId: params.renterId,
      hostId: params.space.hostId,
      startTime: Timestamp.fromDate(params.startTime),
      endTime: Timestamp.fromDate(params.endTime),
      durationHours: differenceInHours(params.endTime, params.startTime),
      totalAmount,
      currency: params.space.pricing.currency,
      status: 'pending' as BookingStatus,
      paymentStatus: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(
      collection(db, FIRESTORE_COLLECTIONS.BOOKINGS),
      bookingData,
    );

    return { id: docRef.id, ...bookingData } as unknown as Booking;
  },

  // --- Get booking by ID ---
  async getBooking(bookingId: string): Promise<Booking | null> {
    const bookingDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.BOOKINGS, bookingId));
    if (!bookingDoc.exists()) return null;
    return { id: bookingDoc.id, ...bookingDoc.data() } as Booking;
  },

  // --- Get renter bookings ---
  async getRenterBookings(renterId: string): Promise<Booking[]> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.BOOKINGS),
      where('renterId', '==', renterId),
      orderBy('createdAt', 'desc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
  },

  // --- Get host bookings ---
  async getHostBookings(hostId: string): Promise<Booking[]> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.BOOKINGS),
      where('hostId', '==', hostId),
      orderBy('createdAt', 'desc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
  },

  // --- Update booking status ---
  async updateBookingStatus(
    bookingId: string,
    status: BookingStatus,
    extra?: Partial<Booking>,
  ): Promise<void> {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.BOOKINGS, bookingId), {
      status,
      ...extra,
      updatedAt: serverTimestamp(),
    });
  },

  // --- Cancel booking ---
  async cancelBooking(bookingId: string, reason: string): Promise<void> {
    const cancelBookingFn = httpsCallable(functions, 'cancelBooking');
    await cancelBookingFn({ bookingId, reason });
  },

  // --- Confirm booking (host accepts) ---
  async confirmBooking(bookingId: string): Promise<void> {
    const confirmBookingFn = httpsCallable(functions, 'confirmBooking');
    await confirmBookingFn({ bookingId });
  },

  // --- Generate QR Code data ---
  generateQRData(booking: Booking): string {
    return JSON.stringify({
      bookingId: booking.id,
      spaceId: booking.spaceId,
      renterId: booking.renterId,
      startTime: booking.startTime,
      endTime: booking.endTime,
      amount: booking.totalAmount,
    });
  },

  // --- Check space availability ---
  async checkAvailability(
    spaceId: string,
    startTime: Date,
    endTime: Date,
  ): Promise<boolean> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.BOOKINGS),
      where('spaceId', '==', spaceId),
      where('status', 'in', ['pending', 'confirmed', 'active']),
    );
    const snapshot = await getDocs(q);

    return !snapshot.docs.some(d => {
      const booking = d.data() as Booking;
      const bStart = booking.startTime.toDate();
      const bEnd = booking.endTime.toDate();
      return startTime < bEnd && endTime > bStart;
    });
  },
};
