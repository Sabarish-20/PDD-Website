import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, Upload, Plus, X, Check, Volume2 } from 'lucide-react';
import { cloneVoice } from '../utils/voiceClient';

const RELATIONSHIPS = ["Parent", "Spouse", "Child", "Friend", "Other"];
const TRAITS = ["Funny", "Serious", "Warm", "Wise", "Energetic", "Calm"];
const LOVE_LANGUAGES = ["Words", "Hugs", "Acts", "Gifts"];

export default function CreateProfile({ token, user, onProfileCreated }) {
  const [fullName, setFullName] = useState('');
  const [hasDob, setHasDob] = useState(false);
  const [dob, setDob] = useState('');
  const [hasDop, setHasDop] = useState(false);
  const [dop, setDop] = useState('');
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
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Handle Photo Picker
  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setProfilePhotoUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  // Handle Voice Picker
  const handleVoiceUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setVoiceFileName(file.name);
    const reader = new FileReader();
    reader.onloadend = () => {
      // Get base64 string
      const base64String = reader.result.split(',')[1];
      setVoiceFileBase64(base64String);
    };
    reader.readAsDataURL(file);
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

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim()) return;

    setIsLoading(true);
    setErrorMessage('');
    setLoadingText('Saving memory profile...');

    let voiceId = null;

    // Simulate/Call Voice Cloning if audio uploaded
    if (voiceFileBase64) {
      setLoadingText('Cloning voice on GriefBridge engine...');
      voiceId = await cloneVoice(fullName.trim(), voiceFileBase64, voiceFileName);
    }

    setLoadingText('Saving to Supabase...');

    const profileData = {
      user_id: user.id,
      full_name: fullName.trim(),
      relationship,
      gender,
      profile_photo_url: profilePhotoUrl, // Stored as base64 string directly
      personality_traits: selectedTraits,
      always_said: alwaysSaid.trim(),
      love_language: loveLanguage,
      topics_loved: topicsLoved,
      voice_id: voiceId,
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

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '90vh', padding: '24px' }}>
      <div className="card-tactile" style={{ maxWidth: '600px', width: '100%', padding: '32px' }}>
        
        <h2 style={{ textAlign: 'center', marginBottom: '24px' }}>Create Memory Profile</h2>

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Avatar and Photo Upload */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: '1px solid var(--color-border)', paddingBottom: '20px' }}>
            <div style={{ position: 'relative', width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--color-paper-3)', overflow: 'hidden', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              {profilePhotoUrl ? (
                <img src={profilePhotoUrl} alt="Avatar Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span style={{ color: 'var(--color-ink-muted)', fontSize: '24px' }}>GB</span>
              )}
            </div>
            <div>
              <label className="btn-premium btn-premium-secondary" style={{ cursor: 'pointer', display: 'inline-flex', padding: '8px 16px', fontSize: 'var(--text-xs)' }}>
                <Upload size={14} /> Upload Photo
                <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </label>
              <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '6px' }}>For the person who passed away</p>
            </div>
          </div>

          {/* Basics Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent)' }}>Basics</h3>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Full Name</label>
              <input 
                id="profileFullName"
                type="text" 
                className="input-premium" 
                placeholder="Enter their full name" 
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Date of Birth</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="checkbox" checked={hasDob} onChange={() => setHasDob(!hasDob)} />
                  <input 
                    type="date" 
                    className="input-premium" 
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    disabled={!hasDob || isLoading}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Date of Passing</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input type="checkbox" checked={hasDop} onChange={() => setHasDop(!hasDop)} />
                  <input 
                    type="date" 
                    className="input-premium" 
                    value={dop}
                    onChange={(e) => setDop(e.target.value)}
                    disabled={!hasDop || isLoading}
                  />
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Relationship</label>
                <select className="input-premium" value={relationship} onChange={(e) => setRelationship(e.target.value)} disabled={isLoading}>
                  {RELATIONSHIPS.map(rel => <option key={rel} value={rel}>{rel}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Gender</label>
                <select className="input-premium" value={gender} onChange={(e) => setGender(e.target.value)} disabled={isLoading}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>
          </div>

          {/* Personality Traits */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '20px' }}>
            <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent)' }}>Personality & Traits</h3>
            
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '8px' }}>Select Personality Traits</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {TRAITS.map(t => {
                  const selected = selectedTraits.includes(t);
                  return (
                    <button 
                      key={t}
                      type="button"
                      className={`btn-premium btn-premium-secondary ${selected ? 'is-success' : ''}`}
                      onClick={() => handleToggleTrait(t)}
                      style={{ padding: '6px 12px', borderRadius: '20px', fontSize: 'var(--text-xs)', backgroundColor: selected ? 'var(--color-accent)' : '', color: selected ? '#fff' : '' }}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>What did they always say?</label>
              <textarea 
                className="input-premium" 
                placeholder="e.g. 'Everything happens for a reason' or 'Keep smiling'" 
                value={alwaysSaid}
                onChange={(e) => setAlwaysSaid(e.target.value)}
                rows={2}
                disabled={isLoading}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Love Language</label>
              <select className="input-premium" value={loveLanguage} onChange={(e) => setLoveLanguage(e.target.value)} disabled={isLoading}>
                {LOVE_LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>

            {/* Topics Loved */}
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>What topics did they love?</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input 
                  type="text" 
                  className="input-premium" 
                  placeholder="e.g. Cricket, Gardening, Jazz music" 
                  value={topicsInput}
                  onChange={(e) => setTopicsInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTopic())}
                  disabled={isLoading}
                />
                <button type="button" className="btn-premium" onClick={handleAddTopic} style={{ padding: '0 16px' }} disabled={isLoading}>
                  <Plus size={16} />
                </button>
              </div>
              
              {topicsLoved.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
                  {topicsLoved.map(topic => (
                    <span 
                      key={topic} 
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)', borderRadius: '16px', padding: '4px 10px', fontSize: 'var(--text-xs)' }}
                    >
                      {topic}
                      <X size={12} style={{ cursor: 'pointer', color: 'var(--color-error)' }} onClick={() => handleRemoveTopic(topic)} />
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Voice Cloning Section */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', borderTop: '1px solid var(--color-border)', paddingTop: '20px' }}>
            <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--color-accent)' }}>Voice Cloning</h3>
            <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)' }}>Upload a short audio sample of their voice to clone it for simulated conversations.</p>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <label className="btn-premium btn-premium-secondary" style={{ cursor: 'pointer', display: 'inline-flex', padding: '8px 16px', fontSize: 'var(--text-xs)' }}>
                <Volume2 size={14} /> {voiceFileName ? "Change Audio File" : "Upload Audio (.mp3, .m4a)"}
                <input type="file" accept="audio/*" onChange={handleVoiceUpload} style={{ display: 'none' }} />
              </label>
              
              {voiceFileName && (
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-success)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Check size={14} /> {voiceFileName}
                </span>
              )}
            </div>
          </div>

          {errorMessage && (
            <div style={{ padding: '10px', borderRadius: '8px', backgroundColor: 'oklch(92% 0.02 20)', color: 'var(--color-error)', fontSize: 'var(--text-sm)', textAlign: 'center' }}>
              {errorMessage}
            </div>
          )}

          {/* Submit Action */}
          <div style={{ borderTop: '1px solid var(--color-border)', paddingTop: '20px', display: 'flex', justifyContent: 'center' }}>
            <button 
              id="profileContinueButton"
              type="submit" 
              className={`btn-premium ${isLoading ? 'is-loading' : ''}`} 
              style={{ width: '100%' }}
              disabled={!fullName || isLoading}
            >
              {isLoading ? loadingText : "Create Profile & Continue"}
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
