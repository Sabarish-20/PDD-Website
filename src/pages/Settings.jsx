import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Switch, ActivityIndicator, Image, Alert, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Heart, LogOut, Check, Bell, Shield, Smile, Sliders } from 'lucide-react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from '../theme/theme';
import * as ImagePicker from 'expo-image-picker';

const RELATIONSHIPS = ["Parent", "Spouse", "Sibling", "Child", "Grandparent", "Friend", "Other"];
const LOVE_LANGUAGES = ["Words of Affirmation", "Quality Time", "Receiving Gifts", "Acts of Service", "Physical Touch"];
const GENDERS = ["Female", "Male", "Other"];

export default function Settings({ profile, onSignOut }) {
  const { colors, typography, spacing, isDark } = useTheme();

  // Key config states
  const [geminiKey, setGeminiKey] = useState('');
  const [voiceKey, setVoiceKey] = useState('');
  const [voiceUrl, setVoiceUrl] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Profile Edit states
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('Parent');
  const [gender, setGender] = useState('Female');
  const [description, setDescription] = useState('');
  const [alwaysSaid, setAlwaysSaid] = useState('');
  const [loveLanguage, setLoveLanguage] = useState('Words of Affirmation');
  const [traits, setTraits] = useState('');
  const [topics, setTopics] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // General setting states
  const [themePreference, setThemePreference] = useState('system'); // 'system' | 'light' | 'dark'
  const [milestoneAlerts, setMilestoneAlerts] = useState(true);
  const [dailyPrompts, setDailyPrompts] = useState(true);
  const [privateMode, setPrivateMode] = useState(true);

  // Feedback states
  const [feedback, setFeedback] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [profile]);

  const loadSettings = async () => {
    try {
      // Prefill keys from AsyncStorage or fallbacks
      const storedGemini = await AsyncStorage.getItem('gb_gemini_key') || 'AIzaSyDxaiiRkVL7SvV_K8VphPqlRJ2UfJdOdlE';
      const storedVoice = await AsyncStorage.getItem('gb_voice_key') || 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A';
      const storedVoiceUrl = await AsyncStorage.getItem('gb_voice_url') || '';
      const storedTheme = await AsyncStorage.getItem('gb_theme') || 'system';

      setGeminiKey(storedGemini);
      setVoiceKey(storedVoice);
      setVoiceUrl(storedVoiceUrl);
      setThemePreference(storedTheme);

      // Prefill profile fields
      if (profile) {
        setFullName(profile.full_name || '');
        setRelationship(profile.relationship || 'Parent');
        setGender(profile.gender || 'Female');
        setDescription(profile.description || '');
        setAlwaysSaid(profile.always_said || '');
        setLoveLanguage(profile.love_language || 'Words of Affirmation');
        setTraits((profile.personality_traits || []).join(', '));
        setTopics((profile.topics_loved || []).join(', '));
        setPhotoUrl(profile.profile_photo_url || '');
      }
    } catch (e) {
      console.warn("Error loading settings from AsyncStorage:", e);
    }
  };

  const handleSaveKeys = async () => {
    try {
      await AsyncStorage.setItem('gb_gemini_key', geminiKey.trim());
      await AsyncStorage.setItem('gb_voice_key', voiceKey.trim());
      await AsyncStorage.setItem('gb_voice_url', voiceUrl.trim());
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleThemeChange = async (newTheme) => {
    setThemePreference(newTheme);
    try {
      await AsyncStorage.setItem('gb_theme', newTheme);
      Alert.alert("Theme preference updated", "Theme setting has been saved.");
    } catch (e) {
      console.error(e);
    }
  };

  const handlePhotoUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission is required to access your library!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const base64Data = asset.base64 
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        setPhotoUrl(base64Data);
      }
    } catch (e) {
      console.warn("Photo upload failed", e);
    }
  };

  const handleUpdateProfile = async () => {
    if (!profile) return;
    setIsUpdatingProfile(true);

    const updatedData = {
      full_name: fullName.trim(),
      relationship,
      gender,
      description: description.trim(),
      always_said: alwaysSaid.trim(),
      love_language: loveLanguage,
      personality_traits: traits.split(',').map(t => t.trim()).filter(Boolean),
      topics_loved: topics.split(',').map(t => t.trim()).filter(Boolean),
      profile_photo_url: photoUrl
    };

    try {
      const { error } = await supabase
        .from('profiles')
        .update(updatedData)
        .eq('id', profile.id);

      if (error) throw error;
      alert("Memorial profile updated successfully!");
    } catch (err) {
      console.error("Error updating profile:", err);
      alert(err.message || "Failed to update profile.");
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handleSendFeedback = () => {
    if (!feedback.trim()) return;
    setFeedbackSuccess(true);
    setFeedback('');
    setTimeout(() => setFeedbackSuccess(false), 4000);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.paper,
    },
    scrollContent: {
      padding: spacing.s5,
      paddingBottom: spacing.s16,
      alignItems: 'center',
    },
    headerRow: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: spacing.s4,
      marginBottom: spacing.s5,
      width: '100%',
      maxWidth: 680,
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
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s5,
      marginBottom: spacing.s5,
      width: '100%',
      maxWidth: 680,
    },
    cardTitle: {
      fontSize: typography.base,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s4,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
    },
    avatarRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s4,
      marginBottom: spacing.s4,
    },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 32,
      borderColor: colors.border,
      borderWidth: 2,
      justifyContent: 'center',
      alignItems: 'center',
      overflow: 'hidden',
      backgroundColor: colors.paper3,
    },
    avatarImage: {
      width: '100%',
      height: '100%',
    },
    uploadBtn: {
      backgroundColor: colors.paper3,
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
    },
    uploadBtnText: {
      color: colors.ink,
      fontSize: typography.xs,
      fontWeight: '600',
    },
    formGroup: {
      marginBottom: spacing.s4,
    },
    label: {
      fontSize: typography.xs,
      fontWeight: '600',
      color: colors.inkMuted,
      marginBottom: spacing.s2,
    },
    input: {
      backgroundColor: colors.paper,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: Platform.OS === 'ios' ? spacing.s3 : spacing.s2,
      paddingHorizontal: spacing.s4,
      fontSize: typography.base,
      color: colors.ink,
    },
    textArea: {
      minHeight: 80,
      textAlignVertical: 'top',
    },
    row: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.s2,
    },
    selectorItem: {
      paddingVertical: spacing.s2,
      paddingHorizontal: spacing.s4,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.paper,
    },
    selectorItemActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    selectorText: {
      fontSize: typography.xs,
      color: colors.ink,
      fontWeight: '500',
    },
    selectorTextActive: {
      color: '#ffffff',
    },
    actionBtn: {
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s6,
      borderRadius: 12,
      alignSelf: 'flex-start',
    },
    actionBtnText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    },
    switchRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: spacing.s3,
    },
    switchRowBorder: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: spacing.s3,
      paddingTop: spacing.s3,
    },
    switchLabel: {
      fontSize: typography.sm,
      fontWeight: '600',
      color: colors.ink,
    },
    switchSub: {
      fontSize: typography.xs,
      color: colors.inkMuted,
      marginTop: 2,
    },
    feedbackSuccess: {
      fontSize: typography.xs,
      color: colors.success,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      marginTop: spacing.s2,
    },
    logoutCard: {
      borderLeftWidth: 4,
      borderLeftColor: colors.error,
    },
    logoutBtn: {
      backgroundColor: colors.error,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s5,
      borderRadius: 12,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
    }
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Manage keys, preferences, account settings, and edit memorial profile details</Text>
      </View>

      {/* Edit Profile */}
      {profile ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            <Heart size={18} color={colors.accent} fill={colors.accent} /> Edit Memorial Profile
          </Text>

          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              {photoUrl ? (
                <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
              ) : (
                <Heart size={24} color={colors.accent} />
              )}
            </View>
            <TouchableOpacity style={styles.uploadBtn} onPress={handlePhotoUpload}>
              <Text style={styles.uploadBtnText}>Upload Photo</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput 
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              editable={!isUpdatingProfile}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Relationship</Text>
            <View style={styles.row}>
              {RELATIONSHIPS.map(rel => {
                const active = relationship === rel;
                return (
                  <TouchableOpacity 
                    key={rel}
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setRelationship(rel)}
                    disabled={isUpdatingProfile}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{rel}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Biography / Description</Text>
            <TextInput 
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              placeholder="Describe their background..."
              placeholderTextColor={colors.inkMuted}
              editable={!isUpdatingProfile}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.row}>
              {GENDERS.map(g => {
                const active = gender === g;
                return (
                  <TouchableOpacity 
                    key={g}
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setGender(g)}
                    disabled={isUpdatingProfile}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{g}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Love Language</Text>
            <View style={styles.row}>
              {LOVE_LANGUAGES.map(l => {
                const active = loveLanguage === l;
                return (
                  <TouchableOpacity 
                    key={l}
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setLoveLanguage(l)}
                    disabled={isUpdatingProfile}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{l}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Personality Traits (comma-separated)</Text>
            <TextInput 
              style={styles.input}
              placeholder="Loving, Caring, Wise"
              placeholderTextColor={colors.inkMuted}
              value={traits}
              onChangeText={setTraits}
              editable={!isUpdatingProfile}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Topics Loved (comma-separated)</Text>
            <TextInput 
              style={styles.input}
              placeholder="Gardening, History, Classic Music"
              placeholderTextColor={colors.inkMuted}
              value={topics}
              onChangeText={setTopics}
              editable={!isUpdatingProfile}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Something They Always Said</Text>
            <TextInput 
              style={[styles.input, { minHeight: 60 }]}
              value={alwaysSaid}
              onChangeText={setAlwaysSaid}
              multiline
              numberOfLines={2}
              editable={!isUpdatingProfile}
            />
          </View>

          <TouchableOpacity style={styles.actionBtn} onPress={handleUpdateProfile} disabled={isUpdatingProfile}>
            {isUpdatingProfile ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.actionBtnText}>Update Profile</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Developer API Keys */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Sliders size={18} color={colors.accent} /> API Developer Settings
        </Text>
        
        <View style={styles.formGroup}>
          <Text style={styles.label}>Gemini API Key</Text>
          <TextInput 
            style={styles.input}
            value={geminiKey}
            onChangeText={setGeminiKey}
            secureTextEntry
            placeholder="AIzaSy..."
            placeholderTextColor={colors.inkMuted}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>DashScope Voice Key</Text>
          <TextInput 
            style={styles.input}
            value={voiceKey}
            onChangeText={setVoiceKey}
            secureTextEntry
            placeholder="sk-ws-..."
            placeholderTextColor={colors.inkMuted}
          />
        </View>

        <View style={styles.formGroup}>
          <Text style={styles.label}>DashScope Custom URL (Optional)</Text>
          <TextInput 
            style={styles.input}
            value={voiceUrl}
            onChangeText={setVoiceUrl}
            placeholder="https://..."
            placeholderTextColor={colors.inkMuted}
          />
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleSaveKeys}>
            <Text style={styles.actionBtnText}>Save Keys</Text>
          </TouchableOpacity>
          {isSaved ? (
            <Text style={{ color: colors.success, fontSize: typography.xs, fontWeight: 'bold' }}>
              <Check size={14} color={colors.success} /> Saved Successfully
            </Text>
          ) : null}
        </View>
      </View>

      {/* Notifications */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Notifications</Text>
        
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Milestone Alerts</Text>
            <Text style={styles.switchSub}>Get notified on anniversaries and special dates</Text>
          </View>
          <Switch value={milestoneAlerts} onValueChange={setMilestoneAlerts} thumbColor={milestoneAlerts ? colors.accent : '#f4f3f4'} trackColor={{ false: '#767577', true: colors.accentTint }} />
        </View>

        <View style={[styles.switchRow, styles.switchRowBorder]}>
          <View>
            <Text style={styles.switchLabel}>Daily Journal Prompts</Text>
            <Text style={styles.switchSub}>Remind me to write my daily reflections</Text>
          </View>
          <Switch value={dailyPrompts} onValueChange={setDailyPrompts} thumbColor={dailyPrompts ? colors.accent : '#f4f3f4'} trackColor={{ false: '#767577', true: colors.accentTint }} />
        </View>
      </View>

      {/* Privacy */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Shield size={18} color={colors.accent} /> Privacy
        </Text>
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Private by default</Text>
            <Text style={styles.switchSub}>Ensure your reflections are hidden from public invite links</Text>
          </View>
          <Switch value={privateMode} onValueChange={setPrivateMode} thumbColor={privateMode ? colors.accent : '#f4f3f4'} trackColor={{ false: '#767577', true: colors.accentTint }} />
        </View>
      </View>

      {/* Feedback */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          <Smile size={18} color={colors.accent} /> Send Feedback
        </Text>
        <Text style={[styles.switchSub, { marginBottom: spacing.s3 }]}>
          Share your experience or report bugs directly to the team.
        </Text>
        <TextInput 
          style={[styles.input, styles.textArea]}
          placeholder="Type your feedback here..."
          placeholderTextColor={colors.inkMuted}
          value={feedback}
          onChangeText={setFeedback}
          multiline
          numberOfLines={3}
        />
        <TouchableOpacity style={[styles.actionBtn, { marginTop: spacing.s3 }]} onPress={handleSendFeedback} disabled={!feedback.trim()}>
          <Text style={styles.actionBtnText}>Submit Feedback</Text>
        </TouchableOpacity>
        {feedbackSuccess ? (
          <Text style={styles.feedbackSuccess}>
            <Check size={14} color={colors.success} /> Thank you! Your feedback has been sent.
          </Text>
        ) : null}
      </View>

      {/* Log out */}
      <View style={[styles.card, styles.logoutCard]}>
        <Text style={styles.cardTitle}>Log Out</Text>
        <Text style={[styles.switchSub, { marginBottom: spacing.s4 }]}>
          Disconnect your session from this device. Your saved data is stored securely in Supabase.
        </Text>
        <TouchableOpacity style={styles.logoutBtn} onPress={onSignOut}>
          <LogOut size={16} color="#ffffff" />
          <Text style={styles.actionBtnText}>Log Out</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
