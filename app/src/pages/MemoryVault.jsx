import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, Modal, FlatList, Dimensions, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Plus, ImageIcon, Video, Volume2, BookOpen, Heart, X, Upload } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import ScreenWrapper from '../components/ScreenWrapper';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

const EMOTIONS = ["Happy", "Funny", "Proud", "Bittersweet", "Peaceful"];
const TYPES = ["Photo", "Voice Note", "Video", "Written Story"];

export default function MemoryVault({ token, user, profile, memories, setMemories }) {
  const { colors, typography, spacing } = useTheme();
  
  const [filterType, setFilterType] = useState('All');
  const [filterEmotion, setFilterEmotion] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);

  // Form states
  const [type, setType] = useState('Photo');
  const [title, setTitle] = useState('');
  const [emotion, setEmotion] = useState('Peaceful');
  const [memoryDate, setMemoryDate] = useState('');
  const [contentFile, setContentFile] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const sub = Dimensions.addEventListener('change', ({ window }) => {
      setScreenWidth(window.width);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    fetchMemories();

    if (!user) return;

    // Real-time listener for memories
    const channel = supabase
      .channel('memories-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memories', filter: `profile_id=eq.${profile.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMemories(prev => {
              if (prev.some(m => m.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            setMemories(prev => prev.filter(m => m.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setMemories(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profile]);

  const fetchMemories = async () => {
    if (!user || !profile) return;
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('profile_id', profile.id)
        .order('memory_date', { ascending: false });

      if (error) throw error;
      if (data) setMemories(data);
    } catch (err) {
      console.error("Error fetching vault memories:", err);
    }
  };

  const handleMediaPick = async () => {
    try {
      if (type === 'Photo' || type === 'Video') {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          alert('Permission is required to access your library!');
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: type === 'Photo' ? ImagePicker.MediaTypeOptions.Images : ImagePicker.MediaTypeOptions.Videos,
          allowsEditing: true,
          quality: 0.6,
          base64: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          // Set standard base64/URI string
          setContentFile(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
        }
      } else if (type === 'Voice Note') {
        const result = await DocumentPicker.getDocumentAsync({
          type: 'audio/*',
          copyToCacheDirectory: true,
        });

        if (!result.canceled && result.assets && result.assets.length > 0) {
          const asset = result.assets[0];
          setContentFile(asset.uri);
        }
      }
    } catch (e) {
      console.warn("Media selection failed", e);
    }
  };

  const handleAddMemory = async () => {
    if (!title.trim() || !memoryDate || !user || !profile) {
      alert("Please provide a title and date");
      return;
    }

    setIsLoading(true);

    const formattedDate = new Date(memoryDate);
    if (isNaN(formattedDate.getTime())) {
      alert("Invalid date format. Use YYYY-MM-DD.");
      setIsLoading(false);
      return;
    }

    const memoryData = {
      user_id: user.id,
      type,
      title: title.trim(),
      content: type === 'Written Story' ? storyContent.trim() : contentFile,
      emotion,
      memory_date: formattedDate.toISOString(),
    };

    try {
      const { data, error } = await supabase
        .from('memories')
        .insert([memoryData])
        .select()
        .single();

      if (error) throw error;

      setMemories([data, ...memories]);
      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error("Error inserting memory:", err);
      alert(err.message || "Failed to save memory.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setType('Photo');
    setTitle('');
    setEmotion('Peaceful');
    setMemoryDate('');
    setContentFile('');
    setStoryContent('');
  };

  const getIcon = (itemType, size = 18, color = colors.accent) => {
    switch (itemType) {
      case 'Photo': return <ImageIcon size={size} color={color} />;
      case 'Video': return <Video size={size} color={color} />;
      case 'Voice Note': return <Volume2 size={size} color={color} />;
      case 'Written Story': return <BookOpen size={size} color={color} />;
      default: return <Heart size={size} color={color} />;
    }
  };

  const filteredMemories = memories.filter(m => {
    const matchesType = filterType === 'All' || m.type === filterType;
    const matchesEmotion = filterEmotion === 'All' || m.emotion === filterEmotion;
    return matchesType && matchesEmotion;
  });

  const numColumns = screenWidth > 768 ? 3 : screenWidth > 480 ? 2 : 1;
  const cardWidth = `${100 / numColumns - 2}%`;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.paper,
    },
    scrollContent: {
      padding: spacing.s5,
      paddingBottom: spacing.s16,
    },
    headerRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: spacing.s4,
      marginBottom: spacing.s5,
    },
    title: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.xxl,
      fontWeight: 'bold',
      color: colors.ink,
    },
    subtitle: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: 2,
    },
    addButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s1,
      backgroundColor: colors.accent,
      paddingVertical: spacing.s2,
      paddingHorizontal: spacing.s4,
      borderRadius: 12,
    },
    addButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.xs,
    },
    filtersContainer: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      padding: spacing.s3,
      gap: spacing.s3,
      marginBottom: spacing.s6,
    },
    filterScroll: {
      flexDirection: 'row',
    },
    filterBtn: {
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.paper,
      marginRight: spacing.s2,
    },
    filterBtnActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    filterBtnActiveTint: {
      backgroundColor: colors.accentTint,
      borderColor: colors.accent,
    },
    filterText: {
      fontSize: typography.xs,
      color: colors.ink,
      fontWeight: '500',
    },
    filterTextActive: {
      color: '#ffffff',
    },
    filterTextActiveColor: {
      color: colors.accent,
    },
    divider: {
      height: 1,
      backgroundColor: colors.border,
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.s4,
    },
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s4,
      width: cardWidth,
      marginBottom: spacing.s1,
    },
    cardHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.s3,
    },
    cardType: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s1,
      fontSize: typography.xs,
      fontWeight: '700',
      color: colors.accent,
    },
    cardDate: {
      fontSize: typography.xs,
      color: colors.inkMuted,
    },
    mediaPhoto: {
      width: '100%',
      height: 160,
      borderRadius: 8,
      borderColor: colors.border,
      borderWidth: 1,
      marginBottom: spacing.s3,
    },
    mediaVideo: {
      width: '100%',
      height: 160,
      borderRadius: 8,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: spacing.s3,
    },
    mediaVoice: {
      width: '100%',
      padding: spacing.s4,
      borderRadius: 8,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
      marginBottom: spacing.s3,
    },
    mediaVoiceText: {
      fontSize: typography.xs,
      color: colors.inkMuted,
    },
    mediaStory: {
      padding: spacing.s3,
      borderRadius: 8,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      minHeight: 80,
      fontStyle: 'italic',
      fontSize: typography.sm,
      color: colors.ink,
      marginBottom: spacing.s3,
    },
    cardTitle: {
      fontSize: typography.sm,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s2,
    },
    emotionTag: {
      alignSelf: 'flex-start',
      fontSize: 10,
      fontWeight: 'bold',
      paddingVertical: 2,
      paddingHorizontal: 8,
      borderRadius: 10,
      backgroundColor: colors.accentTint,
      color: colors.accent,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: spacing.s5,
    },
    modalCard: {
      backgroundColor: colors.paper,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.s6,
      width: '100%',
      maxWidth: 500,
      position: 'relative',
    },
    modalCloseBtn: {
      position: 'absolute',
      right: spacing.s4,
      top: spacing.s4,
      zIndex: 10,
    },
    modalTitle: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.lg,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s5,
    },
    formGroup: {
      marginBottom: spacing.s4,
    },
    formLabel: {
      fontSize: typography.xs,
      fontWeight: '600',
      color: colors.inkMuted,
      marginBottom: spacing.s1,
    },
    formInput: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: Platform.OS === 'ios' ? spacing.s3 : spacing.s2,
      paddingHorizontal: spacing.s4,
      fontSize: typography.base,
      color: colors.ink,
    },
    formRow: {
      flexDirection: 'row',
      gap: spacing.s3,
      marginBottom: spacing.s4,
    },
    flex1: {
      flex: 1,
    },
    mediaUploadBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.s2,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      paddingVertical: spacing.s3,
      borderRadius: 12,
    },
    mediaUploadBtnText: {
      color: colors.ink,
      fontSize: typography.sm,
      fontWeight: '600',
    },
    saveButton: {
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: spacing.s2,
    },
    saveButtonText: {
      color: '#ffffff',
      fontSize: typography.sm,
      fontWeight: 'bold',
    },
    emptyCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 60,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      color: colors.inkMuted,
      fontSize: typography.base,
    }
  });

  return (
    <ScreenWrapper scrollable={true}>
        {/* Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.title}>Memory Vault</Text>
            <Text style={styles.subtitle}>A library of your most cherished moments</Text>
          </View>
          <TouchableOpacity style={styles.addButton} onPress={() => setShowAddModal(true)}>
            <Plus size={16} color="#ffffff" />
            <Text style={styles.addButtonText}>Add Memory</Text>
          </TouchableOpacity>
        </View>

        {/* Filters */}
        <View style={styles.filtersContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {['All', ...TYPES].map(t => {
              const active = filterType === t;
              return (
                <TouchableOpacity 
                  key={t}
                  style={[styles.filterBtn, active && styles.filterBtnActive]}
                  onPress={() => setFilterType(t)}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActive]}>{t}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <View style={styles.divider} />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {['All', ...EMOTIONS].map(emo => {
              const active = filterEmotion === emo;
              return (
                <TouchableOpacity 
                  key={emo}
                  style={[styles.filterBtn, active && styles.filterBtnActiveTint]}
                  onPress={() => setFilterEmotion(emo)}
                >
                  <Text style={[styles.filterText, active && styles.filterTextActiveColor]}>{emo}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Grid of Memories */}
        {filteredMemories.length > 0 ? (
          <View style={styles.grid}>
            {filteredMemories.map(m => (
              <View key={m.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {getIcon(m.type, 14, colors.accent)}
                    <Text style={styles.cardType}>{m.type}</Text>
                  </View>
                  <Text style={styles.cardDate}>
                    {new Date(m.memory_date).toLocaleDateString()}
                  </Text>
                </View>

                {m.type === 'Photo' && m.content ? (
                  <Image source={{ uri: m.content }} style={styles.mediaPhoto} resizeMode="cover" />
                ) : null}

                {m.type === 'Video' ? (
                  <View style={styles.mediaVideo}>
                    <Video size={32} color={colors.accent} />
                  </View>
                ) : null}

                {m.type === 'Voice Note' ? (
                  <View style={styles.mediaVoice}>
                    <Volume2 size={20} color={colors.accent} />
                    <Text style={styles.mediaVoiceText}>Audio Playback</Text>
                  </View>
                ) : null}

                {m.type === 'Written Story' ? (
                  <Text style={styles.mediaStory}>"{m.content}"</Text>
                ) : null}

                <Text style={styles.cardTitle}>{m.title}</Text>
                <Text style={styles.emotionTag}>{m.emotion}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No memories match the selected filters.</Text>
          </View>
        )}


      {/* Add Memory Modal */}
      <Modal visible={showAddModal} transparent animationType="fade" onRequestClose={() => setShowAddModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <TouchableOpacity style={styles.modalCloseBtn} onPress={() => setShowAddModal(false)}>
              <X size={20} color={colors.inkMuted} />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Add Memory</Text>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Memory Type</Text>
                <View style={styles.rowSelector}>
                  {TYPES.map(t => {
                    const active = type === t;
                    return (
                      <TouchableOpacity 
                        key={t}
                        style={[styles.selectorItem, active && styles.selectorItemActive]}
                        onPress={() => {
                          setType(t);
                          setContentFile('');
                        }}
                      >
                        <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{t}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.formGroup}>
                <Text style={styles.formLabel}>Caption / Title</Text>
                <TextInput 
                  style={styles.formInput}
                  placeholder="e.g. Summer trip to the beach"
                  placeholderTextColor={colors.inkMuted}
                  value={title}
                  onChangeText={setTitle}
                />
              </View>

              <View style={styles.formRow}>
                <View style={styles.flex1}>
                  <Text style={styles.formLabel}>Date (YYYY-MM-DD)</Text>
                  <TextInput 
                    style={styles.formInput}
                    placeholder="2026-08-05"
                    placeholderTextColor={colors.inkMuted}
                    value={memoryDate}
                    onChangeText={setMemoryDate}
                  />
                </View>

                <View style={styles.flex1}>
                  <Text style={styles.formLabel}>Emotion Tag</Text>
                  <View style={styles.rowSelector}>
                    {EMOTIONS.slice(0, 3).map(emo => {
                      const active = emotion === emo;
                      return (
                        <TouchableOpacity 
                          key={emo}
                          style={[styles.selectorItem, { paddingHorizontal: 8 }, active && styles.selectorItemActive]}
                          onPress={() => setEmotion(emo)}
                        >
                          <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{emo}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </View>

              {type === 'Written Story' ? (
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Write Story</Text>
                  <TextInput 
                    style={[styles.formInput, styles.textArea]}
                    placeholder="Write down the details of this story..."
                    placeholderTextColor={colors.inkMuted}
                    value={storyContent}
                    onChangeText={setStoryContent}
                    multiline
                    numberOfLines={4}
                  />
                </View>
              ) : (
                <View style={styles.formGroup}>
                  <Text style={styles.formLabel}>Select File</Text>
                  <TouchableOpacity style={styles.mediaUploadBtn} onPress={handleMediaPick} disabled={isLoading}>
                    <Upload size={16} color={colors.ink} />
                    <Text style={styles.mediaUploadBtnText}>
                      {contentFile ? "File Selected" : `Choose ${type}`}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <TouchableOpacity style={styles.saveButton} onPress={handleAddMemory} disabled={isLoading}>
                {isLoading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Memory</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}
