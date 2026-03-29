// src/services/spaceService.ts
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  getDoc, getDocs, query, where, orderBy, limit,
  serverTimestamp, GeoPoint as FirestoreGeoPoint,
} from 'firebase/firestore';
import {
  ref, uploadBytes, getDownloadURL, deleteObject,
} from 'firebase/storage';
import { db, storage } from './firebase';
import { ParkingSpace, SearchFilters } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';

const EARTH_RADIUS_KM = 6371;

function toRad(deg: number) {
  return deg * (Math.PI / 180);
}

function haversineDistance(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

export const spaceService = {
  // --- Upload photo to Firebase Storage ---
  async uploadPhoto(uri: string, spaceId: string, index: number): Promise<string> {
    const response = await fetch(uri);
    const blob = await response.blob();
    const storageRef = ref(storage, `spaces/${spaceId}/photo_${index}.jpg`);
    await uploadBytes(storageRef, blob);
    return getDownloadURL(storageRef);
  },

  async deletePhoto(url: string): Promise<void> {
    try {
      const storageRef = ref(storage, url);
      await deleteObject(storageRef);
    } catch (err) {
      console.warn('Could not delete photo:', err);
    }
  },

  // --- Create a new listing ---
  async createSpace(
    hostId: string,
    spaceData: Omit<ParkingSpace, 'id' | 'hostId' | 'rating' | 'reviewCount' | 'createdAt' | 'updatedAt'>,
    photoUris: string[],
  ): Promise<ParkingSpace> {
    // Create document first to get ID
    const docRef = await addDoc(collection(db, FIRESTORE_COLLECTIONS.SPACES), {
      hostId,
      ...spaceData,
      photos: [],
      rating: 0,
      reviewCount: 0,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Upload photos
    const photoURLs = await Promise.all(
      photoUris.map((uri, i) => this.uploadPhoto(uri, docRef.id, i)),
    );

    // Update with photo URLs
    await updateDoc(docRef, { photos: photoURLs });

    const created = await getDoc(docRef);
    return { id: docRef.id, ...created.data() } as ParkingSpace;
  },

  // --- Update a listing ---
  async updateSpace(
    spaceId: string,
    updates: Partial<ParkingSpace>,
    newPhotoUris?: string[],
  ): Promise<void> {
    const spaceRef = doc(db, FIRESTORE_COLLECTIONS.SPACES, spaceId);

    if (newPhotoUris && newPhotoUris.length > 0) {
      const uploadedURLs = await Promise.all(
        newPhotoUris
          .filter(uri => uri.startsWith('file://') || uri.startsWith('content://'))
          .map((uri, i) => this.uploadPhoto(uri, spaceId, Date.now() + i)),
      );

      const existingPhotos = newPhotoUris.filter(
        uri => !uri.startsWith('file://') && !uri.startsWith('content://'),
      );
      updates.photos = [...existingPhotos, ...uploadedURLs];
    }

    await updateDoc(spaceRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  },

  // --- Delete a listing ---
  async deleteSpace(spaceId: string): Promise<void> {
    const spaceDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.SPACES, spaceId));
    if (spaceDoc.exists()) {
      const data = spaceDoc.data() as ParkingSpace;
      // Delete all photos
      await Promise.all(data.photos.map(url => this.deletePhoto(url)));
    }
    await deleteDoc(doc(db, FIRESTORE_COLLECTIONS.SPACES, spaceId));
  },

  // --- Toggle availability ---
  async toggleAvailability(spaceId: string, isActive: boolean): Promise<void> {
    await updateDoc(doc(db, FIRESTORE_COLLECTIONS.SPACES, spaceId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  },

  // --- Get single space ---
  async getSpace(spaceId: string): Promise<ParkingSpace | null> {
    const spaceDoc = await getDoc(doc(db, FIRESTORE_COLLECTIONS.SPACES, spaceId));
    if (!spaceDoc.exists()) return null;
    return { id: spaceDoc.id, ...spaceDoc.data() } as ParkingSpace;
  },

  // --- Get host's listings ---
  async getHostSpaces(hostId: string): Promise<ParkingSpace[]> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.SPACES),
      where('hostId', '==', hostId),
      orderBy('createdAt', 'desc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ParkingSpace));
  },

  // --- Search nearby spaces ---
  async searchSpaces(filters: SearchFilters): Promise<ParkingSpace[]> {
    // Build base query (Firestore doesn't support geo queries natively,
    // so we fetch active spaces and filter client-side for MVP.
    // For production, use Geohash or Algolia.)
    let q = query(
      collection(db, FIRESTORE_COLLECTIONS.SPACES),
      where('isActive', '==', true),
    );

    if (filters.spaceType && filters.spaceType.length > 0) {
      q = query(q, where('spaceType', 'in', filters.spaceType));
    }

    const snapshot = await getDocs(q);
    let spaces = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as ParkingSpace));

    // Client-side distance filtering
    spaces = spaces.filter(space => {
      const dist = haversineDistance(
        filters.latitude, filters.longitude,
        space.location.latitude, space.location.longitude,
      );
      return dist <= filters.radius;
    });

    // Price filtering
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      spaces = spaces.filter(space => {
        const price = space.pricing.hourly || space.pricing.daily || 0;
        if (filters.minPrice && price < filters.minPrice) return false;
        if (filters.maxPrice && price > filters.maxPrice) return false;
        return true;
      });
    }

    // Add distance to each space
    spaces = spaces.map(space => ({
      ...space,
      distance: haversineDistance(
        filters.latitude, filters.longitude,
        space.location.latitude, space.location.longitude,
      ),
    }));

    // Sort
    switch (filters.sortBy) {
      case 'price_asc':
        spaces.sort((a, b) => (a.pricing.hourly || 0) - (b.pricing.hourly || 0));
        break;
      case 'price_desc':
        spaces.sort((a, b) => (b.pricing.hourly || 0) - (a.pricing.hourly || 0));
        break;
      case 'rating':
        spaces.sort((a, b) => b.rating - a.rating);
        break;
      default: // distance
        spaces.sort((a: any, b: any) => (a.distance || 0) - (b.distance || 0));
    }

    return spaces;
  },
};
