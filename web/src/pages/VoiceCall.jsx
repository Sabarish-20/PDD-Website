import React, { useState, useEffect, useRef } from 'react';
import { generateAIResponse } from '../utils/geminiClient';
import { playSpeech } from '../utils/voiceClient';
import { PhoneOff, Mic, Send, User, Sparkles } from 'lucide-react';

export default function VoiceCall({ profile, memories, setActiveTab }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const [typeInput, setTypeInput] = useState('');

  const recognitionRef = useRef(null);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = 'en-US';

    rec.onstart = () => {
      setStatus('listening');
      setTranscript('Listening... Speak now.');
      setReplyText('');
    };

    rec.onresult = (e) => {
      const spokenText = e.results[0][0].transcript;
      setTranscript(`You: "${spokenText}"`);
      processSpokenInput(spokenText);
    };

    rec.onerror = (e) => {
      console.error("Speech rec error:", e);
      setStatus('idle');
      setTranscript("Couldn't catch that. Click mic or type below to talk.");
    };

    rec.onend = () => {
      if (status === 'listening') {
        setStatus('idle');
      }
    };

    recognitionRef.current = rec;
  }, [status]);

  const processSpokenInput = async (userInput) => {
    setStatus('thinking');
    setReplyText('Reflecting...');

    try {
      const aiReply = await generateAIResponse({
        profile,
        memories: memories || [],
        history: [],
        userInput
      });

      setReplyText(aiReply);
      setStatus('speaking');

      await playSpeech(aiReply, profile?.voice_id, profile?.gender);
    } catch (err) {
      console.error("Voice AI Error:", err);
      setReplyText("I'm here with you in spirit. Tell me what's on your mind.");
    } finally {
      setStatus('idle');
    }
  };

  const startListening = () => {
    if (recognitionRef.current && status === 'idle') {
      try {
        recognitionRef.current.start();
      } catch (err) {
        console.error("Failed to start speech recognition:", err);
      }
    }
  };

  const handleTypeSubmit = (e) => {
    e.preventDefault();
    if (!typeInput.trim()) return;
    const text = typeInput.trim();
    setTypeInput('');
    setTranscript(`You: "${text}"`);
    processSpokenInput(text);
  };

  return (
    <div className="card-tactile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '520px', padding: '40px 24px', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
      
      {/* Background Siri/Sirius glowing orb */}
      <div 
        className="orb-glow" 
        style={{ 
          position: 'absolute', 
          width: '260px', 
          height: '260px', 
          borderRadius: '50%',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -60%)',
          pointerEvents: 'none',
          opacity: status === 'listening' ? 0.9 : status === 'speaking' ? 0.7 : 0.4
        }} 
      />

      {/* Companion Avatar */}
      <div style={{ position: 'relative', zIndex: 2, marginBottom: '24px' }}>
        <div style={{ width: '110px', height: '110px', borderRadius: '50%', overflow: 'hidden', border: '3px solid var(--color-accent)', boxShadow: '0 8px 24px var(--color-shadow)', margin: '0 auto', backgroundColor: 'var(--color-paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {profile?.profile_photo_url ? (
            <img src={profile.profile_photo_url} alt={profile?.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <User size={48} style={{ color: 'var(--color-accent)' }} />
          )}
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-2xl)', color: 'var(--color-ink)', marginTop: '16px', margin: 0 }}>
          {profile?.full_name || 'AI Voice Companion'}
        </h2>
        <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginTop: '4px', textTransform: 'capitalize' }}>
          {status === 'listening' ? '🎙️ Listening to you...' : status === 'thinking' ? '✨ Reflecting...' : status === 'speaking' ? '🔊 Speaking...' : 'Tap mic to speak'}
        </p>
      </div>

      {/* Transcript & AI Reply Box */}
      <div style={{ position: 'relative', zIndex: 2, maxWidth: '520px', width: '100%', minHeight: '100px', backgroundColor: 'var(--color-paper-2)', border: '1px solid var(--color-border)', borderRadius: '16px', padding: '20px', marginBottom: '28px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px' }}>
        {transcript && <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', margin: 0, fontStyle: 'italic' }}>{transcript}</p>}
        {replyText ? (
          <p style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', color: 'var(--color-ink)', margin: 0, lineHeight: '1.5' }}>"{replyText}"</p>
        ) : (
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)', margin: 0 }}>
            {isSupported ? "Click the microphone button below to talk." : "Voice recognition unsupported on this browser. Type your message below."}
          </p>
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '24px' }}>
        {isSupported && (
          <button
            id="voiceMicButton"
            onClick={startListening}
            disabled={status !== 'idle'}
            className="btn-premium"
            style={{
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              padding: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: status === 'listening' ? 'var(--color-success)' : 'var(--color-accent)',
              boxShadow: '0 4px 16px var(--color-focus)'
            }}
          >
            <Mic size={28} />
          </button>
        )}

        <button
          id="voiceEndCallButton"
          onClick={() => setActiveTab('home')}
          className="btn-premium-secondary"
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--color-error)',
            color: '#fff',
            borderColor: 'transparent'
          }}
        >
          <PhoneOff size={24} />
        </button>
      </div>

      {/* Fallback Text Input */}
      <form onSubmit={handleTypeSubmit} style={{ position: 'relative', zIndex: 2, display: 'flex', gap: '8px', maxWidth: '440px', width: '100%' }}>
        <input
          id="voiceTypeInput"
          type="text"
          className="input-premium"
          placeholder="Or type a message to speak..."
          value={typeInput}
          onChange={(e) => setTypeInput(e.target.value)}
          disabled={status !== 'idle'}
        />
        <button type="submit" className="btn-premium" disabled={status !== 'idle' || !typeInput.trim()}>
          <Send size={16} />
        </button>
      </form>

    </div>
  );
}
