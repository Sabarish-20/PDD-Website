import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, LogOut, Check, Bell, Shield, Sliders, Upload } from 'lucide-react';

const RELATIONSHIPS = ["Parent", "Spouse", "Sibling", "Child", "Grandparent", "Friend", "Other"];
const GENDERS = ["Female", "Male", "Other"];

export default function Settings({ profile, onSignOut }) {
  // Key config states
  const [geminiKey, setGeminiKey] = useState('');
  const [voiceKey, setVoiceKey] = useState('');
  const [isSaved, setIsSaved] = useState(false);

  // Profile Edit states
  const [fullName, setFullName] = useState('');
  const [relationship, setRelationship] = useState('Parent');
  const [gender, setGender] = useState('Female');
  const [description, setDescription] = useState('');
  const [alwaysSaid, setAlwaysSaid] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);

  // General setting states
  const [milestoneAlerts, setMilestoneAlerts] = useState(true);
  const [dailyPrompts, setDailyPrompts] = useState(true);
  const [privateMode, setPrivateMode] = useState(true);

  // Feedback states
  const [feedback, setFeedback] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [profile]);

  const loadSettings = () => {
    try {
      const storedGemini = localStorage.getItem('gb_gemini_key') || '';
      const storedVoice = localStorage.getItem('gb_voice_key') || '';

      setGeminiKey(storedGemini);
      setVoiceKey(storedVoice);

      if (profile) {
        setFullName(profile.full_name || '');
        setRelationship(profile.relationship || 'Parent');
        setGender(profile.gender || 'Female');
        setDescription(profile.description || '');
        setAlwaysSaid(profile.always_said || '');
        setPhotoUrl(profile.profile_photo_url || '');
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    }
  };

  const handleSaveKeys = () => {
    try {
      localStorage.setItem('gb_gemini_key', geminiKey.trim());
      localStorage.setItem('gb_voice_key', voiceKey.trim());
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 2500);
    } catch (err) {
      console.error("Save settings error:", err);
    }
  };

  const handleUpdateProfile = async (e) => {
    if (e) e.preventDefault();
    if (!profile) return;

    setIsUpdatingProfile(true);
    try {
      const updates = {
        full_name: fullName.trim(),
        relationship,
        gender,
        description: description.trim(),
        always_said: alwaysSaid.trim(),
        profile_photo_url: photoUrl,
        updated_at: new Date().toISOString()
      };

      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', profile.id);

      if (error) throw error;
      alert("Profile updated successfully!");
    } catch (err) {
      console.error("Profile update error:", err);
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSendFeedback = (e) => {
    e.preventDefault();
    if (!feedback.trim()) return;
    setFeedbackSuccess(true);
    setFeedback('');
    setTimeout(() => setFeedbackSuccess(false), 3000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '100%' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', margin: 0 }}>
          Settings & Account
        </h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '4px', margin: 0 }}>
          Manage your memory profile, API configurations, and app preferences.
        </p>
      </div>

      {/* Edit Profile Card */}
      {profile && (
        <form onSubmit={handleUpdateProfile} className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            Edit Memory Profile
          </h3>

          {/* Photo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', overflow: 'hidden', backgroundColor: 'var(--color-paper-3)', border: '2px solid var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {photoUrl ? (
                <img src={photoUrl} alt="profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Heart size={24} style={{ color: 'var(--color-accent)' }} />
              )}
            </div>
            <label className="btn-premium-secondary" style={{ cursor: 'pointer', padding: '6px 14px', fontSize: 'var(--text-xs)' }}>
              <Upload size={14} style={{ marginRight: '6px' }} />
              <span>Change Photo</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>
          </div>

          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Full Name
            </label>
            <input
              type="text"
              className="input-premium"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>

          {/* Relationship */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Relationship
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {RELATIONSHIPS.map(rel => (
                <button
                  type="button"
                  key={rel}
                  onClick={() => setRelationship(rel)}
                  className={`btn-premium-secondary ${relationship === rel ? 'is-active' : ''}`}
                  style={{
                    backgroundColor: relationship === rel ? 'var(--color-accent)' : 'var(--color-paper-3)',
                    color: relationship === rel ? '#fff' : 'var(--color-ink)',
                    padding: '6px 12px',
                    fontSize: 'var(--text-xs)'
                  }}
                >
                  {rel}
                </button>
              ))}
            </div>
          </div>

          {/* Phrase Always Said */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Phrase They Always Said
            </label>
            <input
              type="text"
              className="input-premium"
              value={alwaysSaid}
              onChange={(e) => setAlwaysSaid(e.target.value)}
            />
          </div>

          <button type="submit" className="btn-premium" disabled={isUpdatingProfile} style={{ alignSelf: 'flex-start', padding: '10px 20px' }}>
            {isUpdatingProfile ? "Updating..." : "Save Profile Updates"}
          </button>
        </form>
      )}

      {/* API Key Configuration Card */}
      <div className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sliders size={20} style={{ color: 'var(--color-accent)' }} /> AI Key Configuration
        </h3>

        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
            Gemini API Key
          </label>
          <input
            type="password"
            className="input-premium"
            placeholder="AIzaSy..."
            value={geminiKey}
            onChange={(e) => setGeminiKey(e.target.value)}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
            Voice Clone API Key (Optional)
          </label>
          <input
            type="password"
            className="input-premium"
            placeholder="sk-ws-..."
            value={voiceKey}
            onChange={(e) => setVoiceKey(e.target.value)}
          />
        </div>

        <button type="button" className="btn-premium" onClick={handleSaveKeys} style={{ alignSelf: 'flex-start', padding: '10px 20px' }}>
          {isSaved ? "Keys Saved!" : "Save Keys"}
        </button>
      </div>

      {/* Feedback Card */}
      <form onSubmit={handleSendFeedback} className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
          Send Anonymous Feedback
        </h3>
        <textarea
          className="input-premium"
          rows={3}
          placeholder="Let us know how we can improve your GriefBridge experience..."
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          style={{ resize: 'vertical' }}
        />
        {feedbackSuccess && (
          <p style={{ color: 'var(--color-success)', fontSize: 'var(--text-xs)', margin: 0 }}>
            Thank you for your valuable feedback!
          </p>
        )}
        <button type="submit" className="btn-premium-secondary" disabled={!feedback.trim()} style={{ alignSelf: 'flex-start' }}>
          Submit Feedback
        </button>
      </form>

      {/* Sign Out Card */}
      <div className="card-tactile" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            Sign Out
          </h4>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginTop: '2px', margin: 0 }}>
            Safely sign out of your GriefBridge account session.
          </p>
        </div>
        <button className="btn-premium-secondary" onClick={onSignOut} style={{ color: 'var(--color-error)', borderColor: 'var(--color-error)' }}>
          <LogOut size={16} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
