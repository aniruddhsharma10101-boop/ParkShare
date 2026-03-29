// src/screens/details/ChatScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { GiftedChat, IMessage, Bubble, InputToolbar, Send } from 'react-native-gifted-chat';
import { useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { chatService } from '../../services/chatService';
import { useAuthStore } from '../../store';
import { COLORS, FONT_SIZE } from '../../constants';

export default function ChatScreen() {
  const route = useRoute<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();

  const { conversationId, otherUserId, otherUserName } = route.params;
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    chatService.markAsRead(conversationId, user.uid);

    const unsubscribe = chatService.subscribeToMessages(conversationId, msgs => {
      setMessages(msgs as IMessage[]);
      setIsLoading(false);
    });

    return () => {
      unsubscribe();
      chatService.markAsRead(conversationId, user.uid);
    };
  }, [conversationId, user]);

  const onSend = useCallback(async (newMessages: IMessage[] = []) => {
    if (!user) return;
    const text = newMessages[0]?.text?.trim();
    if (!text) return;

    await chatService.sendMessage(
      conversationId,
      user.uid,
      user.displayName,
      user.photoURL,
      text,
      otherUserId,
    );
  }, [conversationId, user, otherUserId]);

  if (isLoading) {
    return <View style={styles.loading}><ActivityIndicator size="large" color={COLORS.primary} /></View>;
  }

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]}>
      <GiftedChat
        messages={messages}
        onSend={onSend}
        user={{ _id: user?.uid ?? '', name: user?.displayName, avatar: user?.photoURL }}
        renderBubble={props => (
          <Bubble
            {...props}
            wrapperStyle={{
              right: { backgroundColor: COLORS.primary },
              left: { backgroundColor: COLORS.surface },
            }}
            textStyle={{
              right: { color: '#fff', fontSize: FONT_SIZE.base },
              left: { color: COLORS.text, fontSize: FONT_SIZE.base },
            }}
          />
        )}
        renderInputToolbar={props => (
          <InputToolbar
            {...props}
            containerStyle={styles.inputToolbar}
            primaryStyle={styles.inputPrimary}
          />
        )}
        renderSend={props => (
          <Send {...props} containerStyle={styles.sendContainer}>
            <View style={styles.sendButton}>
              <Ionicons name="send" size={18} color="#fff" />
            </View>
          </Send>
        )}
        alwaysShowSend
        scrollToBottom
        showUserAvatar={false}
        placeholder="Type a message..."
        timeFormat="h:mm a"
        dateFormat="MMMM d, yyyy"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  inputToolbar: {
    borderTopWidth: 1, borderTopColor: COLORS.border,
    backgroundColor: COLORS.surface, paddingHorizontal: 8,
  },
  inputPrimary: { alignItems: 'center' },
  sendContainer: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  sendButton: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center',
  },
});
