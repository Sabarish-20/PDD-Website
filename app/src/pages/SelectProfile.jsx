import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, FlatList, SafeAreaView } from 'react-native';
import { useTheme } from '../theme/theme';
import { Heart, User, Plus } from 'lucide-react-native';

export default function SelectProfile({ profiles, onSelectProfile, onAddNewProfile }) {
  const { colors, typography, spacing } = useTheme();

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.paper2, borderColor: colors.border }]}
      onPress={() => onSelectProfile(item)}
    >
      <View style={[styles.avatar, { borderColor: colors.accent, backgroundColor: colors.paper3 }]}>
        {item.profile_photo_url ? (
          <Image source={{ uri: item.profile_photo_url }} style={styles.avatarImage} />
        ) : (
          <User size={32} color={colors.accent} />
        )}
      </View>
      <Text style={[styles.name, { color: colors.ink }]}>{item.full_name}</Text>
      <Text style={[styles.relationship, { color: colors.inkMuted }]}>{item.relationship || 'Loved One'}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.paper }]}>
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: colors.accentTint }]}>
          <Heart size={32} color={colors.accent} fill={colors.accent} />
        </View>
        <Text style={[styles.title, { color: colors.ink }]}>Select a Profile</Text>
        <Text style={[styles.subtitle, { color: colors.inkMuted }]}>
          Choose who you would like to connect with today.
        </Text>
      </View>

      <FlatList
        data={profiles}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContainer}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListFooterComponent={() => (
          <TouchableOpacity
            style={[styles.addCard, { borderColor: colors.border }]}
            onPress={onAddNewProfile}
          >
            <View style={[styles.addIconContainer, { backgroundColor: colors.paper }]}>
              <Plus size={32} color={colors.inkMuted} />
            </View>
            <Text style={[styles.addText, { color: colors.inkMuted }]}>Add New Profile</Text>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    padding: 24,
    marginTop: 24,
  },
  iconContainer: {
    padding: 16,
    borderRadius: 50,
    marginBottom: 16,
  },
  title: {
    fontFamily: 'Georgia',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  row: {
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  card: {
    flex: 1,
    marginHorizontal: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  name: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  relationship: {
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  addCard: {
    flex: 1,
    marginHorizontal: 8,
    marginTop: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 140,
  },
  addIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  addText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
