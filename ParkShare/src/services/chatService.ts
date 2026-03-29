// src/services/chatService.ts
import {
  collection, doc, addDoc, updateDoc, getDoc, getDocs,
  query, where, orderBy, onSnapshot, serverTimestamp,
  Unsubscribe, limit,
} from 'firebase/firestore';
import { db } from './firebase';
import { Conversation, Message } from '../types';
import { FIRESTORE_COLLECTIONS } from '../constants';

export const chatService = {
  // --- Get or create conversation ---
  async getOrCreateConversation(
    userId1: string,
    user1Name: string,
    user1Photo: string | undefined,
    userId2: string,
    user2Name: string,
    user2Photo: string | undefined,
    bookingId?: string,
  ): Promise<string> {
    // Check if conversation exists
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.CONVERSATIONS),
      where('participants', 'array-contains', userId1),
    );
    const snapshot = await getDocs(q);

    const existing = snapshot.docs.find(d => {
      const data = d.data() as Conversation;
      return (
        data.participants.includes(userId2) &&
        (!bookingId || data.bookingId === bookingId)
      );
    });

    if (existing) return existing.id;

    // Create new conversation
    const convRef = await addDoc(
      collection(db, FIRESTORE_COLLECTIONS.CONVERSATIONS),
      {
        participants: [userId1, userId2],
        participantDetails: {
          [userId1]: { name: user1Name, photoURL: user1Photo },
          [userId2]: { name: user2Name, photoURL: user2Photo },
        },
        bookingId: bookingId || null,
        lastMessage: null,
        lastMessageTime: null,
        unreadCount: { [userId1]: 0, [userId2]: 0 },
        createdAt: serverTimestamp(),
      },
    );

    return convRef.id;
  },

  // --- Get user conversations ---
  subscribeToConversations(
    userId: string,
    callback: (conversations: Conversation[]) => void,
  ): Unsubscribe {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.CONVERSATIONS),
      where('participants', 'array-contains', userId),
      orderBy('lastMessageTime', 'desc'),
    );

    return onSnapshot(q, snapshot => {
      const convs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
      })) as Conversation[];
      callback(convs);
    });
  },

  // --- Subscribe to messages ---
  subscribeToMessages(
    conversationId: string,
    callback: (messages: Message[]) => void,
  ): Unsubscribe {
    const q = query(
      collection(db, FIRESTORE_COLLECTIONS.CONVERSATIONS, conversationId, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(50),
    );

    return onSnapshot(q, snapshot => {
      const messages = snapshot.docs.map(d => {
        const data = d.data();
        return {
          _id: d.id,
          text: data.text,
          createdAt: data.createdAt?.toDate() || new Date(),
          user: data.user,
          image: data.image,
          system: data.system,
        } as Message;
      });
      callback(messages);
    });
  },

  // --- Send message ---
  async sendMessage(
    conversationId: string,
    senderId: string,
    senderName: string,
    senderPhoto: string | undefined,
    text: string,
    otherUserId: string,
  ): Promise<void> {
    const messageRef = collection(
      db,
      FIRESTORE_COLLECTIONS.CONVERSATIONS,
      conversationId,
      'messages',
    );

    await addDoc(messageRef, {
      text,
      createdAt: serverTimestamp(),
      user: {
        _id: senderId,
        name: senderName,
        avatar: senderPhoto,
      },
    });

    // Update conversation metadata
    const convRef = doc(db, FIRESTORE_COLLECTIONS.CONVERSATIONS, conversationId);
    const convDoc = await getDoc(convRef);
    const convData = convDoc.data() as Conversation;
    const currentUnread = convData.unreadCount?.[otherUserId] || 0;

    await updateDoc(convRef, {
      lastMessage: text,
      lastMessageTime: serverTimestamp(),
      [`unreadCount.${otherUserId}`]: currentUnread + 1,
    });
  },

  // --- Mark messages as read ---
  async markAsRead(conversationId: string, userId: string): Promise<void> {
    const convRef = doc(db, FIRESTORE_COLLECTIONS.CONVERSATIONS, conversationId);
    await updateDoc(convRef, {
      [`unreadCount.${userId}`]: 0,
    });
  },
};
