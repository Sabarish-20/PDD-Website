import React, { useState, useEffect, useRef } from 'react';
import { generateAIResponse } from '../utils/geminiClient';
import { PhoneOff, Mic, MicOff, Volume2, User, Sparkles } from 'lucide-react';
import { playSpeech } from '../utils/voiceClient';

export default function VoiceCall({ profile, memories, setActiveTab }) {
  const [status, setStatus] = useState('idle'); // 'idle' | 'listening' | 'thinking' | 'speaking'
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSupported, setIsSupported] = useState(true);
  const recognitionRef = useRef(null);
  const activeAudioRef = useRef(null);

  useEffect(() => {
    // Check for webkitSpeechRecognition or SpeechRecognition support
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      console.warn("Speech recognition is not supported in this browser.");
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
      const resultText = e.results[0][0].transcript;
      setTranscript(`You: "${resultText}"`);
      handleVoiceInputComplete(resultText);
    };

    rec.onerror = (e) => {
      console.error("Speech recognition error:", e);
      setTranscript("Could not capture audio. Try clicking to speak again.");
      setStatus('idle');
    };

    rec.onend = () => {
      // If we didn't transition to thinking, go back to idle
      setStatus(prev => prev === 'listening' ? 'idle' : prev);
    };

    recognitionRef.current = rec;

    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  const startListening = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    window.speechSynthesis.cancel();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (err) {
        // Recognition already started, ignore
      }
    }
  };

  const handleVoiceInputComplete = async (userInputText) => {
    setStatus('thinking');
    setTranscript(`You: "${userInputText}"`);

    try {
      // Query Gemini API
      const reply = await generateAIResponse({
        profile,
        memories,
        history: [], // Keep it one-shot or short context for voice calls
        userInput: userInputText
      });

      setReplyText(reply);
      speakReply(reply);
    } catch (err) {
      console.error("Voice response error:", err);
      setStatus('idle');
    }
  };

  const speakReply = async (text) => {
    setStatus('speaking');
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    window.speechSynthesis.cancel();

    const audio = await playSpeech(
      text,
      profile?.voice_id,
      profile?.gender,
      () => setStatus('speaking'),
      () => {
        setStatus('idle');
        setTranscript('Ready. Speak again.');
      },
      () => {
        setStatus('idle');
      }
    );

    if (audio) {
      activeAudioRef.current = audio;
    }
  };

  const handleEndCall = () => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    window.speechSynthesis.cancel();
    if (recognitionRef.current) recognitionRef.current.abort();
    setActiveTab('home');
  };

  const isMale = profile?.gender === 'Male';

  return (
    <div style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      alignItems: 'center', 
      justifyContent: 'space-between', 
      height: '80vh', 
      padding: '40px 24px', 
      borderRadius: '24px',
      background: isMale 
        ? 'radial-gradient(circle, oklch(24% 0.08 260) 0%, oklch(14% 0.02 260) 100%)' 
        : 'radial-gradient(circle, oklch(24% 0.08 340) 0%, oklch(14% 0.02 340) 100%)',
      color: '#fff',
      boxShadow: '0 12px 48px rgba(0,0,0,0.3)',
      border: '1px solid rgba(255,255,255,0.1)'
    }}>
      
      {/* Header */}
      <div style={{ textAlign: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', color: '#fff' }}>
          {profile?.full_name || 'Loved One'}
        </h2>
        <p style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.6)', marginTop: '4px' }}>
          Voice Interaction Call
        </p>
      </div>

      {/* Siri Glowing Orb / Breathing Avatar */}
      <div style={{ position: 'relative', width: '200px', height: '200px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        
        {/* Glow circles based on status */}
        <div className="orb-glow" style={{ 
          position: 'absolute', 
          inset: 0, 
          backgroundColor: status === 'listening' 
            ? 'oklch(62% 0.16 140)' // green
            : status === 'thinking'
            ? 'oklch(62% 0.16 220)' // blue
            : 'var(--color-accent)',
          animationDuration: status === 'listening' ? '1.5s' : status === 'thinking' ? '1s' : '4s'
        }} />
        
        {/* Avatar Center Image or fallback */}
        <div style={{ 
          position: 'relative', 
          width: '120px', 
          height: '120px', 
          borderRadius: '50%', 
          overflow: 'hidden', 
          border: '3px solid rgba(255,255,255,0.2)',
          backgroundColor: 'rgba(0,0,0,0.4)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center'
        }}>
          {profile?.profile_photo_url ? (
            <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <User size={48} style={{ color: 'rgba(255,255,255,0.7)' }} />
          )}
        </div>
      </div>

      {/* Transcript Text block */}
      <div style={{ width: '100%', maxWidth: '400px', textAlign: 'center', minHeight: '80px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <p style={{ fontSize: 'var(--text-xs)', color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Status: {status}
        </p>
        
        {transcript && (
          <p style={{ fontSize: 'var(--text-sm)', color: 'rgba(255,255,255,0.9)', padding: '12px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)', lineHeight: 1.4 }}>
            {transcript}
          </p>
        )}

        {replyText && status === 'speaking' && (
          <p style={{ fontSize: 'var(--text-sm)', fontStyle: 'italic', color: 'var(--color-accent)', padding: '12px 16px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.05)', marginTop: '8px' }}>
            "{replyText}"
          </p>
        )}
      </div>

      {/* Support / Unsupported warning */}
      {!isSupported && (
        <div style={{ backgroundColor: 'rgba(255,0,0,0.15)', padding: '10px 16px', borderRadius: '8px', fontSize: 'var(--text-xs)', color: '#ffb3b3', textAlign: 'center', maxWidth: '400px' }}>
          Speech recognition is not fully supported in this browser. You can still type in the Chat tab instead.
        </div>
      )}

      {/* Control Buttons */}
      <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
        
        {/* End Call Button */}
        <button 
          id="endCallButton"
          onClick={handleEndCall} 
          className="btn-premium" 
          style={{ width: '56px', height: '56px', borderRadius: '50%', padding: 0, backgroundColor: 'oklch(62% 0.18 20)' }}
          title="End Call"
        >
          <PhoneOff size={20} />
        </button>

        {/* Speak Microphone Button */}
        <button 
          id="micButton"
          onClick={startListening} 
          className="btn-premium" 
          disabled={status === 'thinking' || status === 'speaking' || !isSupported}
          style={{ 
            width: '72px', 
            height: '72px', 
            borderRadius: '50%', 
            padding: 0, 
            backgroundColor: status === 'listening' ? 'oklch(68% 0.16 140)' : 'var(--color-accent)',
            boxShadow: status === 'listening' ? '0 0 20px oklch(68% 0.16 140 / 0.5)' : 'none'
          }}
          title="Click to speak"
        >
          {status === 'listening' ? <Mic size={28} /> : <Mic size={28} />}
        </button>

      </div>

    </div>
  );
}
