import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ScrollView, Share, Linking, ActivityIndicator, Alert, Platform } from 'react-native';
import { supabase } from '../utils/supabaseClient';
import { Users, Share2, MessageCircle, Trash2, Heart } from 'lucide-react-native';
import { useTheme } from '../theme/theme';
import ScreenWrapper from '../components/ScreenWrapper';

export default function FamilyTree({ token, user, collaborators, setCollaborators }) {
  const { colors, typography, spacing } = useTheme();
  const [newName, setNewName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [inviteUrl] = useState('https://griefbridge.app/invite');

  useEffect(() => {
    fetchCollaborators();

    if (!user) return;

    const channel = supabase
      .channel('collaborators-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'collaborators', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setCollaborators(prev => {
              if (prev.some(c => c.id === payload.new.id)) return prev;
              return [...prev, payload.new];
            });
          } else if (payload.eventType === 'DELETE') {
            setCollaborators(prev => prev.filter(c => c.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setCollaborators(prev => prev.map(c => c.id === payload.new.id ? payload.new : c));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchCollaborators = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('collaborators')
        .select('*')
        .eq('user_id', user.id)
        .order('memories_added', { ascending: false });

      if (error) throw error;
      if (data) setCollaborators(data);
    } catch (err) {
      console.error("Error fetching collaborators:", err);
    }
  };

  const handleAddCollaborator = async () => {
    const name = newName.trim();
    if (!name) return;

    setIsLoading(true);

    const collabData = {
      user_id: user.id,
      name,
      memories_added: 0
    };

    try {
      const { data, error } = await supabase
        .from('collaborators')
        .insert([collabData])
        .select()
        .single();

      if (error) throw error;
      setCollaborators([...collaborators, data]);
      setNewName('');
    } catch (err) {
      console.error("Add collaborator error:", err);
      alert(err.message || "Failed to add collaborator.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleIncrement = async (c) => {
    try {
      const { data, error } = await supabase
        .from('collaborators')
        .update({ memories_added: c.memories_added + 1 })
        .eq('id', c.id)
        .select()
        .single();

      if (error) throw error;
      setCollaborators(collaborators.map(item => item.id === c.id ? data : item));
    } catch (err) {
      console.error("Increment collaborator memories error:", err);
    }
  };

  const deleteCollabAction = async (id) => {
    try {
      const { error } = await supabase
        .from('collaborators')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setCollaborators(collaborators.filter(item => item.id !== id));
    } catch (err) {
      console.error("Delete collaborator error:", err);
    }
  };

  const handleDelete = (id) => {
    if (Platform.OS === 'web') {
      if (window.confirm("Are you sure you want to remove this family member?")) {
        deleteCollabAction(id);
      }
    } else {
      Alert.alert(
        "Remove Member",
        "Are you sure you want to remove this family member?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Remove", style: "destructive", onPress: () => deleteCollabAction(id) }
        ]
      );
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Join my GriefBridge family vault to share memories: ${inviteUrl}`,
      });
    } catch (error) {
      console.error("Share error:", error);
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Join my GriefBridge family vault to share memories: ${inviteUrl}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    Linking.openURL(url).catch(() => {
      alert("WhatsApp is not installed on this device.");
    });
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
    card: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s5,
      marginBottom: spacing.s6,
    },
    cardTitle: {
      fontSize: typography.base,
      fontWeight: 'bold',
      color: colors.ink,
      marginBottom: spacing.s2,
    },
    cardDesc: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      lineHeight: 18,
      marginBottom: spacing.s4,
    },
    row: {
      flexDirection: 'row',
      gap: spacing.s3,
    },
    shareButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.s2,
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      borderRadius: 12,
    },
    shareButtonText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.xs,
    },
    whatsappButton: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.s2,
      backgroundColor: '#25D366',
      paddingVertical: spacing.s3,
      borderRadius: 12,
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
    collabCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: spacing.s4,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: spacing.s2,
    },
    collabName: {
      fontSize: typography.sm,
      fontWeight: 'bold',
      color: colors.ink,
    },
    collabMeta: {
      color: colors.inkMuted,
      fontSize: typography.xs,
      marginTop: 2,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.s3,
    },
    recordButton: {
      backgroundColor: colors.paper3,
      borderColor: colors.border,
      borderWidth: 1,
      paddingVertical: 6,
      paddingHorizontal: 12,
      borderRadius: 8,
    },
    recordButtonText: {
      color: colors.ink,
      fontSize: typography.xs,
      fontWeight: '600',
    },
    emptyCard: {
      backgroundColor: colors.paper2,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 40,
      alignItems: 'center',
    },
    emptyText: {
      color: colors.inkMuted,
      fontSize: typography.xs,
    },
    input: {
      flex: 1,
      backgroundColor: colors.paper,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: Platform.OS === 'ios' ? spacing.s3 : spacing.s2,
      paddingHorizontal: spacing.s4,
      fontSize: typography.base,
      color: colors.ink,
    },
    addBtn: {
      backgroundColor: colors.accent,
      paddingVertical: spacing.s3,
      paddingHorizontal: spacing.s5,
      borderRadius: 12,
      justifyContent: 'center',
    },
    addBtnText: {
      color: '#ffffff',
      fontWeight: 'bold',
      fontSize: typography.sm,
    }
  });

  return (
    <ScreenWrapper scrollable={true} style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={styles.title}>Family Vault Collaborators</Text>
        <Text style={styles.subtitle}>Invite loved ones to contribute stories and photos to the vault</Text>
      </View>

      {/* Invite section */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Invite Collaborators</Text>
        <Text style={styles.cardDesc}>
          Sharing memories is a collective journey. Invite siblings, cousins, or friends to contribute to this memorial space.
        </Text>
        
        <View style={styles.row}>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Share2 size={16} color="#ffffff" />
            <Text style={styles.shareButtonText}>Share Invite Link</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.whatsappButton} onPress={handleWhatsAppShare}>
            <MessageCircle size={16} color="#ffffff" />
            <Text style={styles.shareButtonText}>WhatsApp Invite</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Collaborators List */}
      <View style={{ marginBottom: spacing.s6 }}>
        <Text style={styles.sectionTitle}>
          <Users size={20} color={colors.ink} /> Family & Friends
        </Text>
        
        <View>
          {collaborators.length > 0 ? (
            collaborators.map(c => (
              <View key={c.id} style={styles.collabCard}>
                <View>
                  <Text style={styles.collabName}>{c.name}</Text>
                  <Text style={styles.collabMeta}>{c.memories_added} memories added</Text>
                </View>
                
                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.recordButton} onPress={() => handleIncrement(c)}>
                    <Text style={styles.recordButtonText}>+ Add Record</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity onPress={() => handleDelete(c.id)}>
                    <Trash2 size={16} color={colors.inkMuted} />
                  </TouchableOpacity>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No collaborators added yet.</Text>
            </View>
          )}
        </View>
      </View>

      {/* Add manually form */}
      <View style={[styles.card, { gap: spacing.s3 }]}>
        <Text style={[styles.cardTitle, { fontSize: typography.sm }]}>Add Collaborator Manually</Text>
        <View style={styles.row}>
          <TextInput 
            style={styles.input}
            placeholder="Enter name (e.g. Aunt Mary)"
            placeholderTextColor={colors.inkMuted}
            value={newName}
            onChangeText={setNewName}
            editable={!isLoading}
          />
          <TouchableOpacity 
            style={[styles.addBtn, { opacity: (!newName.trim() || isLoading) ? 0.6 : 1 }]} 
            onPress={handleAddCollaborator}
            disabled={isLoading || !newName.trim()}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.addBtnText}>Add Member</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScreenWrapper>
  );
}
