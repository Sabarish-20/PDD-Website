import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, Upload, Plus, X, Check, Volume2 } from 'lucide-react';
import { cloneVoice } from '../utils/voiceClient';

const RELATIONSHIPS = ["Parent", "Spouse", "Child", "Friend", "Other"];
const TRAITS = ["Funny", "Serious", "Warm", "Wise", "Energetic", "Calm"];
const LOVE_LANGUAGES = ["Words", "Hugs", "Acts", "Gifts"];
const GENDERS = ["Male", "Female", "Other"];

export default function CreateProfile({ token, user, canCancel, onCancel, onProfileCreated }) {
  const [fullName, setFullName] = useState('');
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
  const [description, setDescription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingText, setLoadingText] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhotoUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleVoiceFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setVoiceFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setVoiceFileBase64(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const toggleTrait = (trait) => {
    if (selectedTraits.includes(trait)) {
      setSelectedTraits(selectedTraits.filter(t => t !== trait));
    } else {
      setSelectedTraits([...selectedTraits, trait]);
    }
  };

  const addTopic = () => {
    const trimmed = topicsInput.trim();
    if (trimmed && !topicsLoved.includes(trimmed)) {
      setTopicsLoved([...topicsLoved, trimmed]);
      setTopicsInput('');
    }
  };

  const removeTopic = (topic) => {
    setTopicsLoved(topicsLoved.filter(t => t !== topic));
  };

  const handleSaveProfile = async (e) => {
    if (e) e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage("Please enter a name for the person you are remembering.");
      return;
    }

    setIsLoading(true);
    setErrorMessage('');
    setLoadingText('Saving memory profile...');

    try {
      let createdVoiceId = null;

      if (voiceFileBase64) {
        setLoadingText('Processing voice recording sample...');
        const voiceResult = await cloneVoice(fullName, voiceFileBase64);
        if (voiceResult && voiceResult.voice_id) {
          createdVoiceId = voiceResult.voice_id;
        }
      }

      const newProfile = {
        user_id: user.id,
        full_name: fullName.trim(),
        relationship,
        gender,
        profile_photo_url: profilePhotoUrl,
        personality_traits: selectedTraits,
        always_said: alwaysSaid.trim(),
        love_language: loveLanguage,
        topics_loved: topicsLoved,
        voice_id: createdVoiceId,
        description: description.trim(),
      };

      const { data, error } = await supabase
        .from('profiles')
        .insert([newProfile])
        .select()
        .single();

      if (error) throw error;

      onProfileCreated(data);
    } catch (err) {
      console.error("Save profile error:", err);
      setErrorMessage(err.message || "Failed to create profile.");
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ padding: '32px 24px', alignItems: 'center', minHeight: '100vh', backgroundColor: 'var(--color-paper)' }}>
      <div className="card-tactile" style={{ maxWidth: '640px', width: '100%', padding: '32px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'inline-flex', padding: '12px', borderRadius: '50%', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-accent)', marginBottom: '12px' }}>
            <Heart size={32} fill="currentColor" />
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-2xl)', color: 'var(--color-ink)' }}>
            Create Memory Profile
          </h2>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>
            Honor their memory by setting up their profile space.
          </p>
        </div>

        <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {/* Photo Upload */}
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: '96px', height: '96px', borderRadius: '50%', margin: '0 auto 12px', overflow: 'hidden', backgroundColor: 'var(--color-paper-3)', border: '2px dashed var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
              {profilePhotoUrl ? (
                <img src={profilePhotoUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Upload size={28} style={{ color: 'var(--color-ink-muted)' }} />
              )}
            </div>
            <label className="btn-premium-secondary" style={{ display: 'inline-flex', cursor: 'pointer', padding: '6px 16px', fontSize: 'var(--text-xs)' }}>
              <span>{profilePhotoUrl ? "Change Photo" : "Upload Photo"}</span>
              <input type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
            </label>
          </div>

          {/* Full Name */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Full Name *
            </label>
            <input
              id="profileFullName"
              type="text"
              className="input-premium"
              placeholder="e.g. Eleanor Vance"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              autoComplete="off"
              required
            />
          </div>

          {/* Relationship */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Relationship
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {RELATIONSHIPS.map(rel => (
                <button
                  type="button"
                  key={rel}
                  onClick={() => setRelationship(rel)}
                  className={`btn-premium-secondary ${relationship === rel ? 'is-active' : ''}`}
                  style={{
                    backgroundColor: relationship === rel ? 'var(--color-accent)' : 'var(--color-paper-2)',
                    color: relationship === rel ? '#fff' : 'var(--color-ink)',
                    padding: '6px 14px',
                    fontSize: 'var(--text-xs)'
                  }}
                >
                  {rel}
                </button>
              ))}
            </div>
          </div>

          {/* Gender */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Gender
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {GENDERS.map(g => (
                <button
                  type="button"
                  key={g}
                  onClick={() => setGender(g)}
                  className={`btn-premium-secondary ${gender === g ? 'is-active' : ''}`}
                  style={{
                    backgroundColor: gender === g ? 'var(--color-accent)' : 'var(--color-paper-2)',
                    color: gender === g ? '#fff' : 'var(--color-ink)',
                    padding: '6px 14px',
                    fontSize: 'var(--text-xs)'
                  }}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          {/* Personality Traits */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Personality Traits
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {TRAITS.map(trait => {
                const isSelected = selectedTraits.includes(trait);
                return (
                  <button
                    type="button"
                    key={trait}
                    onClick={() => toggleTrait(trait)}
                    className="btn-premium-secondary"
                    style={{
                      backgroundColor: isSelected ? 'var(--color-accent-tint)' : 'var(--color-paper-2)',
                      color: isSelected ? 'var(--color-accent)' : 'var(--color-ink)',
                      borderColor: isSelected ? 'var(--color-accent)' : 'var(--color-border)',
                      padding: '6px 12px',
                      fontSize: 'var(--text-xs)'
                    }}
                  >
                    {isSelected && <Check size={12} style={{ marginRight: '4px' }} />}
                    {trait}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Always Said */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Phrase They Always Said
            </label>
            <input
              type="text"
              className="input-premium"
              placeholder='e.g. "Everything works out in the end."'
              value={alwaysSaid}
              onChange={(e) => setAlwaysSaid(e.target.value)}
            />
          </div>

          {/* Voice Sample Upload */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Voice Audio Sample (Optional)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <label className="btn-premium-secondary" style={{ cursor: 'pointer', padding: '8px 16px', fontSize: 'var(--text-xs)' }}>
                <Volume2 size={16} style={{ marginRight: '6px' }} />
                <span>Upload Audio</span>
                <input type="file" accept="audio/*" onChange={handleVoiceFileUpload} style={{ display: 'none' }} />
              </label>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                {voiceFileName || "No audio file selected"}
              </span>
            </div>
          </div>

          {/* Description / Biography */}
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Brief Biography / Notes
            </label>
            <textarea
              className="input-premium"
              rows={3}
              placeholder="Share a few words about their life, passions, and spirit..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          {errorMessage && (
            <div style={{ padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-error)', fontSize: 'var(--text-xs)' }}>
              {errorMessage}
            </div>
          )}

          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            {canCancel && (
              <button type="button" className="btn-premium-secondary" onClick={onCancel} disabled={isLoading} style={{ flex: 1, padding: '12px', justifyContent: 'center' }}>
                Cancel
              </button>
            )}
            <button id="profileContinueButton" type="submit" className="btn-premium" disabled={isLoading || !fullName.trim()} style={{ flex: canCancel ? 1 : '1 1 auto', padding: '12px', justifyContent: 'center' }}>
              {isLoading ? loadingText : "Save Profile & Enter Space"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
