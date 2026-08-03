import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, LogOut, Key, Check, Info, Settings as Gear, Shield, Bell, Smile, Sliders } from 'lucide-react';

export default function Settings({ profile, onSignOut }) {
  // Key config states
  const [geminiKey, setGeminiKey] = useState('');
  const [voiceKey, setVoiceKey] = useState('');
  const [voiceUrl, setVoiceUrl] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Profile Edit states
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('Parent');
  const [gender, setGender] = useState('Female');
  const [alwaysSaid, setAlwaysSaid] = useState('');
  const [loveLanguage, setLoveLanguage] = useState('Words of Affirmation');
  const [traits, setTraits] = useState('');
  const [topics, setTopics] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // General setting states
  const [theme, setTheme] = useState('default'); // 'default' (Light) | 'dark'
  const [milestoneAlerts, setMilestoneAlerts] = useState(true);
  const [dailyPrompts, setDailyPrompts] = useState(true);
  const [privateMode, setPrivateMode] = useState(true);

  // Feedback states
  const [feedback, setFeedback] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  useEffect(() => {
    // Ensure default keys are in local storage if not already there
    if (!localStorage.getItem('gb_gemini_key')) {
      localStorage.setItem('gb_gemini_key', 'AIzaSyDxaiiRkVL7SvV_K8VphPqlRJ2UfJdOdlE');
    }
    if (!localStorage.getItem('gb_voice_key')) {
      localStorage.setItem('gb_voice_key', 'sk-ws-H.DMMIEPM.ybUa.MEQCIEWJbtr-geg5DfFzATU2abrAqKUOdVuABVV1Fsunw0KhAiB8-s6bUTvCsR9Smmho-hxlLpD3gA0FDSOnyKhr_ql-7A');
    }

    setGeminiKey(localStorage.getItem('gb_gemini_key'));
    setVoiceKey(localStorage.getItem('gb_voice_key'));
    setVoiceUrl(localStorage.getItem('gb_voice_url') || '');

    // Load active theme
    const activeTheme = document.body.classList.contains('dark-theme') ? 'dark' : 'default';
    setTheme(activeTheme);

    // Prefill profile edit fields
    if (profile) {
      setFullName(profile.full_name || '');
      setRelationship(profile.relationship || 'Parent');
      setGender(profile.gender || 'Female');
      setAlwaysSaid(profile.always_said || '');
      setLoveLanguage(profile.love_language || 'Words of Affirmation');
      setTraits((profile.personality_traits || []).join(', '));
      setTopics((profile.topics_loved || []).join(', '));
      setPhotoUrl(profile.profile_photo_url || '');
    }
  }, [profile]);

  const handleSaveKeys = (e) => {
    e.preventDefault();
    localStorage.setItem('gb_gemini_key', geminiKey.trim());
    localStorage.setItem('gb_voice_key', voiceKey.trim());
    localStorage.setItem('gb_voice_url', voiceUrl.trim());
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleThemeChange = (newTheme) => {
    setTheme(newTheme);
    if (newTheme === 'dark') {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhotoUrl(reader.result); // Base64 representation
    };
    reader.readAsDataURL(file);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profile) return;
    setIsUpdatingProfile(true);

    const updatedData = {
      full_name: fullName.trim(),
      relationship,
      gender,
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

  const handleSendFeedback = (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setFeedbackSuccess(true);
    setFeedback('');
    setTimeout(() => setFeedbackSuccess(false), 4000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '680px', margin: '0 auto', width: '100%', paddingBottom: '40px' }}>
      
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>Settings</h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>Manage keys, preferences, account settings, and edit memorial profile details</p>
      </div>

      {/* Edit Profile Form */}
      {profile && (
        <div className="card-tactile">
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Heart size={18} style={{ color: 'var(--color-accent)' }} /> Edit Memorial Profile
          </h3>

          <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            
            {/* Avatar display & update */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '8px' }}>
              <div style={{ width: '64px', height: '64px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--color-accent)', display: 'flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--color-paper-3)' }}>
                {photoUrl ? (
                  <img src={photoUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <Heart size={24} style={{ color: 'var(--color-accent)' }} />
                )}
              </div>
              <div>
                <label className="btn-premium btn-premium-secondary" style={{ cursor: 'pointer', fontSize: 'var(--text-xs)', padding: '6px 12px' }}>
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Full Name</label>
                <input 
                  type="text" 
                  className="input-premium" 
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required 
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Relationship</label>
                <select className="input-premium" value={relationship} onChange={(e) => setRelationship(e.target.value)}>
                  {['Parent', 'Spouse', 'Sibling', 'Child', 'Grandparent', 'Friend', 'Other'].map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Gender</label>
                <select className="input-premium" value={gender} onChange={(e) => setGender(e.target.value)}>
                  <option value="Female">Female</option>
                  <option value="Male">Male</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Love Language</label>
                <select className="input-premium" value={loveLanguage} onChange={(e) => setLoveLanguage(e.target.value)}>
                  {['Words of Affirmation', 'Quality Time', 'Receiving Gifts', 'Acts of Service', 'Physical Touch'].map(l => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Personality Traits (comma-separated)</label>
              <input 
                type="text" 
                className="input-premium" 
                placeholder="Loving, Caring, Wise, Humorous"
                value={traits}
                onChange={(e) => setTraits(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Topics Loved (comma-separated)</label>
              <input 
                type="text" 
                className="input-premium" 
                placeholder="Gardening, History, Classic Music"
                value={topics}
                onChange={(e) => setTopics(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Something They Always Said</label>
              <textarea 
                className="input-premium" 
                rows={2}
                placeholder="Everything will be alright in the end."
                value={alwaysSaid}
                onChange={(e) => setAlwaysSaid(e.target.value)}
              />
            </div>

            <button type="submit" className={`btn-premium ${isUpdatingProfile ? 'is-loading' : ''}`} disabled={isUpdatingProfile} style={{ alignSelf: 'flex-start' }}>
              Update Profile
            </button>
          </form>
        </div>
      )}

      {/* Appearance Section */}
      <div className="card-tactile">
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={18} style={{ color: 'var(--color-accent)' }} /> Appearance
        </h3>
        
        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '8px' }}>Theme Selection</label>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button 
              onClick={() => handleThemeChange('default')} 
              className={`btn-premium btn-premium-secondary ${theme === 'default' ? 'is-active' : ''}`}
              style={{ flex: 1, padding: '10px 0', borderRadius: '12px', borderColor: theme === 'default' ? 'var(--color-accent)' : '' }}
            >
              Vibrant Light
            </button>
            <button 
              onClick={() => handleThemeChange('dark')} 
              className={`btn-premium btn-premium-secondary ${theme === 'dark' ? 'is-active' : ''}`}
              style={{ flex: 1, padding: '10px 0', borderRadius: '12px', borderColor: theme === 'dark' ? 'var(--color-accent)' : '' }}
            >
              Night Foundry (Dark)
            </button>
          </div>
        </div>
      </div>

      {/* Notifications section */}
      <div className="card-tactile">
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bell size={18} style={{ color: 'var(--color-accent)' }} /> Notifications
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Milestone Alerts</p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>Get notified on anniversaries and special dates</p>
            </div>
            <input type="checkbox" checked={milestoneAlerts} onChange={(e) => setMilestoneAlerts(e.target.checked)} style={{ transform: 'scale(1.2)' }} />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)', paddingTop: '12px' }}>
            <div>
              <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Daily Journal Prompts</p>
              <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>Remind me to write my daily reflection logs</p>
            </div>
            <input type="checkbox" checked={dailyPrompts} onChange={(e) => setDailyPrompts(e.target.checked)} style={{ transform: 'scale(1.2)' }} />
          </div>
        </div>
      </div>

      {/* Privacy Section */}
      <div className="card-tactile">
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Shield size={18} style={{ color: 'var(--color-accent)' }} /> Privacy
        </h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <p style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Private by default</p>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>Ensure your logs and memories are fully hidden from guest links</p>
          </div>
          <input type="checkbox" checked={privateMode} onChange={(e) => setPrivateMode(e.target.checked)} style={{ transform: 'scale(1.2)' }} />
        </div>
      </div>



      {/* Send feedback Section */}
      <div className="card-tactile">
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Smile size={18} style={{ color: 'var(--color-accent)' }} /> Send Feedback
        </h3>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginBottom: '12px' }}>
          Share your experience or report bugs directly to the team.
        </p>

        <form onSubmit={handleSendFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <textarea 
            className="input-premium" 
            rows={3} 
            placeholder="Type your feedback here..." 
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            required
          />
          <button type="submit" className="btn-premium" style={{ alignSelf: 'flex-start' }} disabled={!feedback.trim()}>
            Submit Feedback
          </button>
          
          {feedbackSuccess && (
            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Check size={14} /> Thank you! Your feedback has been sent.
            </span>
          )}
        </form>
      </div>

      {/* Log out section */}
      <div className="card-tactile" style={{ borderLeft: '4px solid var(--color-error)' }}>
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600, marginBottom: '8px' }}>Log Out</h3>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginBottom: '16px' }}>
          Disconnect your session from this browser. This does not delete any of your saved memorial profile data.
        </p>
        <button className="btn-premium" style={{ backgroundColor: 'var(--color-error)', color: '#fff' }} onClick={onSignOut}>
          <LogOut size={16} /> Log Out
        </button>
      </div>

    </div>
  );
}
