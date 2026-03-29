// src/services/reviewService.ts
import {
  collection, doc, addDoc, getDocs, updateDoc,
  query, where, orderBy, serverTimestamp, runTransaction,
} from 'firebase/firestore';
import { db } from './firebase';
import { Review } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';

export const reviewService = {
  async createReview(review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
    const reviewData = {
      ...review,
      createdAt: serverTimestamp(),
    };

    const docRef = await addDoc(
      collection(db, FIRESTORE_COLLECTIONS.REVIEWS),
      reviewData,
    );

    // Update average rating for target (space or user)
    const targetCollection =
      review.targetType === 'space'
        ? FIRESTORE_COLLECTIONS.SPACES
        : FIRESTORE_COLLECTIONS.USERS;

    await runTransaction(db, async tx => {
      const targetRef = doc(db, targetCollection, review.targetId);
      const targetDoc = await tx.get(targetRef);
      if (!targetDoc.exists()) return;

      const data = targetDoc.data();
      const currentRating = data.rating || 0;
      const currentCount = data.reviewCount || 0;
      const newCount = currentCount + 1;
      const newRating = (currentRating * currentCount + review.rating) / newCount;

      tx.update(targetRef, {
        rating: Math.round(newRating * 10) / 10,
        reviewCount: newCount,
      });
    });

    // Mark booking as reviewed
    const bookingRef = doc(db, FIRESTORE_COLLECTIONS.BOOKINGS, review.bookingId);
    if (review.targetType === 'host' || review.targetType === 'space') {
      await updateDoc(bookingRef, { hostReviewId: docRef.id });
    } else {
      await updateDoc(bookingRef, { renterReviewId: docRef.id });
    }

    return { id: docRef.id, ...reviewData } as unknown as Review;
  },

  async getSpaceReviews(spaceId: string): Promise<Review[]> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.REVIEWS),
      where('targetId', '==', spaceId),
      where('targetType', '==', 'space'),
      orderBy('createdAt', 'desc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Review));
  },

  async getUserReviews(userId: string): Promise<Review[]> {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.REVIEWS),
      where('targetId', '==', userId),
      orderBy('createdAt', 'desc'),
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Review));
  },
};
