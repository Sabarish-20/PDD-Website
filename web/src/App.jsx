import React, { useState, useEffect } from 'react';
import { supabase } from './utils/supabaseClient';
import Auth from './pages/Auth';
import CreateProfile from './pages/CreateProfile';
import Dashboard from './pages/Dashboard';
import MemoryVault from './pages/MemoryVault';
import GriefJournal from './pages/GriefJournal';
import PersonalityChat from './pages/PersonalityChat';
import VoiceCall from './pages/VoiceCall';
import FamilyTree from './pages/FamilyTree';
import Settings from './pages/Settings';
import { Heart, MessageSquare, PhoneCall, BookOpen, Library, Users, Settings as SettingsIcon } from 'lucide-react';

export default function App() {
  const [phase, setPhase] = useState('splash'); // 'splash' | 'onboarding' | 'auth' | 'createMemoryProfile' | 'home'
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'chat' | 'voice' | 'journal' | 'vault' | 'family' | 'settings'
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [profile, setProfile] = useState(null);
  const [memories, setMemories] = useState([]);
  const [collaborators, setCollaborators] = useState([]);

  // Handle splash transition
  useEffect(() => {
    if (phase === 'splash') {
      const timer = setTimeout(() => {
        // Check if there is an active session
        supabase.auth.getSession()
          .then(({ data: { session } = {} }) => {
            if (session) {
              setUser(session.user);
              setToken(session.access_token);
              fetchProfile(session.access_token, session.user.id);
            } else {
              setPhase('onboarding');
            }
          })
          .catch((err) => {
            console.error("Session check error:", err);
            setPhase('onboarding');
          });
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [phase]);

  // Auth session changes listener
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setUser(session.user);
        setToken(session.access_token);
        fetchProfile(session.access_token, session.user.id);
      } else {
        setUser(null);
        setToken(null);
        setProfile(null);
        setPhase(prev => (prev === 'splash' || prev === 'onboarding') ? prev : 'auth');
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (accessToken, userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setProfile(data);
        setPhase('home');
      } else {
        setPhase('createMemoryProfile');
      }
    } catch (err) {
      console.error("Error fetching profile:", err);
      // Fallback phase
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

  // Render Page Content based on Phase
  if (phase === 'splash') {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'radial-gradient(circle, var(--color-paper-2) 0%, var(--color-paper) 100%)' }}>
        <div style={{ textAlign: 'center', animation: 'pulse 2s infinite' }}>
          <div style={{ display: 'inline-flex', padding: '16px', borderRadius: '50%', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-accent)', marginBottom: '16px' }}>
            <Heart size={48} fill="currentColor" />
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em', fontSize: 'var(--text-4xl)' }}>GriefBridge</h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', marginTop: '8px' }}>Your private memory space</p>
        </div>
      </div>
    );
  }

  if (phase === 'onboarding') {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '24px' }}>
        <div className="card-tactile" style={{ maxWidth: '500px', width: '100%', textAlign: 'center' }}>
          <div style={{ color: 'var(--color-accent)', marginBottom: '16px' }}>
            <Heart size={40} fill="currentColor" style={{ display: 'inline-block' }} />
          </div>
          <h2 style={{ marginBottom: '16px' }}>welcome to griefbridge</h2>
          <p style={{ color: 'var(--color-ink-muted)', marginBottom: '24px' }}>
            A space built to honor, preserve, and connect with the memories of those we have lost. Create a digital memory space, build memory vaults, write daily reflections, and interact with a comforting representation of their personality.
          </p>
          <button className="btn-premium" onClick={handleOnboardingComplete}>
            Get Started
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'auth') {
    return <Auth onAuthSuccess={(usr, tkn) => {
      setUser(usr);
      setToken(tkn);
      fetchProfile(tkn, usr.id);
    }} />;
  }

  if (phase === 'createMemoryProfile') {
    return <CreateProfile token={token} user={user} onProfileCreated={(prof) => {
      setProfile(prof);
      setPhase('home');
    }} />;
  }

  // Render Dashboard Tab Layout
  const renderTabContent = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard profile={profile} memories={memories} setMemories={setMemories} setActiveTab={setActiveTab} />;
      case 'chat':
        return <PersonalityChat profile={profile} memories={memories} />;
      case 'voice':
        return <VoiceCall profile={profile} memories={memories} setActiveTab={setActiveTab} />;
      case 'journal':
        return <GriefJournal token={token} user={user} profile={profile} />;
      case 'vault':
        return <MemoryVault token={token} user={user} memories={memories} setMemories={setMemories} />;
      case 'family':
        return <FamilyTree token={token} user={user} collaborators={collaborators} setCollaborators={setCollaborators} />;
      case 'settings':
        return <Settings profile={profile} onSignOut={handleSignOut} />;
      default:
        return <Dashboard profile={profile} memories={memories} setMemories={setMemories} setActiveTab={setActiveTab} />;
    }
  };

  return (
    <div className="app-container">
      {/* Premium Header/Navigation Bar */}
      <header className="header-layout">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }} onClick={() => setActiveTab('home')}>
          <div style={{ color: 'var(--color-accent)', display: 'flex', alignItems: 'center' }}>
            <Heart size={22} fill="currentColor" />
          </div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-lg)', letterSpacing: '-0.01em' }}>GriefBridge</span>
        </div>
        
        <nav className="tab-nav">
          <button className={`tab-nav-button ${activeTab === 'home' ? 'is-active' : ''}`} onClick={() => setActiveTab('home')}>
            <Heart size={14} fill={activeTab === 'home' ? 'currentColor' : 'none'} />
            <span>Home</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'chat' ? 'is-active' : ''}`} onClick={() => setActiveTab('chat')}>
            <MessageSquare size={14} fill={activeTab === 'chat' ? 'currentColor' : 'none'} />
            <span>Chat</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'voice' ? 'is-active' : ''}`} onClick={() => setActiveTab('voice')}>
            <PhoneCall size={14} fill={activeTab === 'voice' ? 'currentColor' : 'none'} />
            <span>Call</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'journal' ? 'is-active' : ''}`} onClick={() => setActiveTab('journal')}>
            <BookOpen size={14} fill={activeTab === 'journal' ? 'currentColor' : 'none'} />
            <span>Journal</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'vault' ? 'is-active' : ''}`} onClick={() => setActiveTab('vault')}>
            <Library size={14} fill={activeTab === 'vault' ? 'currentColor' : 'none'} />
            <span>Vault</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'family' ? 'is-active' : ''}`} onClick={() => setActiveTab('family')}>
            <Users size={14} fill={activeTab === 'family' ? 'currentColor' : 'none'} />
            <span>Family</span>
          </button>
          <button className={`tab-nav-button ${activeTab === 'settings' ? 'is-active' : ''}`} onClick={() => setActiveTab('settings')}>
            <SettingsIcon size={14} fill={activeTab === 'settings' ? 'currentColor' : 'none'} />
            <span>Settings</span>
          </button>
        </nav>

        {profile ? (
          <div 
            onClick={() => setActiveTab('settings')}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px', 
              cursor: 'pointer',
              padding: '6px 14px',
              borderRadius: '20px',
              border: '1px solid var(--color-border)',
              backgroundColor: 'var(--color-paper-2)',
              transition: 'all 0.2s ease-in-out'
            }}
          >
            <div style={{ width: '24px', height: '24px', borderRadius: '50%', overflow: 'hidden', border: '1px solid var(--color-accent)', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--color-paper-3)' }}>
              {profile.profile_photo_url ? (
                <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-accent)' }}>{profile.full_name?.charAt(0)}</span>
              )}
            </div>
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink)' }}>{profile.full_name}</span>
          </div>
        ) : (
          <div style={{ width: '80px' }} />
        )}
      </header>

      {/* Main Content Area */}
      <main className="main-content">
        {renderTabContent()}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="bottom-nav">
        <button className={`bottom-nav-button ${activeTab === 'home' ? 'is-active' : ''}`} onClick={() => setActiveTab('home')}>
          <Heart size={20} fill={activeTab === 'home' ? 'currentColor' : 'none'} />
          <span>Home</span>
        </button>
        <button className={`bottom-nav-button ${activeTab === 'chat' ? 'is-active' : ''}`} onClick={() => setActiveTab('chat')}>
          <MessageSquare size={20} fill={activeTab === 'chat' ? 'currentColor' : 'none'} />
          <span>Chat</span>
        </button>
        <button className={`bottom-nav-button ${activeTab === 'voice' ? 'is-active' : ''}`} onClick={() => setActiveTab('voice')}>
          <PhoneCall size={20} fill={activeTab === 'voice' ? 'currentColor' : 'none'} />
          <span>Call</span>
        </button>
        <button className={`bottom-nav-button ${activeTab === 'journal' ? 'is-active' : ''}`} onClick={() => setActiveTab('journal')}>
          <BookOpen size={20} fill={activeTab === 'journal' ? 'currentColor' : 'none'} />
          <span>Journal</span>
        </button>
        <button className={`bottom-nav-button ${activeTab === 'vault' ? 'is-active' : ''}`} onClick={() => setActiveTab('vault')}>
          <Library size={20} fill={activeTab === 'vault' ? 'currentColor' : 'none'} />
          <span>Vault</span>
        </button>
      </nav>

      {/* Footer */}
      <footer className="footer-layout" style={{ borderTop: '1px solid var(--color-border)', padding: '16px', textAlign: 'center', color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', backgroundColor: 'var(--color-paper-2)' }}>
        <p>&copy; {new Date().getFullYear()} GriefBridge. A respectful, secure, and private space for your memories.</p>
      </footer>
    </div>
  );
}
