import React from 'react';
import { View, ScrollView, KeyboardAvoidingView, Platform, StyleSheet } from 'react-native';
import { useTheme } from '../theme/theme';

export default function ScreenWrapper({ 
  children, 
  scrollable = false, 
  style = {}, 
  contentContainerStyle = {},
  backgroundColor 
}) {
  const { colors, spacing } = useTheme();

  const MainView = scrollable ? ScrollView : View;
  
  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: backgroundColor || colors.paper }, style]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
    >
      <MainView
        style={styles.mainView}
        contentContainerStyle={[
          scrollable && styles.scrollContent,
          { padding: spacing.s4 },
          contentContainerStyle
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </MainView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mainView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  }
});
