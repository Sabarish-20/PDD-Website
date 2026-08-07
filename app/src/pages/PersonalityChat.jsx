import React, { useState, useEffect, useRef } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Image, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { generateAIResponse } from '../utils/geminiClient';
import { supabase } from '../utils/supabaseClient';
import { Send, Volume2, VolumeX, Sparkles, Paperclip, X, User, ChevronLeft } from 'lucide-react-native';
import { playSpeech } from '../utils/voiceClient';
import { useTheme } from '../theme/theme';
import ScreenWrapper from '../components/ScreenWrapper';
import * as ImagePicker from 'expo-image-picker';

const STARTERS = [
  "Tell me a comforting memory.",
  "What would you say when I’m stressed?",
  "What did you always want for our family?",
  "I miss you. Can we talk?"
];

export default function PersonalityChat({ profile, memories, setActiveTab }) {
  const { colors, typography, spacing } = useTheme();
  
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [attachment, setAttachment] = useState(null); // { base64, mimeType, name, uri }
  const [playingMessageId, setPlayingMessageId] = useState(null);
  
  const scrollViewRef = useRef(null);
  const activeSoundRef = useRef(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages, isTyping]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputText.trim();
    if (!text && !attachment) return;

    setInputText('');
    
    // Add user message
    const userMessage = {
      id: Math.random().toString(),
      role: 'user',
      text,
      mediaBase64: attachment?.base64 || null,
      mediaMimeType: attachment?.mimeType || null,
      mediaUri: attachment?.uri || null,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setAttachment(null);
    setIsTyping(true);

    try {
      const chatHistoryForAPI = messages.map(m => ({
        role: m.role,
        text: m.text,
        mediaBase64: m.mediaBase64,
        mediaMimeType: m.mediaMimeType
      }));

      // Call Gemini API client
      const response = await generateAIResponse({
        profile,
        memories,
        history: chatHistoryForAPI,
        userInput: text,
        mediaBase64: userMessage.mediaBase64,
        mediaMimeType: userMessage.mediaMimeType
      });

      // Add AI Response
      const modelMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, modelMessage]);
    } catch (err) {
      console.error("Chat generation failed:", err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAttachment = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission is required to attach images!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.6,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setAttachment({
          base64: asset.base64,
          mimeType: asset.mimeType || 'image/jpeg',
          name: asset.fileName || 'photo.jpg',
          uri: asset.uri
        });
      }
    } catch (e) {
      console.warn("Attachment error:", e);
    }
  };

  // Text-To-Speech (TTS)
  const handlePlayTTS = async (message) => {
    if (playingMessageId === message.id) {
      if (activeSoundRef.current) {
        if (Platform.OS === 'web') {
          activeSoundRef.current.pause();
        } else {
          activeSoundRef.current.stopAsync();
        }
        activeSoundRef.current = null;
      }
      setPlayingMessageId(null);
      return;
    }

    if (activeSoundRef.current) {
      if (Platform.OS === 'web') {
        activeSoundRef.current.pause();
      } else {
        activeSoundRef.current.stopAsync();
      }
      activeSoundRef.current = null;
    }

    setPlayingMessageId(message.id);

    const soundOrAudioObj = await playSpeech(
      message.text,
      profile?.voice_id,
      profile?.gender,
      () => setPlayingMessageId(message.id),
      () => setPlayingMessageId(null),
      () => setPlayingMessageId(null)
    );

    if (soundOrAudioObj) {
      activeSoundRef.current = soundOrAudioObj;
    }
  };

  useEffect(() => {
    return () => {
      if (activeSoundRef.current) {
        if (Platform.OS === 'web') {
          activeSoundRef.current.pause();
        } else {
          activeSoundRef.current.stopAsync();
        }
        activeSoundRef.current = null;
      }
    };
  }, []);

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: colors.paper2,
      maxHeight: Platform.OS === 'web' ? '80vh' : 'auto',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
      padding: spacing.s4,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.paper3,
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    headerInfo: {
      flex: 1,
    },
    headerName: {
      fontSize: typography.base,
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      color: colors.ink,
      fontWeight: 'bold',
    },
    headerTraits: {
      fontSize: 10,
      color: colors.accent,
      marginTop: 2,
    },
    messagesList: {
      flex: 1,
      padding: spacing.s4,
    },
    messagesContent: {
      gap: spacing.s4,
      paddingBottom: spacing.s6,
    },
    emptyContainer: {
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 40,
      textAlign: 'center',
    },
    emptyTitle: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.lg,
      color: colors.ink,
      marginTop: spacing.s3,
      marginBottom: spacing.s2,
    },
    emptyDesc: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      textAlign: 'center',
      maxWidth: 340,
      marginBottom: spacing.s5,
    },
    startersList: {
      width: '100%',
      maxWidth: 360,
      gap: spacing.s2,
    },
    starterBtn: {
      backgroundColor: colors.paper,
      borderColor: colors.border,
      borderWidth: 1,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s4,
      borderRadius: 20,
      alignItems: 'flex-start',
    },
    starterText: {
      fontSize: typography.xs,
      color: colors.ink,
      fontWeight: '500',
    },
    messageRow: {
      width: '100%',
    },
    attachmentCard: {
      width: 150,
      height: 100,
      borderRadius: 8,
      borderColor: colors.border,
      borderWidth: 1,
      overflow: 'hidden',
      marginBottom: 4,
    },
    attachmentImage: {
      width: '100%',
      height: '100%',
    },
    bubble: {
      maxWidth: '75%',
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s4,
      borderRadius: 16,
      position: 'relative',
    },
    bubbleUser: {
      alignSelf: 'flex-end',
      backgroundColor: colors.accent,
      borderBottomRightRadius: 2,
    },
    bubbleModel: {
      alignSelf: 'flex-start',
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      borderBottomLeftRadius: 2,
    },
    messageText: {
      fontSize: typography.sm,
      lineHeight: 20,
    },
    messageTextUser: {
      color: '#ffffff',
    },
    messageTextModel: {
      color: colors.ink,
    },
    ttsButton: {
      position: 'absolute',
      right: -36,
      bottom: 2,
      padding: 6,
    },
    typingIndicator: {
      flexDirection: 'row',
      gap: 6,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s4,
      borderRadius: 16,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      alignSelf: 'flex-start',
    },
    typingDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.accent,
    },
    previewBar: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
      padding: spacing.s2,
      backgroundColor: colors.paper3,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    previewThumbContainer: {
      width: 40,
      height: 40,
      borderRadius: 6,
      borderColor: colors.border,
      borderWidth: 1,
      overflow: 'hidden',
    },
    previewThumb: {
      width: '100%',
      height: '100%',
    },
    previewInfo: {
      flex: 1,
    },
    previewName: {
      fontSize: typography.xs,
      fontWeight: '600',
      color: colors.ink,
    },
    previewSub: {
      fontSize: 10,
      color: colors.inkMuted,
    },
    inputBar: {
      flexDirection: 'row',
      alignItems: 'center',
      padding: spacing.s3,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      backgroundColor: colors.paper3,
      gap: spacing.s2,
    },
    clipButton: {
      padding: 8,
    },
    input: {
      flex: 1,
      backgroundColor: colors.paper,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: Platform.OS === 'ios' ? 10 : 6,
      paddingHorizontal: spacing.s4,
      fontSize: typography.base,
      color: colors.ink,
    },
    sendButton: {
      backgroundColor: colors.accent,
      padding: 10,
      borderRadius: 12,
      justifyContent: 'center',
      alignItems: 'center',
    }
  });

  return (
    <ScreenWrapper 
      scrollable={false}
      style={styles.container}
      contentContainerStyle={{ padding: 0 }}
    >
      {/* Header */}
      <View style={styles.header}>
        {setActiveTab ? (
          <TouchableOpacity 
            onPress={() => setActiveTab('home')}
            style={{ padding: spacing.s2, marginRight: spacing.s2 }}
          >
            <ChevronLeft size={24} color={colors.ink} />
          </TouchableOpacity>
        ) : null}
        <View style={styles.avatar}>
          {profile?.profile_photo_url ? (
            <Image source={{ uri: profile.profile_photo_url }} style={styles.avatarImage} />
          ) : (
            <User size={20} color={colors.accent} />
          )}
        </View>
        <View style={styles.headerInfo}>
          <Text style={styles.headerName}>{profile?.full_name || "Companion"}</Text>
          <Text style={styles.headerTraits}>
            Inspired by traits: {(profile?.personality_traits || []).join(', ')}
          </Text>
        </View>
      </View>

      {/* Messages list */}
      <ScrollView 
        ref={scrollViewRef}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContent}
        keyboardShouldPersistTaps="handled"
      >
        {messages.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Sparkles size={36} color={colors.accent} />
            <Text style={styles.emptyTitle}>Start a Conversation</Text>
            <Text style={styles.emptyDesc}>
              You can write anything you wish, or pick a starter below to receive comforting thoughts.
            </Text>
            
            <View style={styles.startersList}>
              {STARTERS.map(q => (
                <TouchableOpacity key={q} style={styles.starterBtn} onPress={() => handleSend(q)}>
                  <Text style={styles.starterText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          messages.map(m => {
            const isUser = m.role === 'user';
            return (
              <View key={m.id} style={styles.messageRow}>
                {/* User Attachment */}
                {isUser && m.mediaUri ? (
                  <View style={[styles.attachmentCard, { alignSelf: 'flex-end' }]}>
                    <Image source={{ uri: m.mediaUri }} style={styles.attachmentImage} />
                  </View>
                ) : null}

                {/* Text Bubble */}
                <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleModel]}>
                  <Text style={[styles.messageText, isUser ? styles.messageTextUser : styles.messageTextModel]}>
                    {m.text}
                  </Text>

                  {/* Play speech for Qwen AI model response */}
                  {!isUser ? (
                    <TouchableOpacity style={styles.ttsButton} onPress={() => handlePlayTTS(m)}>
                      {playingMessageId === m.id ? (
                        <VolumeX size={16} color={colors.accent} />
                      ) : (
                        <Volume2 size={16} color={colors.inkMuted} />
                      )}
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })
        )}

        {isTyping ? (
          <View style={styles.typingIndicator}>
            <View style={styles.typingDot} />
            <View style={[styles.typingDot, { opacity: 0.6 }]} />
            <View style={[styles.typingDot, { opacity: 0.3 }]} />
          </View>
        ) : null}
      </ScrollView>

      {/* Attachment Preview */}
      {attachment ? (
        <View style={styles.previewBar}>
          <View style={styles.previewThumbContainer}>
            <Image source={{ uri: attachment.uri }} style={styles.previewThumb} />
          </View>
          <View style={styles.previewInfo}>
            <Text style={styles.previewName}>{attachment.name}</Text>
            <Text style={styles.previewSub}>Image Attachment</Text>
          </View>
          <TouchableOpacity onPress={() => setAttachment(null)}>
            <X size={18} color={colors.inkMuted} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TouchableOpacity style={styles.clipButton} onPress={handleAttachment}>
          <Paperclip size={20} color={colors.inkMuted} />
        </TouchableOpacity>

        <TextInput 
          style={styles.input}
          placeholder="Share your thoughts..."
          placeholderTextColor={colors.inkMuted}
          value={inputText}
          onChangeText={setInputText}
          editable={!isTyping}
        />

        <TouchableOpacity 
          style={[styles.sendButton, { opacity: (!inputText.trim() && !attachment) || isTyping ? 0.6 : 1 }]} 
          onPress={() => handleSend()}
          disabled={(!inputText.trim() && !attachment) || isTyping}
        >
          <Send size={16} color="#ffffff" />
        </TouchableOpacity>
      </View>
    </ScreenWrapper>
  );
}
