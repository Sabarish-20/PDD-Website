import React, { useEffect, useState } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ScrollView, Image, ActivityIndicator, Dimensions, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Heart, MessageSquare, PhoneCall, BookOpen, Library, Star, Quote, Play, Film, Volume2 } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import ScreenWrapper from '../components/ScreenWrapper';

export default function Dashboard({ profile, memories, setMemories, setActiveTab }) {
  const { colors, typography, spacing } = useTheme();
  const [memoryOfTheDay, setMemoryOfTheDay] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenWidth(window.width);
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    fetchMemories();
  }, [profile]);

  const fetchMemories = async () => {
    if (!profile) return;
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('user_id', profile.user_id)
        .order('memory_date', { ascending: false });

      if (error) throw error;

      if (data) {
        setMemories(data);
        if (data.length > 0) {
          const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
          const index = dayOfYear % data.length;
          setMemoryOfTheDay(data[index]);
        }
      }
    } catch (err) {
      console.error("Error fetching dashboard memories:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Determine layout sizes based on screen width
  const isWebOrTablet = screenWidth > 600;
  const cardWidth = isWebOrTablet ? '48%' : '100%';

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
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: spacing.s4,
      marginBottom: spacing.s5,
    },
    welcomeTitle: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.xxl,
      fontWeight: 'bold',
      color: colors.ink,
      textTransform: 'lowercase',
    },
    dateText: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: spacing.s1,
    },
    featuredCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s5,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s4,
      marginBottom: spacing.s6,
    },
    avatar: {
      width: 64,
      height: 64,
      borderRadius: 32,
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
    featuredInfo: {
      flex: 1,
    },
    profileName: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.lg,
      fontWeight: 'bold',
      color: colors.ink,
    },
    profileMeta: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: 2,
    },
    alwaysSaidText: {
      fontStyle: 'italic',
      fontSize: typography.sm,
      color: colors.accent,
      marginTop: spacing.s2,
    },
    editButton: {
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      paddingVertical: spacing.s2,
      paddingHorizontal: spacing.s3,
      borderRadius: 8,
    },
    editButtonText: {
      color: colors.ink,
      fontSize: typography.xs,
      fontWeight: '600',
    },
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.s4,
      justifyContent: 'space-between',
      marginBottom: spacing.s6,
    },
    actionCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s5,
      width: cardWidth,
      minHeight: 140,
    },
    actionIconWrapper: {
      marginBottom: spacing.s3,
    },
    actionTitle: {
      fontSize: typography.base,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s1,
    },
    actionDesc: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      lineHeight: 16,
    },
    sectionTitle: {
      fontSize: typography.xl,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s4,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
    },
    dayMemoryCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s6,
      gap: spacing.s4,
    },
    dayMemoryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    dayMemoryType: {
      fontSize: typography.xs,
      color: colors.accent,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    dayMemoryDate: {
      fontSize: typography.xs,
      color: colors.inkMuted,
    },
    photoContainer: {
      width: '100%',
      height: 240,
      borderRadius: 12,
      borderColor: colors.border,
      borderWidth: 1,
      overflow: 'hidden',
    },
    photoImage: {
      width: '100%',
      height: '100%',
    },
    videoContainer: {
      position: 'relative',
      width: '100%',
      height: 180,
      borderRadius: 12,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    playBtn: {
      position: 'absolute',
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.accent,
      justifyContent: 'center',
      alignItems: 'center',
    },
    audioContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s4,
      padding: spacing.s4,
      borderRadius: 12,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
    },
    audioProgress: {
      flex: 1,
      height: 4,
      backgroundColor: colors.border,
      borderRadius: 2,
      position: 'relative',
    },
    audioProgressBar: {
      position: 'absolute',
      left: 0,
      top: 0,
      bottom: 0,
      width: '40%',
      backgroundColor: colors.accent,
      borderRadius: 2,
    },
    audioPlayBtn: {
      backgroundColor: colors.accent,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
    },
    audioPlayBtnText: {
      color: '#ffffff',
      fontSize: typography.xs,
      fontWeight: 'bold',
    },
    storyContainer: {
      padding: spacing.s5,
      borderRadius: 12,
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      borderLeftWidth: 4,
      borderLeftColor: colors.accent,
    },
    quoteIcon: {
      color: colors.accentTint,
      marginBottom: spacing.s2,
    },
    storyText: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontStyle: 'italic',
      fontSize: typography.base,
      lineHeight: 22,
      color: colors.ink,
    },
    dayMemoryTitle: {
      fontSize: typography.lg,
      fontWeight: 'bold',
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      color: colors.ink,
    },
    emptyCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    emptyText: {
      color: colors.inkMuted,
      fontSize: typography.base,
      marginBottom: spacing.s4,
      textAlign: 'center',
    },
    addMemoryBtn: {
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s6,
      borderRadius: 12,
    },
    addMemoryBtnText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    }
  });

  return (
    <ScreenWrapper scrollable={true} style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Welcome Header */}
      <View style={styles.headerRow}>
        <Text style={styles.welcomeTitle}>
          hello, {profile?.full_name ? `${profile.full_name}’s space` : 'friend'}
        </Text>
        <Text style={styles.dateText}>
          {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </Text>
      </View>

      {/* Profile Card */}
      {profile ? (
        <View style={styles.featuredCard}>
          <View style={styles.avatar}>
            {profile.profile_photo_url ? (
              <Image source={{ uri: profile.profile_photo_url }} style={styles.avatarImage} />
            ) : (
              <Heart size={28} color={colors.accent} fill={colors.accent} />
            )}
          </View>
          <View style={styles.featuredInfo}>
            <Text style={styles.profileName}>{profile.full_name}</Text>
            <Text style={styles.profileMeta}>
              Relationship: {profile.relationship} {profile.gender ? `• Gender: ${profile.gender}` : ''}
            </Text>
            {profile.always_said ? (
              <Text style={styles.alwaysSaidText}>
                "Always said: {profile.always_said}"
              </Text>
            ) : null}
          </View>
          <TouchableOpacity style={styles.editButton} onPress={() => setActiveTab('settings')}>
            <Text style={styles.editButtonText}>Edit</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Grid of Quick Actions */}
      <View style={styles.grid}>
        
        {/* Chat */}
        <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('chat')}>
          <View style={styles.actionIconWrapper}>
            <MessageSquare size={28} color="#9C4DCC" />
          </View>
          <Text style={styles.actionTitle}>Chat Companion</Text>
          <Text style={styles.actionDesc}>
            Chat with a simulated AI personality designed around their traits and favorite topics.
          </Text>
        </TouchableOpacity>

        {/* Voice Call */}
        <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('voice')}>
          <View style={styles.actionIconWrapper}>
            <PhoneCall size={28} color="#E85E9E" />
          </View>
          <Text style={styles.actionTitle}>Voice Call</Text>
          <Text style={styles.actionDesc}>
            Simulate a warm real-time audio phone conversation speaking back and forth.
          </Text>
        </TouchableOpacity>

        {/* Grief Journal */}
        <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('journal')}>
          <View style={styles.actionIconWrapper}>
            <BookOpen size={28} color="#DDA83A" />
          </View>
          <Text style={styles.actionTitle}>Grief Journal</Text>
          <Text style={styles.actionDesc}>
            Write daily reflections, complete emotional logs, and review summaries of your progress.
          </Text>
        </TouchableOpacity>

        {/* Memory Vault */}
        <TouchableOpacity style={styles.actionCard} onPress={() => setActiveTab('vault')}>
          <View style={styles.actionIconWrapper}>
            <Library size={28} color="#36A3A6" />
          </View>
          <Text style={styles.actionTitle}>Memory Vault</Text>
          <Text style={styles.actionDesc}>
            Save and catalog photos, videos, voice recordings, and stories tagging them with emotions.
          </Text>
        </TouchableOpacity>

      </View>

      {/* Memory of the Day */}
      <View style={{ marginTop: spacing.s2 }}>
        <Text style={styles.sectionTitle}>
          <Star size={20} color={colors.accent} fill={colors.accent} /> Memory of the Day
        </Text>

        {isLoading ? (
          <ActivityIndicator color={colors.accent} size="large" style={{ marginVertical: 40 }} />
        ) : memoryOfTheDay ? (
          <View style={styles.dayMemoryCard}>
            <View style={styles.dayMemoryHeader}>
              <Text style={styles.dayMemoryType}>{memoryOfTheDay.type}</Text>
              <Text style={styles.dayMemoryDate}>
                {formatDate(memoryOfTheDay.memory_date)} • Tagged {memoryOfTheDay.emotion}
              </Text>
            </View>

            {/* Media Rendering */}
            {memoryOfTheDay.type === 'Photo' && memoryOfTheDay.content ? (
              <View style={styles.photoContainer}>
                <Image source={{ uri: memoryOfTheDay.content }} resizeMode="cover" style={styles.photoImage} />
              </View>
            ) : null}

            {memoryOfTheDay.type === 'Video' ? (
              <View style={styles.videoContainer}>
                <Film size={40} color={colors.accent} />
                <View style={styles.playBtn}>
                  <Play size={20} color="#ffffff" style={{ marginLeft: 4 }} />
                </View>
              </View>
            ) : null}

            {memoryOfTheDay.type === 'Voice Note' ? (
              <View style={styles.audioContainer}>
                <Volume2 size={24} color={colors.accent} />
                <View style={styles.audioProgress}>
                  <View style={styles.audioProgressBar} />
                </View>
                <TouchableOpacity style={styles.audioPlayBtn} onPress={() => setActiveTab('vault')}>
                  <Text style={styles.audioPlayBtnText}>Listen</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {memoryOfTheDay.type === 'Written Story' ? (
              <View style={styles.storyContainer}>
                <Quote size={24} color={colors.accent} style={styles.quoteIcon} />
                <Text style={styles.storyText}>"{memoryOfTheDay.content}"</Text>
              </View>
            ) : null}

            <Text style={styles.dayMemoryTitle}>{memoryOfTheDay.title}</Text>
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Your memory vault is currently empty.</Text>
            <TouchableOpacity style={styles.addMemoryBtn} onPress={() => setActiveTab('vault')}>
              <Text style={styles.addMemoryBtnText}>Add Your First Memory</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </ScreenWrapper>
  );
}
