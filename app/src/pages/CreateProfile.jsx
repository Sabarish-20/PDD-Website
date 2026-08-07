import React, { useState } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Image, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Heart, Upload, Plus, X, Check, Volume2 } from 'lucide-react-native';
import { cloneVoice } from '../utils/voiceClient';
import { useTheme } from '../theme/theme';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';

const RELATIONSHIPS = ["Parent", "Spouse", "Child", "Friend", "Other"];
const TRAITS = ["Funny", "Serious", "Warm", "Wise", "Energetic", "Calm"];
const LOVE_LANGUAGES = ["Words", "Hugs", "Acts", "Gifts"];
const GENDERS = ["Male", "Female", "Other"];

export default function CreateProfile({ token, user, canCancel, onCancel, onProfileCreated }) {
  const { colors, typography, spacing } = useTheme();
  
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('Parent');
  const [gender, setGender] = useState('Male');
  
  const [selectedTraits, setSelectedTraits] = useState([]);
  const [alwaysSaid, setAlwaysSaid] = useState('');
  const [loveLanguage, setLoveLanguage] = useState('Words');
  
  const [topicsInput, setTopicsInput] = useState('');
  const [topicsLoved, setTopicsLoved] = useState([]);
  
  const [profilePhotoUrl, setProfilePhotoUrl] = useState('');
  const [voiceFileName, setVoiceFileName] = useState('');
  const [voiceFileBase64, setVoiceFileBase64] = useState('');
  const [description, setDescription] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Handle Photo Picker
  const handlePhotoUpload = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        alert('Permission to access camera roll is required!');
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
        setProfilePhotoUrl(base64Data);
      }
    } catch (e) {
      console.warn("Photo upload error:", e);
    }
  };

  // Handle Voice Picker
  const handleVoiceUpload = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setVoiceFileName(asset.name);
        // On mobile, pass the local URI; on web, it can be the data URL / base64
        setVoiceFileBase64(asset.uri);
      }
    } catch (e) {
      console.warn("Voice upload error:", e);
    }
  };

  const handleToggleTrait = (trait) => {
    if (selectedTraits.includes(trait)) {
      setSelectedTraits(selectedTraits.filter(t => t !== trait));
    } else {
      setSelectedTraits([...selectedTraits, trait]);
    }
  };

  const handleAddTopic = () => {
    const trimmed = topicsInput.trim();
    if (trimmed && !topicsLoved.includes(trimmed)) {
      setTopicsLoved([...topicsLoved, trimmed]);
      setTopicsInput('');
    }
  };

  const handleRemoveTopic = (topic) => {
    setTopicsLoved(topicsLoved.filter(t => t !== topic));
  };

  const handleSaveProfile = async () => {
    if (!fullName.trim()) return;

    setIsLoading(true);
    setErrorMessage('');
    setLoadingText('Saving memory profile...');

    let voiceId = null;

    if (voiceFileBase64) {
      setLoadingText('Cloning voice on engine...');
      voiceId = await cloneVoice(fullName.trim(), voiceFileBase64, voiceFileName);
    }

    setLoadingText('Saving to Supabase...');

    const profileData = {
      user_id: user.id,
      full_name: fullName.trim(),
      relationship,
      gender,
      profile_photo_url: profilePhotoUrl, 
      personality_traits: selectedTraits,
      always_said: alwaysSaid.trim(),
      love_language: loveLanguage,
      topics_loved: topicsLoved,
      voice_id: voiceId,
      description: description.trim(),
    };

    try {
      const { data, error } = await supabase
        .from('profiles')
        .insert([profileData])
        .select()
        .single();

      if (error) throw error;
      onProfileCreated(data);
    } catch (error) {
      console.error("Save profile error:", error);
      setErrorMessage(error.message || "Could not save profile. Check database connections.");
      setIsLoading(false);
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.paper,
    },
    scrollContent: {
      padding: spacing.s5,
      alignItems: 'center',
      paddingBottom: spacing.s16,
    },
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s6,
      width: '100%',
      maxWidth: 600,
    },
    title: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.xxl,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s5,
      textAlign: 'center',
    },
    sectionTitle: {
      fontSize: typography.sm,
      fontWeight: '700',
      color: colors.accent,
      marginBottom: spacing.s3,
    },
    avatarUploadContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s4,
      borderBottomColor: colors.border,
      borderBottomWidth: 1,
      paddingBottom: spacing.s5,
      marginBottom: spacing.s5,
    },
    avatarPreview: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.paper3,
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
    avatarText: {
      color: colors.inkMuted,
      fontSize: typography.lg,
      fontWeight: 'bold',
    },
    uploadButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      paddingVertical: spacing.s2,
      paddingHorizontal: spacing.s4,
      borderRadius: 8,
    },
    uploadButtonText: {
      color: colors.ink,
      fontSize: typography.xs,
      fontWeight: '600',
    },
    uploadSubtext: {
      color: colors.inkMuted,
      fontSize: 10,
      marginTop: spacing.s1,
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
    rowSelector: {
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
    topicsContainer: {
      flexDirection: 'row',
      gap: spacing.s2,
      marginBottom: spacing.s3,
    },
    topicInput: {
      flex: 1,
    },
    topicAddButton: {
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: spacing.s4,
      borderRadius: 12,
    },
    tagsContainer: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.s2,
      marginTop: spacing.s2,
    },
    tag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s1,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      paddingVertical: 4,
      paddingHorizontal: 10,
    },
    tagText: {
      fontSize: typography.xs,
      color: colors.ink,
    },
    voiceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
    },
    successText: {
      color: colors.success,
      fontSize: typography.xs,
      fontWeight: '600',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    divider: {
      borderTopColor: colors.border,
      borderTopWidth: 1,
      paddingTop: spacing.s5,
      marginTop: spacing.s5,
    },
    errorBox: {
      padding: spacing.s3,
      borderRadius: 8,
      backgroundColor: colors.accentTint,
      color: colors.error,
      fontSize: typography.sm,
      textAlign: 'center',
      marginVertical: spacing.s2,
    },
    submitButton: {
      backgroundColor: colors.accent,
      padding: spacing.s3,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      width: '100%',
    },
    submitButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    }
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.card}>
        <Text style={styles.title}>Create Memory Profile</Text>

        {/* Photo Upload */}
        <View style={styles.avatarUploadContainer}>
          <View style={styles.avatarPreview}>
            {profilePhotoUrl ? (
              <Image source={{ uri: profilePhotoUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>GB</Text>
            )}
          </View>
          <View>
            <TouchableOpacity style={styles.uploadButton} onPress={handlePhotoUpload}>
              <Upload size={14} color={colors.ink} />
              <Text style={styles.uploadButtonText}>Upload Photo</Text>
            </TouchableOpacity>
            <Text style={styles.uploadSubtext}>For the person who passed away</Text>
          </View>
        </View>

        {/* Basics */}
        <View style={styles.formGroup}>
          <Text style={styles.sectionTitle}>Basics</Text>
          <View style={styles.formGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput 
              style={styles.input}
              placeholder="Enter their full name"
              placeholderTextColor={colors.inkMuted}
              value={fullName}
              onChangeText={setFullName}
              editable={!isLoading}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Biography / Description</Text>
            <TextInput 
              style={[styles.input, styles.textArea]}
              placeholder="Describe their life history, personality quirks, or memory details to guide AI conversation..."
              placeholderTextColor={colors.inkMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              editable={!isLoading}
            />
          </View>

          {/* Relationship */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Relationship</Text>
            <View style={styles.rowSelector}>
              {RELATIONSHIPS.map(rel => {
                const active = relationship === rel;
                return (
                  <TouchableOpacity 
                    key={rel} 
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setRelationship(rel)}
                    disabled={isLoading}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{rel}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Gender */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Gender</Text>
            <View style={styles.rowSelector}>
              {GENDERS.map(g => {
                const active = gender === g;
                return (
                  <TouchableOpacity 
                    key={g} 
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setGender(g)}
                    disabled={isLoading}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{g}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>

        {/* Personality Traits */}
        <View style={styles.divider}>
          <Text style={styles.sectionTitle}>Personality & Traits</Text>
          
          <View style={styles.formGroup}>
            <Text style={styles.label}>Select Personality Traits</Text>
            <View style={styles.rowSelector}>
              {TRAITS.map(t => {
                const active = selectedTraits.includes(t);
                return (
                  <TouchableOpacity 
                    key={t} 
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => handleToggleTrait(t)}
                    disabled={isLoading}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{t}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>What did they always say?</Text>
            <TextInput 
              style={[styles.input, { minHeight: 50 }]}
              placeholder="e.g. 'Everything happens for a reason' or 'Keep smiling'"
              placeholderTextColor={colors.inkMuted}
              value={alwaysSaid}
              onChangeText={setAlwaysSaid}
              multiline
              numberOfLines={2}
              editable={!isLoading}
            />
          </View>

          {/* Love Language */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>Love Language</Text>
            <View style={styles.rowSelector}>
              {LOVE_LANGUAGES.map(l => {
                const active = loveLanguage === l;
                return (
                  <TouchableOpacity 
                    key={l} 
                    style={[styles.selectorItem, active && styles.selectorItemActive]}
                    onPress={() => setLoveLanguage(l)}
                    disabled={isLoading}
                  >
                    <Text style={[styles.selectorText, active && styles.selectorTextActive]}>{l}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Topics Loved */}
          <View style={styles.formGroup}>
            <Text style={styles.label}>What topics did they love?</Text>
            <View style={styles.topicsContainer}>
              <TextInput 
                style={[styles.input, styles.topicInput]}
                placeholder="e.g. Cricket, Gardening, Jazz"
                placeholderTextColor={colors.inkMuted}
                value={topicsInput}
                onChangeText={setTopicsInput}
                onSubmitEditing={handleAddTopic}
                editable={!isLoading}
              />
              <TouchableOpacity style={styles.topicAddButton} onPress={handleAddTopic} disabled={isLoading}>
                <Plus size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {topicsLoved.length > 0 ? (
              <View style={styles.tagsContainer}>
                {topicsLoved.map(topic => (
                  <View key={topic} style={styles.tag}>
                    <Text style={styles.tagText}>{topic}</Text>
                    <TouchableOpacity onPress={() => handleRemoveTopic(topic)}>
                      <X size={12} color={colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </View>

        {/* Voice Cloning */}
        <View style={styles.divider}>
          <Text style={styles.sectionTitle}>Voice Cloning</Text>
          <Text style={[styles.uploadSubtext, { marginBottom: spacing.s3 }]}>
            Upload a short audio sample of their voice to clone it for simulated conversations.
          </Text>

          <View style={styles.voiceRow}>
            <TouchableOpacity style={styles.uploadButton} onPress={handleVoiceUpload} disabled={isLoading}>
              <Volume2 size={14} color={colors.ink} />
              <Text style={styles.uploadButtonText}>
                {voiceFileName ? "Change Audio File" : "Upload Audio (.mp3, .m4a)"}
              </Text>
            </TouchableOpacity>

            {voiceFileName ? (
              <Text style={styles.successText}>
                <Check size={14} color={colors.success} /> {voiceFileName.substring(0, 15)}...
              </Text>
            ) : null}
          </View>
        </View>

        {errorMessage ? (
          <Text style={styles.errorBox}>{errorMessage}</Text>
        ) : null}

        <View style={styles.divider}>
          <View style={{ flexDirection: 'row', gap: spacing.s3 }}>
            {canCancel && (
              <TouchableOpacity 
                style={[styles.submitButton, { flex: 1, backgroundColor: colors.paper3, borderWidth: 1, borderColor: colors.border }]}
                onPress={onCancel}
                disabled={isLoading}
              >
                <Text style={[styles.submitButtonText, { color: colors.ink }]}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={[styles.submitButton, { flex: canCancel ? 1 : undefined, width: canCancel ? undefined : '100%', opacity: (!fullName || isLoading) ? 0.6 : 1 }]}
              onPress={handleSaveProfile}
              disabled={!fullName || isLoading}
            >
              {isLoading ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <ActivityIndicator color="#ffffff" />
                  <Text style={styles.submitButtonText}>{loadingText}</Text>
                </View>
              ) : (
                <Text style={styles.submitButtonText}>Create Profile & Continue</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

      </View>
    </ScrollView>
  );
}
