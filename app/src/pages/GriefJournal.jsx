import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { BookOpen, Calendar, Trash2, Heart, Award } from 'lucide-react-native';
import { useTheme } from '../theme/theme';

const MOODS = [
  { val: 0, face: "😢", label: "Very Sad" },
  { val: 1, face: "🙁", label: "Sad" },
  { val: 2, face: "😐", label: "Neutral" },
  { val: 3, face: "🙂", label: "Good" },
  { val: 4, face: "😄", label: "Very Good" }
];

const PROMPTS = [
  "What’s something they taught you?",
  "Describe a memory where you laughed together.",
  "What did they always want for our family?",
  "What do you miss most about them today?",
  "What was their favorite song or movie, and why did they love it?",
  "Write down a piece of advice they gave that still helps you."
];

export default function GriefJournal({ token, user, profile }) {
  const { colors, typography, spacing } = useTheme();
  const [entries, setEntries] = useState([]);
  const [entryText, setEntryText] = useState('');
  const [mood, setMood] = useState(2);
  const [isLoading, setIsLoading] = useState(false);

  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const todayPrompt = PROMPTS[dayOfYear % PROMPTS.length];

  useEffect(() => {
    fetchJournalEntries();

    if (!user) return;

    const channel = supabase
      .channel('journal-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'journal_entries', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setEntries(prev => {
              if (prev.some(e => e.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            setEntries(prev => prev.filter(e => e.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setEntries(prev => prev.map(e => e.id === payload.new.id ? payload.new : e));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchJournalEntries = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) throw error;
      if (data) setEntries(data);
    } catch (err) {
      console.error("Error fetching journal entries:", err);
    }
  };

  const handleSaveEntry = async () => {
    const trimmed = entryText.trim();
    if (!trimmed) return;

    setIsLoading(true);

    const now = new Date();
    const entryData = {
      user_id: user.id,
      date: now.toISOString().split('T')[0],
      mood,
      preview: todayPrompt,
      text: trimmed,
      timestamp: Date.now()
    };

    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .insert([entryData])
        .select()
        .single();

      if (error) throw error;

      setEntries([data, ...entries]);
      setEntryText('');
      setMood(2);
    } catch (err) {
      console.error("Error saving journal entry:", err);
      alert(err.message || "Failed to save journal entry.");
    } finally {
      setIsLoading(false);
    }
  };

  const deleteEntryAction = async (id) => {
    try {
      const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setEntries(entries.filter(e => e.id !== id));
    } catch (err) {
      console.error("Delete journal error:", err);
    }
  };

  const handleDeleteEntry = (id) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to delete this entry?")) {
        deleteEntryAction(id);
      }
    } else {
      Alert.alert(
        "Delete Entry",
        "Are you sure you want to delete this entry?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Delete", style: "destructive", onPress: () => deleteEntryAction(id) }
        ]
      );
    }
  };

  const getWeeklyCalendar = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(today.getDate() - i);
      const dateStr = day.toISOString().split('T')[0];
      const entry = entries.find(e => e.date === dateStr);
      days.push({
        weekday: day.toLocaleDateString(undefined, { weekday: 'narrow' }),
        date: dateStr,
        mood: entry ? entry.mood : null
      });
    }
    return days;
  };

  const getMoodColor = (m) => {
    if (m === null) return colors.paper3;
    switch (m) {
      case 0: return '#6C63FF'; 
      case 1: return '#4D96FF'; 
      case 2: return colors.inkMuted;  
      case 3: return '#FFD93D';  
      case 4: return colors.success; 
      default: return colors.paper3;
    }
  };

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
    sectionTitle: {
      fontSize: typography.sm,
      fontWeight: '700',
      color: colors.ink,
      marginBottom: spacing.s3,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s2,
    },
    calendarStrip: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      backgroundColor: colors.paper2,
      padding: spacing.s4,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: spacing.s6,
    },
    calendarDay: {
      alignItems: 'center',
      gap: spacing.s2,
    },
    calendarWeekday: {
      fontSize: typography.xs,
      color: colors.inkMuted,
    },
    calendarDot: {
      width: 12,
      height: 12,
      borderRadius: 6,
    },
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s5,
      marginBottom: spacing.s6,
    },
    promptHeader: {
      fontSize: typography.xs,
      color: colors.inkMuted,
      marginBottom: spacing.s1,
    },
    promptText: {
      fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
      fontSize: typography.lg,
      fontStyle: 'italic',
      color: colors.accent,
      marginBottom: spacing.s4,
    },
    formLabel: {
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
      minHeight: 120,
      textAlignVertical: 'top',
      marginBottom: spacing.s4,
    },
    moodSelector: {
      flexDirection: 'row',
      gap: spacing.s2,
      marginBottom: spacing.s5,
    },
    moodBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: spacing.s2,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.paper,
    },
    moodBtnActive: {
      backgroundColor: colors.accentTint,
      borderColor: colors.accent,
    },
    moodText: {
      fontSize: typography.xl,
    },
    saveButton: {
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    },
    insightCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderLeftWidth: 4,
      borderLeftColor: colors.success,
      borderRadius: 12,
      padding: spacing.s4,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s4,
      marginBottom: spacing.s6,
    },
    insightInfo: {
      flex: 1,
    },
    insightTitle: {
      fontSize: typography.sm,
      fontWeight: 'bold',
      color: colors.ink,
    },
    insightDesc: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: 4,
      lineHeight: 16,
    },
    pastEntriesTitle: {
      fontSize: typography.lg,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s4,
    },
    entryCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s4,
      marginBottom: spacing.s3,
      gap: spacing.s2,
    },
    entryHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    entryDate: {
      fontSize: typography.xs,
      fontWeight: '600',
      color: colors.inkMuted,
    },
    entryActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
    },
    entryPrompt: {
      color: colors.accent,
      fontSize: typography.xs,
      fontStyle: 'italic',
    },
    entryText: {
      fontSize: typography.sm,
      color: colors.ink,
      lineHeight: 20,
    }
  });

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Grief Journal</Text>
        <Text style={styles.subtitle}>Write reflections and capture your emotional waves</Text>
      </View>

      {/* Week Calendar */}
      <View>
        <Text style={styles.sectionTitle}>
          <Calendar size={16} color={colors.ink} /> This Week
        </Text>
        <View style={styles.calendarStrip}>
          {getWeeklyCalendar().map((day, idx) => (
            <View key={idx} style={styles.calendarDay}>
              <Text style={styles.calendarWeekday}>{day.weekday}</Text>
              <View style={[styles.calendarDot, { backgroundColor: getMoodColor(day.mood) }]} />
            </View>
          ))}
        </View>
      </View>

      {/* Editor Card */}
      <View style={styles.card}>
        <Text style={styles.promptHeader}>Today's Prompt</Text>
        <Text style={styles.promptText}>"{todayPrompt}"</Text>

        <Text style={styles.formLabel}>Your Entry</Text>
        <TextInput 
          style={styles.input}
          placeholder="Write down your thoughts and recollections..."
          placeholderTextColor={colors.inkMuted}
          value={entryText}
          onChangeText={setEntryText}
          multiline
          numberOfLines={5}
          editable={!isLoading}
        />

        <Text style={styles.formLabel}>How is your mood today?</Text>
        <View style={styles.moodSelector}>
          {MOODS.map(m => {
            const active = mood === m.val;
            return (
              <TouchableOpacity 
                key={m.val}
                style={[styles.moodBtn, active && styles.moodBtnActive]}
                onPress={() => setMood(m.val)}
                disabled={isLoading}
              >
                <Text style={styles.moodText}>{m.face}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity 
          style={[styles.saveButton, { opacity: (!entryText.trim() || isLoading) ? 0.6 : 1 }]} 
          onPress={handleSaveEntry}
          disabled={!entryText.trim() || isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.saveButtonText}>Save Entry</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Insight */}
      {entries.length > 0 ? (
        <View style={styles.insightCard}>
          <Award size={32} color={colors.success} />
          <View style={styles.insightInfo}>
            <Text style={styles.insightTitle}>Weekly Reflection Insight</Text>
            <Text style={styles.insightDesc}>
              You have recorded {entries.length} reflections. Consistently capturing memories helps organize feelings and preserve relationships. Great job honoring {profile?.full_name || 'your loved one'}.
            </Text>
          </View>
        </View>
      ) : null}

      {/* Past reflections */}
      {entries.length > 0 ? (
        <View>
          <Text style={styles.pastEntriesTitle}>Past Reflections</Text>
          <View>
            {entries.map(e => (
              <View key={e.id} style={styles.entryCard}>
                <View style={styles.entryHeader}>
                  <Text style={styles.entryDate}>
                    {new Date(e.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                  </Text>
                  <View style={styles.entryActions}>
                    <Text style={{ fontSize: typography.lg }}>
                      {MOODS[e.mood]?.face}
                    </Text>
                    <TouchableOpacity onPress={() => handleDeleteEntry(e.id)}>
                      <Trash2 size={14} color={colors.inkMuted} />
                    </TouchableOpacity>
                  </View>
                </View>
                <Text style={styles.entryPrompt}>Prompt: "{e.preview}"</Text>
                <Text style={styles.entryText}>{e.text}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null}

    </ScrollView>
  );
}
