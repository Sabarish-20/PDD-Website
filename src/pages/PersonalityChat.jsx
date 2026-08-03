import React, { useState, useEffect, useRef } from 'react';
import { generateAIResponse } from '../utils/geminiClient';
import { supabase } from '../utils/supabaseClient';
import { Send, Volume2, VolumeX, Image as ImageIcon, Sparkles, Paperclip, X, User } from 'lucide-react';
import { playSpeech } from '../utils/voiceClient';

const STARTERS = [
  "Tell me a comforting memory.",
  "What would you say when I’m stressed?",
  "What did you always want for our family?",
  "I miss you. Can we talk?"
];

export default function PersonalityChat({ profile, memories }) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [attachment, setAttachment] = useState(null); // { base64, mimeType, name }
  const [playingMessageId, setPlayingMessageId] = useState(null);
  
  const chatEndRef = useRef(null);
  const activeAudioRef = useRef(null);

  // Scroll to bottom when messages update
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputText.trim();
    if (!text && !attachment) return;

    setInputText('');
    
    // Add user message
    const userMessage = {
      id: Math.random().toString(),
      role: 'user',
      text,
      mediaBase64: attachment?.base64 || null,
      mediaMimeType: attachment?.mimeType || null,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setAttachment(null);
    setIsTyping(true);

    try {
      const chatHistoryForAPI = messages.map(m => ({
        role: m.role,
        text: m.text,
        mediaBase64: m.mediaBase64,
        mediaMimeType: m.mediaMimeType
      }));

      // Call Gemini API client
      const response = await generateAIResponse({
        profile,
        memories,
        history: chatHistoryForAPI,
        userInput: text,
        mediaBase64: userMessage.mediaBase64,
        mediaMimeType: userMessage.mediaMimeType
      });

      // Add AI Response
      const modelMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: response,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, modelMessage]);
    } catch (err) {
      console.error("Chat generation failed:", err);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAttachment = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setAttachment({
        base64: reader.result.split(',')[1],
        mimeType: file.type,
        name: file.name,
        preview: reader.result
      });
    };
    reader.readAsDataURL(file);
  };

  // Browser/Qwen Text-To-Speech (TTS)
  const handlePlayTTS = async (message) => {
    if (playingMessageId === message.id) {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      window.speechSynthesis.cancel();
      setPlayingMessageId(null);
      return;
    }

    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current = null;
    }
    window.speechSynthesis.cancel();

    setPlayingMessageId(message.id);

    const audio = await playSpeech(
      message.text,
      profile?.voice_id,
      profile?.gender,
      () => setPlayingMessageId(message.id),
      () => setPlayingMessageId(null),
      () => setPlayingMessageId(null)
    );

    if (audio) {
      activeAudioRef.current = audio;
    }
  };

  useEffect(() => {
    window.speechSynthesis.getVoices();
    return () => {
      if (activeAudioRef.current) {
        activeAudioRef.current.pause();
        activeAudioRef.current = null;
      }
      window.speechSynthesis.cancel();
    };
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '80vh', border: '1px solid var(--color-border)', borderRadius: '16px', overflow: 'hidden', backgroundColor: 'var(--color-paper-2)' }}>
      
      {/* Active Companion Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-paper-3)' }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--color-paper-2)', overflow: 'hidden', border: '1px solid var(--color-border)', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          {profile?.profile_photo_url ? (
            <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <User size={20} style={{ color: 'var(--color-accent)' }} />
          )}
        </div>
        <div>
          <h3 style={{ fontSize: 'var(--text-base)', fontFamily: 'var(--font-display)' }}>{profile?.full_name || "Companion"}</h3>
          <p style={{ fontSize: '10px', color: 'var(--color-accent)' }}>
            Inspired by traits: {(profile?.personality_traits || []).join(', ')}
          </p>
        </div>
      </div>

      {/* Messages Scroll View */}
      <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        
        {messages.length === 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', alignItems: 'center', justifyContent: 'center', height: '100%', textAlign: 'center', padding: '24px' }}>
            <Sparkles size={36} style={{ color: 'var(--color-accent)' }} />
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>Start a Conversation</h3>
              <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', maxWidth: '340px' }}>
                You can write anything you wish, or pick a starter below to receive comforting thoughts.
              </p>
            </div>
            
            {/* Starter Buttons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '100%', maxWidth: '360px' }}>
              {STARTERS.map(q => (
                <button 
                  key={q} 
                  type="button" 
                  className="btn-premium btn-premium-secondary" 
                  onClick={() => handleSend(q)}
                  style={{ fontSize: 'var(--text-xs)', padding: '10px 16px', borderRadius: '20px', justifyContent: 'flex-start', textAlign: 'left' }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map(m => {
          const isUser = m.role === 'user';
          return (
            <div 
              key={m.id} 
              style={{ 
                display: 'flex', 
                flexDirection: 'column',
                alignItems: isUser ? 'flex-end' : 'flex-start',
                width: '100%'
              }}
            >
              {/* Media Attachment Rendering */}
              {m.mediaBase64 && (
                <div style={{ width: '150px', height: '100px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--color-border)', marginBottom: '4px' }}>
                  <img src={`data:${m.mediaMimeType || 'image/jpeg'};base64,${m.mediaBase64}`} alt="Attachment" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}

              {/* Message Bubble */}
              <div 
                style={{ 
                  maxWidth: '75%', 
                  padding: '12px 16px', 
                  borderRadius: isUser ? '16px 16px 2px 16px' : '16px 16px 16px 2px', 
                  backgroundColor: isUser ? 'var(--color-accent)' : 'var(--color-paper-3)', 
                  color: isUser ? '#fff' : 'var(--color-ink)',
                  border: isUser ? '' : '1px solid var(--color-border)',
                  fontSize: 'var(--text-sm)',
                  lineHeight: 1.5,
                  position: 'relative'
                }}
              >
                <p>{m.text}</p>
                
                {/* Audio playback button for model replies */}
                {!isUser && (
                  <button 
                    onClick={() => handlePlayTTS(m)}
                    style={{ 
                      position: 'absolute', 
                      right: '-36px', 
                      bottom: '2px', 
                      background: 'none', 
                      border: 'none', 
                      cursor: 'pointer',
                      color: playingMessageId === m.id ? 'var(--color-accent)' : 'var(--color-ink-muted)'
                    }}
                    title="Speak text"
                  >
                    {playingMessageId === m.id ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isTyping && (
          <div style={{ display: 'flex', gap: '6px', padding: '12px 16px', borderRadius: '16px 16px 16px 2px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)', alignSelf: 'flex-start' }}>
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', animation: 'spin 1s infinite' }} />
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', animation: 'spin 1s infinite 0.2s' }} />
            <div style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', animation: 'spin 1s infinite 0.4s' }} />
          </div>
        )}

        <div ref={chatEndRef} />
      </div>

      {/* Attachment Preview Box */}
      {attachment && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 16px', backgroundColor: 'var(--color-paper-3)', borderTop: '1px solid var(--color-border)' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '6px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <img src={attachment.preview} alt="Attachment Thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink)' }}>{attachment.name}</p>
            <p style={{ fontSize: '10px', color: 'var(--color-ink-muted)' }}>Image Attachment</p>
          </div>
          <button 
            type="button" 
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)' }} 
            onClick={() => setAttachment(null)}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Input Bar */}
      <form 
        onSubmit={(e) => { e.preventDefault(); handleSend(); }} 
        style={{ display: 'flex', gap: '8px', padding: '12px', borderTop: '1px solid var(--color-border)', backgroundColor: 'var(--color-paper-3)', alignItems: 'center' }}
      >
        {/* Attachment input */}
        <label style={{ color: 'var(--color-ink-muted)', cursor: 'pointer', padding: '6px' }} title="Attach image">
          <Paperclip size={20} />
          <input type="file" accept="image/*" onChange={handleAttachment} style={{ display: 'none' }} />
        </label>

        <input 
          id="chatInput"
          type="text" 
          className="input-premium" 
          placeholder="Share your thoughts..." 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isTyping}
        />
        
        <button 
          id="chatSendButton"
          type="submit" 
          className="btn-premium" 
          disabled={(!inputText.trim() && !attachment) || isTyping}
          style={{ padding: '10px' }}
        >
          <Send size={16} />
        </button>
      </form>

    </div>
  );
}
