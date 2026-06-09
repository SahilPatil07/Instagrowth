import { useEffect, useState, useRef } from 'react';
import { View, StyleSheet, FlatList, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, Card, Avatar, TextInput, IconButton, Button, ActivityIndicator } from 'react-native-paper';
import { COLORS } from '../../src/constants/theme';
import { apiClient } from '../../src/lib/api-client';
import { Send, ArrowLeft, MessageSquare, ShieldAlert } from 'lucide-react-native';

export default function InboxScreen() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [selectedConvo, setSelectedConvo] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const fetchConversations = async () => {
    try {
      const response = await apiClient.get('/conversations');
      setConversations(response.data);
    } catch (err) {
      console.warn('Backend offline, using fallback list');
      setConversations([
        {
          id: 'convo_1',
          externalUserId: 'ext_user_1',
          username: 'rahul_codes',
          status: 'ACTIVE',
          instagramAccount: { username: 'my_growth_brand' },
          messages: [{ content: 'Is the coaching program online?', timestamp: new Date().toISOString() }],
        },
        {
          id: 'convo_2',
          externalUserId: 'ext_user_2',
          username: 'priya_fitness',
          status: 'HANDOVER',
          instagramAccount: { username: 'my_growth_brand' },
          messages: [{ content: 'I need details on pricing please', timestamp: new Date().toISOString() }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (convoId: string) => {
    try {
      const response = await apiClient.get(`/conversations/${convoId}/messages`);
      setMessages(response.data);
    } catch (err) {
      // Mock conversation messages
      setMessages([
        { id: '1', senderType: 'USER', content: 'Hey, saw your Reels!' },
        { id: '2', senderType: 'BOT', content: 'Hey! Thanks for watching. Do you want to learn more about our framework?' },
        { id: '3', senderType: 'USER', content: 'Yes! Is the coaching program online?' },
      ]);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, []);

  const handleSelectConvo = (convo: any) => {
    setSelectedConvo(convo);
    fetchMessages(convo.id);
  };

  const handleSendMessage = async () => {
    if (!inputText || !selectedConvo) return;

    const userTypedText = inputText;
    setInputText('');
    setSending(true);

    const newMsg = {
      id: `msg_${Date.now()}`,
      senderType: 'HUMAN',
      content: userTypedText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev: any[]) => [...prev, newMsg]);

    try {
      await apiClient.post(`/conversations/${selectedConvo.id}/messages`, {
        text: userTypedText,
      });
      
      // Update selected convo status dynamically
      setSelectedConvo((prev: any) => ({ ...prev, status: 'HANDOVER' }));
      
      // Fetch threads list in background to sync latest status
      fetchConversations();
    } catch (err) {
      // Mock echo reply in dev mockup mode
      setTimeout(() => {
        setMessages((prev: any[]) => [
          ...prev,
          {
            id: `msg_echo_${Date.now()}`,
            senderType: 'BOT',
            content: 'Offline: Handover paused AI. Type here to reply.',
            timestamp: new Date().toISOString(),
          },
        ]);
      }, 1000);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const toggleHandover = async () => {
    if (!selectedConvo) return;
    const isCurrentlyHandover = selectedConvo.status === 'HANDOVER';
    const nextStatus = isCurrentlyHandover ? 'ACTIVE' : 'HANDOVER';
    
    setSelectedConvo((prev: any) => ({ ...prev, status: nextStatus }));

    try {
      if (nextStatus === 'HANDOVER') {
        await apiClient.post(`/conversations/${selectedConvo.id}/handover`);
      } else {
        // Mock resume API endpoint
        await apiClient.post(`/conversations/${selectedConvo.id}/resume`);
      }
    } catch (err) {
      // Bypassed
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  // Active chat thread screen
  if (selectedConvo) {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        {/* Chat Header */}
        <View style={styles.chatHeader}>
          <IconButton icon={() => <ArrowLeft color="#fff" size={20} />} onPress={() => setSelectedConvo(null)} />
          <View style={styles.chatUserInfo}>
            <Text variant="titleMedium" style={styles.chatUser}>{selectedConvo.username}</Text>
            <Text variant="bodySmall" style={styles.chatSub}>{selectedConvo.instagramAccount.username}</Text>
          </View>
          <Button
            mode={selectedConvo.status === 'HANDOVER' ? 'contained' : 'outlined'}
            onPress={toggleHandover}
            style={styles.handoverBtn}
            textColor={selectedConvo.status === 'HANDOVER' ? '#fff' : COLORS.primary}
          >
            {selectedConvo.status === 'HANDOVER' ? 'Takeover Active' : 'AI Automating'}
          </Button>
        </View>

        {/* Handover Notice Bar */}
        {selectedConvo.status === 'HANDOVER' ? (
          <View style={styles.handoverBar}>
            <ShieldAlert size={14} color={COLORS.warning} />
            <Text style={styles.handoverText}>AI is paused for 24h. You have full manual control.</Text>
          </View>
        ) : null}

        {/* Scrollable messages area */}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messagesList}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {messages.map((item) => {
            const isMe = item.senderType === 'HUMAN' || item.senderType === 'BOT';
            return (
              <View
                key={item.id}
                style={[
                  styles.msgWrapper,
                  isMe ? styles.msgRight : styles.msgLeft,
                ]}
              >
                <View
                  style={[
                    styles.msgBubble,
                    isMe
                      ? (item.senderType === 'BOT' ? styles.botBubble : styles.humanBubble)
                      : styles.userBubble,
                  ]}
                >
                  <Text variant="bodyMedium" style={styles.msgText}>{item.content}</Text>
                </View>
                <Text style={styles.msgTime}>
                  {item.senderType === 'BOT' ? 'AI Bot' : item.senderType === 'HUMAN' ? 'You' : 'User'}
                </Text>
              </View>
            );
          })}
        </ScrollView>

        {/* Chat input footer */}
        <View style={styles.chatInputFooter}>
          <TextInput
            placeholder="Type a message..."
            value={inputText}
            onChangeText={setInputText}
            mode="flat"
            style={styles.chatTextInput}
            textColor="#fff"
            underlineColor="transparent"
            activeUnderlineColor="transparent"
          />
          <IconButton
            icon={() => <Send color={COLORS.primary} size={20} />}
            disabled={sending || !inputText}
            onPress={handleSendMessage}
          />
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Conversation list screen
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>Inbox</Text>
        <Text variant="bodyMedium" style={styles.subtitle}>Monitor customer threads and take over chats</Text>
      </View>

      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.convoCard} onPress={() => handleSelectConvo(item)}>
            <Card.Content style={styles.convoRow}>
              <Avatar.Text
                size={40}
                label={item.username.substring(0, 2).toUpperCase()}
                style={styles.avatar}
                labelStyle={styles.avatarLabel}
              />
              <View style={styles.convoMeta}>
                <View style={styles.nameStatusRow}>
                  <Text variant="titleMedium" style={styles.convoName}>{item.username}</Text>
                  {item.status === 'HANDOVER' ? (
                    <Text variant="labelSmall" style={styles.handoverBadge}>Manual</Text>
                  ) : (
                    <Text variant="labelSmall" style={styles.aiBadge}>AI Active</Text>
                  )}
                </View>
                <Text variant="bodySmall" style={styles.lastMsg} numberOfLines={1}>
                  {item.messages?.[0]?.content || 'Click to view conversation history.'}
                </Text>
              </View>
            </Card.Content>
          </Card>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <MessageSquare size={48} color={COLORS.textMuted} style={styles.emptyIcon} />
            <Text variant="titleMedium" style={styles.emptyText}>No Active Threads</Text>
            <Text variant="bodySmall" style={styles.emptySub}>Connected accounts messages will display here.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  title: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  list: {
    paddingHorizontal: 20,
    gap: 12,
  },
  convoCard: {
    backgroundColor: COLORS.surface,
  },
  convoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    backgroundColor: COLORS.primary,
  },
  avatarLabel: {
    fontWeight: 'bold',
  },
  convoMeta: {
    flex: 1,
  },
  nameStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  convoName: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  handoverBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    color: COLORS.warning,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    fontWeight: 'bold',
    fontSize: 9,
  },
  aiBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    color: COLORS.accent,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    overflow: 'hidden',
    fontWeight: 'bold',
    fontSize: 9,
  },
  lastMsg: {
    color: COLORS.textMuted,
  },
  empty: {
    alignItems: 'center',
    marginTop: 80,
  },
  emptyIcon: {
    marginBottom: 16,
    opacity: 0.7,
  },
  emptyText: {
    color: COLORS.textPrimary,
    fontWeight: 'bold',
  },
  emptySub: {
    color: COLORS.textMuted,
    marginTop: 4,
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 12,
    paddingHorizontal: 10,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  chatUserInfo: {
    flex: 1,
  },
  chatUser: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  chatSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
  },
  handoverBtn: {
    marginRight: 8,
  },
  handoverBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245, 158, 11, 0.2)',
  },
  handoverText: {
    color: COLORS.warning,
    fontSize: 11,
    fontWeight: '600',
  },
  messagesList: {
    padding: 20,
    gap: 16,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  msgWrapper: {
    maxWidth: '80%',
  },
  msgLeft: {
    alignSelf: 'flex-start',
    alignItems: 'flex-start',
  },
  msgRight: {
    alignSelf: 'flex-end',
    alignItems: 'flex-end',
  },
  msgBubble: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  botBubble: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  humanBubble: {
    backgroundColor: COLORS.surfaceCard,
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  userBubble: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
  },
  msgText: {
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  msgTime: {
    fontSize: 9,
    color: COLORS.textMuted,
    marginTop: 4,
    fontWeight: 'bold',
  },
  chatInputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: COLORS.surface,
    gap: 8,
  },
  chatTextInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceCard,
    height: 40,
    borderRadius: 20,
  },
});
