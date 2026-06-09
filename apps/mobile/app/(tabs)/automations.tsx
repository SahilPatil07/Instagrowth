import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, FlatList, Modal } from 'react-native';
import { Text, Card, Button, Switch, TextInput, FAB, IconButton } from 'react-native-paper';
import { COLORS } from '../../src/constants/theme';
import { apiClient } from '../../src/lib/api-client';
import { Cpu, Plus, X, Trash2 } from 'lucide-react-native';

export default function AutomationsScreen() {
  const [automations, setAutomations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Form fields for new automation
  const [name, setName] = useState('');
  const [type, setType] = useState<'COMMENT_TO_DM' | 'KEYWORD_REPLY' | 'AI_AGENT'>('COMMENT_TO_DM');
  const [keyword, setKeyword] = useState('');
  const [template, setTemplate] = useState('');
  const [aiPrompt, setAiPrompt] = useState('');

  const fetchAutomations = async () => {
    try {
      const response = await apiClient.get('/automations');
      setAutomations(response.data);
    } catch (err) {
      console.warn('Backend offline, using fallback UI list');
      setAutomations([
        {
          id: 'auto_1',
          name: 'Viral Reels Trigger',
          type: 'COMMENT_TO_DM',
          triggerKeyword: 'GROW',
          dmMessageTemplate: 'Here is your growth workbook: https://example.com/workbook',
          status: 'ACTIVE',
        },
        {
          id: 'auto_2',
          name: 'AI Support Assistant',
          type: 'AI_AGENT',
          aiPrompt: 'Answer questions politely and refer high quality leads to contact@mysaas.com',
          status: 'ACTIVE',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAutomations();
  }, []);

  const handleToggle = async (id: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    // Optimistic UI update
    setAutomations(prev =>
      prev.map(item => (item.id === id ? { ...item, status: nextStatus } : item))
    );

    try {
      // FIXED: Use correct REST PATCH endpoint instead of apiClient.prisma
      await apiClient.patch(`/automations/${id}`, { status: nextStatus });
    } catch (err) {
      // Revert if API failed or ignore in dev mockup
    }
  };

  const handleCreate = async () => {
    if (!name) return;

    const newAuto = {
      id: `auto_${Date.now()}`,
      name,
      type,
      triggerKeyword: keyword || null,
      dmMessageTemplate: template || null,
      aiPrompt: aiPrompt || null,
      status: 'ACTIVE',
    };

    setAutomations(prev => [newAuto, ...prev]);
    setModalVisible(false);
    
    // Reset Form
    setName('');
    setKeyword('');
    setTemplate('');
    setAiPrompt('');

    try {
      await apiClient.post('/automations', {
        name,
        type,
        triggerKeyword: keyword,
        dmMessageTemplate: template,
        aiPrompt,
        instagramAccountId: 'temp-placeholder', // Backend auto-assigns or retrieves
      });
    } catch (err) {
      // Handled or ignored in mockup mode
    }
  };

  const handleDelete = async (id: string) => {
    setAutomations(prev => prev.filter(item => item.id !== id));
    try {
      await apiClient.delete(`/automations/${id}`);
    } catch (err) {
      // Ignored
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>Automations</Text>
        <Text variant="bodyMedium" style={styles.subtitle}>Configure comments and DM response triggers</Text>
      </View>

      <FlatList
        data={automations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Card.Content style={styles.cardHeader}>
              <View style={styles.iconTitleRow}>
                <View style={styles.iconWrapper}>
                  <Cpu size={18} color={COLORS.primary} />
                </View>
                <View>
                  <Text variant="titleMedium" style={styles.cardTitle}>{item.name}</Text>
                  <Text variant="bodySmall" style={styles.cardType}>{item.type.replace(/_/g, ' ')}</Text>
                </View>
              </View>
              <Switch
                value={item.status === 'ACTIVE'}
                onValueChange={() => handleToggle(item.id, item.status)}
                color={COLORS.primary}
              />
            </Card.Content>

            <Card.Content style={styles.cardBody}>
              {item.triggerKeyword ? (
                <Text variant="bodyMedium" style={styles.bodyText}>
                  Keyword trigger: <Text style={styles.highlightText}>"{item.triggerKeyword}"</Text>
                </Text>
              ) : null}
              {item.dmMessageTemplate ? (
                <Text variant="bodySmall" style={styles.templateText} numberOfLines={2}>
                  Template: {item.dmMessageTemplate}
                </Text>
              ) : null}
              {item.aiPrompt ? (
                <Text variant="bodySmall" style={styles.templateText} numberOfLines={2}>
                  AI Prompt: {item.aiPrompt}
                </Text>
              ) : null}
            </Card.Content>

            <Card.Actions style={styles.actions}>
              <IconButton
                icon={() => <Trash2 size={16} color={COLORS.error} />}
                onPress={() => handleDelete(item.id)}
              />
            </Card.Actions>
          </Card>
        )}
      />

      {/* Floating Add Button */}
      <FAB
        icon={() => <Plus color="#fff" size={24} />}
        style={styles.fab}
        onPress={() => setModalVisible(true)}
      />

      {/* Creation Modal Form */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text variant="titleLarge" style={styles.modalTitle}>New Automation</Text>
              <IconButton icon={() => <X size={20} color="#fff" />} onPress={() => setModalVisible(false)} />
            </View>

            <ScrollView contentContainerStyle={styles.modalScroll}>
              <TextInput
                label="Automation Name"
                value={name}
                onChangeText={setName}
                mode="outlined"
                style={styles.input}
                textColor="#fff"
              />

              <View style={styles.typeSelector}>
                <Text variant="labelLarge" style={styles.label}>Trigger Type</Text>
                <View style={styles.typeRow}>
                  <Button
                    mode={type === 'COMMENT_TO_DM' ? 'contained' : 'outlined'}
                    onPress={() => setType('COMMENT_TO_DM')}
                    style={styles.typeBtn}
                  >
                    Comment to DM
                  </Button>
                  <Button
                    mode={type === 'AI_AGENT' ? 'contained' : 'outlined'}
                    onPress={() => setType('AI_AGENT')}
                    style={styles.typeBtn}
                  >
                    AI Agent
                  </Button>
                </View>
              </View>

              {type === 'COMMENT_TO_DM' ? (
                <>
                  <TextInput
                    label="Trigger Keyword (e.g. GROW)"
                    value={keyword}
                    onChangeText={setKeyword}
                    mode="outlined"
                    autoCapitalize="characters"
                    style={styles.input}
                    textColor="#fff"
                  />
                  <TextInput
                    label="Direct Message Template"
                    value={template}
                    onChangeText={setTemplate}
                    mode="outlined"
                    multiline
                    numberOfLines={4}
                    style={styles.input}
                    textColor="#fff"
                  />
                </>
              ) : (
                <TextInput
                  label="Instructions / System Prompt for AI"
                  value={aiPrompt}
                  onChangeText={setAiPrompt}
                  mode="outlined"
                  multiline
                  numberOfLines={4}
                  placeholder="Explain what your business is and what the AI should tell users..."
                  style={styles.input}
                  textColor="#fff"
                />
              )}

              <Button
                mode="contained"
                onPress={handleCreate}
                style={styles.btnSave}
              >
                Save Automation
              </Button>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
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
    paddingBottom: 100,
    gap: 16,
  },
  card: {
    backgroundColor: COLORS.surface,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(139, 92, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardTitle: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  cardType: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardBody: {
    paddingTop: 0,
    paddingBottom: 8,
  },
  bodyText: {
    color: COLORS.textPrimary,
  },
  highlightText: {
    color: COLORS.primary,
    fontWeight: 'bold',
  },
  templateText: {
    color: COLORS.textMuted,
    marginTop: 6,
    lineHeight: 16,
  },
  actions: {
    justifyContent: 'flex-end',
    paddingVertical: 0,
  },
  fab: {
    position: 'absolute',
    margin: 20,
    right: 0,
    bottom: 20,
    backgroundColor: COLORS.primary,
    borderRadius: 28,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  modalScroll: {
    gap: 16,
    paddingBottom: 40,
  },
  input: {
    backgroundColor: COLORS.surfaceCard,
    marginBottom: 4,
  },
  typeSelector: {
    marginVertical: 4,
  },
  label: {
    color: COLORS.textSecondary,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  typeBtn: {
    flex: 1,
  },
  btnSave: {
    backgroundColor: COLORS.primary,
    paddingVertical: 6,
    marginTop: 12,
  },
});
