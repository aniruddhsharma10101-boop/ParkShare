// src/screens/main/MessagesScreen.tsx
import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  ActivityIndicator, Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatDistanceToNow } from 'date-fns';

import { chatService } from '../../services/chatService';
import { useAuthStore, useUIStore } from '../../store';
import { Conversation } from '../../types';
import { COLORS, SPACING, FONT_SIZE, BORDER_RADIUS, SHADOWS } from '../../constants';

export default function MessagesScreen() {
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { setUnreadMessageCount } = useUIStore();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = chatService.subscribeToConversations(user.uid, convs => {
      setConversations(convs);
      setIsLoading(false);

      const total = convs.reduce((sum, c) => sum + (c.unreadCount?.[user.uid] || 0), 0);
      setUnreadMessageCount(total);
    });
    return unsubscribe;
  }, [user]);

  const renderConversation = ({ item }: { item: Conversation }) => {
    if (!user) return null;
    const otherId = item.participants.find(p => p !== user.uid) || '';
    const other = item.participantDetails?.[otherId];
    const unread = item.unreadCount?.[user.uid] || 0;
    const lastTime = item.lastMessageTime
      ? formatDistanceToNow(new Date(item.lastMessageTime.seconds * 1000), { addSuffix: true })
      : '';

    return (
      <TouchableOpacity
        style={styles.conversationItem}
        onPress={() => navigation.navigate('Chat', {
          conversationId: item.id,
          otherUserId: otherId,
          otherUserName: other?.name || 'User',
        })}
        activeOpacity={0.85}
      >
        <View style={styles.avatar}>
          {other?.photoURL ? (
            <Image source={{ uri: other.photoURL }} style={styles.avatarImage} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>{(other?.name || 'U')[0].toUpperCase()}</Text>
            </View>
          )}
          {unread > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadText}>{unread}</Text>
            </View>
          )}
        </View>

        <View style={styles.conversationContent}>
          <View style={styles.conversationHeader}>
            <Text style={[styles.conversationName, unread > 0 && styles.bold]} numberOfLines={1}>
              {other?.name || 'User'}
            </Text>
            <Text style={styles.conversationTime}>{lastTime}</Text>
          </View>
          <Text style={[styles.lastMessage, unread > 0 && styles.bold]} numberOfLines={1}>
            {item.lastMessage || 'Start a conversation'}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>

      {isLoading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={COLORS.primary} />
        </View>
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={item => item.id}
          renderItem={renderConversation}
          contentContainerStyle={conversations.length === 0 && styles.emptyContainer}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={52} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No messages yet</Text>
              <Text style={styles.emptySubtitle}>Book a space or get booked to start chatting</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.md },
  title: { fontSize: FONT_SIZE.xxl, fontWeight: '800', color: COLORS.text },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  conversationItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.md, gap: SPACING.md, backgroundColor: COLORS.surface },
  avatar: { position: 'relative' },
  avatarImage: { width: 54, height: 54, borderRadius: 27 },
  avatarFallback: {
    width: 54, height: 54, borderRadius: 27,
    backgroundColor: COLORS.primaryLight + '40', alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: FONT_SIZE.xl, fontWeight: '700', color: COLORS.primary },
  unreadBadge: {
    position: 'absolute', top: -2, right: -2,
    minWidth: 18, height: 18, borderRadius: 9,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: COLORS.surface,
  },
  unreadText: { fontSize: 10, color: '#fff', fontWeight: '800' },
  conversationContent: { flex: 1 },
  conversationHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 },
  conversationName: { fontSize: FONT_SIZE.base, color: COLORS.text, flex: 1 },
  conversationTime: { fontSize: FONT_SIZE.xs, color: COLORS.textMuted },
  lastMessage: { fontSize: FONT_SIZE.sm, color: COLORS.textSecondary },
  bold: { fontWeight: '700', color: COLORS.text },
  separator: { height: 1, backgroundColor: COLORS.border, marginLeft: 82 },
  emptyContainer: { flex: 1, justifyContent: 'center' },
  empty: { alignItems: 'center', gap: SPACING.sm },
  emptyTitle: { fontSize: FONT_SIZE.lg, fontWeight: '700', color: COLORS.text },
  emptySubtitle: { fontSize: FONT_SIZE.base, color: COLORS.textSecondary, textAlign: 'center', paddingHorizontal: SPACING.xl },
});
