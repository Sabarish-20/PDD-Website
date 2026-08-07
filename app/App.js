import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, Image, StatusBar, Dimensions, Platform, Keyboard } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { supabase } from './src/utils/supabaseClient';
import Auth from './src/pages/Auth';
import CreateProfile from './src/pages/CreateProfile';
import Dashboard from './src/pages/Dashboard';
import MemoryVault from './src/pages/MemoryVault';
import GriefJournal from './src/pages/GriefJournal';
import PersonalityChat from './src/pages/PersonalityChat';
import VoiceCall from './src/pages/VoiceCall';
import FamilyTree from './src/pages/FamilyTree';
import Settings from './src/pages/Settings';
import SelectProfile from './src/pages/SelectProfile';
import { Heart, MessageSquare, PhoneCall, BookOpen, Library, Users, Settings as SettingsIcon } from 'lucide-react-native';
import { useTheme } from './src/theme/theme';

export default function Root() {
  return (
    <SafeAreaProvider>
      <App />
    </SafeAreaProvider>
  );
}

function App() {
  const { colors, typography, spacing } = useTheme();
  
  const [phase, setPhase] = useState('splash'); // 'splash' | 'onboarding' | 'auth' | 'selectProfile' | 'createMemoryProfile' | 'home'
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'chat' | 'voice' | 'journal' | 'vault' | 'family' | 'settings'
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [profiles, setProfiles] = useState([]);
  const [profile, setProfile] = useState(null);
  const [memories, setMemories] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [screenWidth, setScreenWidth] = useState(Dimensions.get('window').width);

  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    const subscription = Dimensions.addEventListener('change', ({ window }) => {
      setScreenWidth(window.width);
    });

    const keyboardDidShowListener = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const keyboardDidHideListener = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));

    return () => {
      subscription.remove();
      keyboardDidShowListener.remove();
      keyboardDidHideListener.remove();
    };
  }, []);

  // Auth session changes listener
  useEffect(() => {
    let splashTimer;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        setToken(session.access_token);
        fetchProfile(session.access_token, session.user.id);
      } else {
        setUser(null);
        setToken(null);
        setProfile(null);
        setPhase(prev => {
          if (prev === 'splash') {
            splashTimer = setTimeout(() => {
              setPhase('auth');
            }, 1500);
            return 'splash';
          }
          return (prev === 'onboarding') ? prev : 'auth';
        });
      }
    });

    return () => {
      subscription.unsubscribe();
      if (splashTimer) clearTimeout(splashTimer);
    };
  }, []);

  const fetchProfile = async (accessToken, userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId);

      if (error) throw error;

      if (data && data.length > 0) {
        setProfiles(data);
        setPhase('selectProfile');
      } else {
        setProfiles([]);
        setPhase('createMemoryProfile');
      }
    } catch (err) {
      console.error("Error fetching profiles:", err);
      setPhase('createMemoryProfile');
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setPhase('auth');
    setActiveTab('home');
  };

  const handleOnboardingComplete = () => {
    setPhase('auth');
  };

  const isWebOrTablet = screenWidth > 768;

  // Render Page Content based on activeTab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard profile={profile} memories={memories} setMemories={setMemories} setActiveTab={setActiveTab} />;
      case 'chat':
        return <PersonalityChat profile={profile} memories={memories} setActiveTab={setActiveTab} />;
      case 'voice':
        return <VoiceCall profile={profile} memories={memories} setActiveTab={setActiveTab} />;
      case 'journal':
        return <GriefJournal token={token} user={user} profile={profile} />;
      case 'vault':
        return <MemoryVault token={token} user={user} profile={profile} memories={memories} setMemories={setMemories} />;
      case 'family':
        return <FamilyTree token={token} user={user} collaborators={collaborators} setCollaborators={setCollaborators} />;
      case 'settings':
        return <Settings profile={profile} onSignOut={handleSignOut} onSwitchProfile={() => setPhase('selectProfile')} onProfileUpdated={setProfile} />;
      default:
        return <Dashboard profile={profile} memories={memories} setMemories={setMemories} setActiveTab={setActiveTab} />;
    }
  };

  if (phase === 'splash') {
    return (
      <View style={[styles.splashContainer, { backgroundColor: colors.paper }]}>
        <View style={styles.splashContent}>
          <View style={[styles.logoIconLarge, { backgroundColor: colors.accentTint }]}>
            <Heart size={48} color={colors.accent} fill={colors.accent} />
          </View>
          <Text style={[styles.splashTitle, { color: colors.ink }]}>GriefBridge</Text>
          <Text style={[styles.splashSubtitle, { color: colors.inkMuted }]}>Your private memory space</Text>
        </View>
      </View>
    );
  }

  if (phase === 'onboarding') {
    return (
      <View style={[styles.onboardingContainer, { backgroundColor: colors.paper }]}>
        <View style={[styles.onboardingCard, { backgroundColor: colors.paper2, borderColor: colors.border }]}>
          <View style={{ marginBottom: spacing.s4 }}>
            <Heart size={40} color={colors.accent} fill={colors.accent} />
          </View>
          <Text style={[styles.onboardingTitle, { color: colors.ink }]}>welcome to griefbridge</Text>
          <Text style={[styles.onboardingDesc, { color: colors.inkMuted }]}>
            A space built to honor, preserve, and connect with the memories of those we have lost. Create a digital memory space, build memory vaults, write daily reflections, and interact with a comforting representation of their personality.
          </Text>
          <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.accent }]} onPress={handleOnboardingComplete}>
            <Text style={styles.primaryBtnText}>Get Started</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (phase === 'auth') {
    return <Auth onAuthSuccess={(usr, tkn) => {
      setUser(usr);
      setToken(tkn);
      fetchProfile(tkn, usr.id);
    }} />;
  }

  if (phase === 'selectProfile') {
    return (
      <SelectProfile 
        profiles={profiles} 
        onSelectProfile={(prof) => {
          setProfile(prof);
          setPhase('home');
        }}
        onAddNewProfile={() => setPhase('createMemoryProfile')}
      />
    );
  }

  if (phase === 'createMemoryProfile') {
    return <CreateProfile 
      token={token} 
      user={user} 
      canCancel={profiles.length > 0}
      onCancel={() => setPhase('selectProfile')}
      onProfileCreated={(prof) => {
        setProfiles(prev => [...prev, prof]);
        setProfile(prof);
        setPhase('home');
      }} 
    />;
  }

  return (
    <View style={[styles.mainSafeArea, { backgroundColor: colors.paper, paddingTop: insets.top, paddingBottom: isWebOrTablet ? insets.bottom : 0 }]}>
      <StatusBar barStyle={Platform.OS === 'ios' ? 'dark-content' : 'default'} />
      
      {/* Top Header / Navigation Bar (Shown on Web/Tablet always, or as logo header on Mobile) */}
      <View style={[styles.header, { backgroundColor: colors.paper2, borderBottomColor: colors.border }]}>
        <TouchableOpacity style={styles.headerLogoRow} onPress={() => setActiveTab('home')}>
          <Heart size={22} color={colors.accent} fill={colors.accent} />
          <Text style={[styles.headerTitle, { color: colors.ink }]}>GriefBridge</Text>
        </TouchableOpacity>

        {/* Desktop Web / Tablet Horizontal Navbar */}
        {isWebOrTablet ? (
          <View style={styles.webNavbar}>
            <TouchableOpacity style={[styles.navItem, activeTab === 'home' && styles.navItemActive]} onPress={() => setActiveTab('home')}>
              <Heart size={14} color={activeTab === 'home' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'home' && { color: colors.accent }]}>Home</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'chat' && styles.navItemActive]} onPress={() => setActiveTab('chat')}>
              <MessageSquare size={14} color={activeTab === 'chat' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'chat' && { color: colors.accent }]}>Chat</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'voice' && styles.navItemActive]} onPress={() => setActiveTab('voice')}>
              <PhoneCall size={14} color={activeTab === 'voice' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'voice' && { color: colors.accent }]}>Call</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'journal' && styles.navItemActive]} onPress={() => setActiveTab('journal')}>
              <BookOpen size={14} color={activeTab === 'journal' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'journal' && { color: colors.accent }]}>Journal</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'vault' && styles.navItemActive]} onPress={() => setActiveTab('vault')}>
              <Library size={14} color={activeTab === 'vault' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'vault' && { color: colors.accent }]}>Vault</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'family' && styles.navItemActive]} onPress={() => setActiveTab('family')}>
              <Users size={14} color={activeTab === 'family' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'family' && { color: colors.accent }]}>Family</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.navItem, activeTab === 'settings' && styles.navItemActive]} onPress={() => setActiveTab('settings')}>
              <SettingsIcon size={14} color={activeTab === 'settings' ? colors.accent : colors.inkMuted} />
              <Text style={[styles.navText, activeTab === 'settings' && { color: colors.accent }]}>Settings</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Profile indicator */}
        {user ? (
          <TouchableOpacity style={[styles.profileIndicator, { borderColor: colors.border, backgroundColor: colors.paper3 }]} onPress={() => setActiveTab('settings')}>
            <View style={[styles.avatarSmall, { borderColor: colors.accent }]}>
              <Text style={[styles.avatarSmallText, { color: colors.accent, textTransform: 'uppercase' }]}>
                {user.email?.charAt(0)}
              </Text>
            </View>
            {isWebOrTablet ? (
              <Text style={[styles.profileName, { color: colors.ink }]}>{user.email?.split('@')[0]}</Text>
            ) : null}
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Main Content Area */}
      <View style={styles.mainContent}>
        {renderTabContent()}
      </View>

      {/* Mobile Bottom Navigation Bar (Hidden on Web/Tablet) */}
      {(!isWebOrTablet && !keyboardVisible) ? (
        <View style={[styles.bottomNav, { backgroundColor: colors.paper2, borderTopColor: colors.border, paddingBottom: insets.bottom || 12, height: 60 + (insets.bottom || 12) }]}>
          <TouchableOpacity style={styles.bottomNavButton} onPress={() => setActiveTab('home')}>
            <Heart size={20} color={activeTab === 'home' ? colors.accent : colors.inkMuted} fill={activeTab === 'home' ? colors.accent : 'none'} />
            <Text style={[styles.bottomNavText, activeTab === 'home' && { color: colors.accent }]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavButton} onPress={() => setActiveTab('chat')}>
            <MessageSquare size={20} color={activeTab === 'chat' ? colors.accent : colors.inkMuted} fill={activeTab === 'chat' ? colors.accent : 'none'} />
            <Text style={[styles.bottomNavText, activeTab === 'chat' && { color: colors.accent }]}>Chat</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavButton} onPress={() => setActiveTab('voice')}>
            <PhoneCall size={20} color={activeTab === 'voice' ? colors.accent : colors.inkMuted} fill={activeTab === 'voice' ? colors.accent : 'none'} />
            <Text style={[styles.bottomNavText, activeTab === 'voice' && { color: colors.accent }]}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavButton} onPress={() => setActiveTab('journal')}>
            <BookOpen size={20} color={activeTab === 'journal' ? colors.accent : colors.inkMuted} fill={activeTab === 'journal' ? colors.accent : 'none'} />
            <Text style={[styles.bottomNavText, activeTab === 'journal' && { color: colors.accent }]}>Journal</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.bottomNavButton} onPress={() => setActiveTab('vault')}>
            <Library size={20} color={activeTab === 'vault' ? colors.accent : colors.inkMuted} fill={activeTab === 'vault' ? colors.accent : 'none'} />
            <Text style={[styles.bottomNavText, activeTab === 'vault' && { color: colors.accent }]}>Vault</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  splashContent: {
    alignItems: 'center',
  },
  logoIconLarge: {
    padding: 16,
    borderRadius: 50,
    marginBottom: 16,
  },
  splashTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    fontSize: 32,
    letterSpacing: -0.5,
  },
  splashSubtitle: {
    fontSize: 14,
    marginTop: 8,
  },
  onboardingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  onboardingCard: {
    maxWidth: 500,
    width: '100%',
    textAlign: 'center',
    borderWidth: 1,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  onboardingTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  onboardingDesc: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  primaryBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  mainSafeArea: {
    flex: 1,
  },
  mainContent: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    height: 60,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
  },
  headerLogoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: -0.2,
  },
  webNavbar: {
    flexDirection: 'row',
    gap: 16,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  navItemActive: {
    backgroundColor: 'rgba(0,0,0,0.05)',
  },
  navText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7E7B78',
  },
  profileIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  avatarSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarSmallImage: {
    width: '100%',
    height: '100%',
  },
  avatarSmallText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  profileName: {
    fontSize: 12,
    fontWeight: '600',
  },
  bottomNav: {
    flexDirection: 'row',
    height: 60,
    borderTopWidth: 1,
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 8,
  },
  bottomNavButton: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  bottomNavText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#9BA1A6',
    marginTop: 2,
  }
});
