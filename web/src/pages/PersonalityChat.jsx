import React, { useState, useEffect, useRef } from 'react';
import { generateAIResponse } from '../utils/geminiClient';
import { Send, Volume2, VolumeX, Sparkles, Paperclip, X, User } from 'lucide-react';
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
  const [attachment, setAttachment] = useState(null);
  const [playingMessageId, setPlayingMessageId] = useState(null);
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (textToSend) => {
    const text = textToSend || inputText.trim();
    if (!text && !attachment) return;

    setInputText('');
    
    const userMessage = {
      id: Math.random().toString(),
      role: 'user',
      text,
      mediaBase64: attachment?.base64 || null,
      mediaUri: attachment?.uri || null,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMessage]);
    setAttachment(null);
    setIsTyping(true);

    try {
      const chatHistoryForAPI = messages.map(m => ({
        role: m.role,
        text: m.text,
      }));

      const aiReplyText = await generateAIResponse({
        profile,
        memories: memories || [],
        history: chatHistoryForAPI,
        userInput: text,
        mediaBase64: userMessage.mediaBase64,
        mediaMimeType: userMessage.mediaMimeType
      });

      const aiMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: aiReplyText,
        timestamp: Date.now()
      };

      setMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      console.error("Chat error:", err);
      setMessages(prev => [
        ...prev,
        {
          id: Math.random().toString(),
          role: 'model',
          text: "I'm right here with you in spirit. Let's take a peaceful moment together.",
          timestamp: Date.now()
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAttachment = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAttachment({
          base64: reader.result,
          uri: reader.result,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAudioPlayback = async (msgId, text) => {
    if (playingMessageId === msgId) {
      setPlayingMessageId(null);
    } else {
      setPlayingMessageId(msgId);
      await playSpeech(text, profile?.voice_id, profile?.gender);
    }
  };

  return (
    <div className="card-tactile" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 160px)', minHeight: '500px', padding: '0', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px 24px', borderBottom: '1px solid var(--color-border)', backgroundColor: 'var(--color-paper-2)' }}>
        <div style={{ width: '42px', height: '42px', borderRadius: '50%', overflow: 'hidden', border: '2px solid var(--color-accent)', backgroundColor: 'var(--color-paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {profile?.profile_photo_url ? (
            <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <User size={20} style={{ color: 'var(--color-accent)' }} />
          )}
        </div>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            {profile?.full_name || 'AI Companion'}
          </h3>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', margin: 0 }}>
            Comfort companion based on their memory profile
          </p>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {messages.length === 0 ? (
          <div style={{ margin: 'auto', textAlign: 'center', maxWidth: '440px', padding: '24px' }}>
            <Sparkles size={32} style={{ color: 'var(--color-accent)', marginBottom: '12px' }} />
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '8px' }}>
              Begin a Peaceful Conversation
            </h4>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginBottom: '20px' }}>
              Select a starter question below or type your heart out.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {STARTERS.map((starter, i) => (
                <button
                  key={i}
                  className="btn-premium-secondary"
                  onClick={() => handleSend(starter)}
                  style={{ textAlign: 'left', padding: '10px 14px', fontSize: 'var(--text-xs)' }}
                >
                  "{starter}"
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isUser ? 'flex-end' : 'flex-start' }}>
                <div
                  style={{
                    maxWidth: '80%',
                    padding: '14px 18px',
                    borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                    backgroundColor: isUser ? 'var(--color-accent)' : 'var(--color-paper-3)',
                    color: isUser ? '#ffffff' : 'var(--color-ink)',
                    boxShadow: '0 2px 8px var(--color-shadow)',
                    wordBreak: 'break-word'
                  }}
                >
                  {msg.mediaUri && (
                    <img src={msg.mediaUri} alt="attachment" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '8px', marginBottom: '8px' }} />
                  )}
                  <p style={{ margin: 0, fontSize: 'var(--text-sm)', lineHeight: '1.5' }}>{msg.text}</p>
                </div>
                {!isUser && (
                  <button
                    onClick={() => handleAudioPlayback(msg.id, msg.text)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)', display: 'flex', alignItems: 'center', gap: '4px', fontSize: 'var(--text-xs)', marginTop: '4px', padding: '2px 4px' }}
                  >
                    {playingMessageId === msg.id ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    <span>{playingMessageId === msg.id ? "Stop" : "Listen"}</span>
                  </button>
                )}
              </div>
            );
          })
        )}

        {isTyping && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)' }}>
            <Sparkles size={16} className="orb-glow" />
            <span>Reflecting...</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Preview */}
      {attachment && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 24px', backgroundColor: 'var(--color-paper-3)', borderTop: '1px solid var(--color-border)' }}>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink)' }}>Attached: {attachment.name}</span>
          <button onClick={() => setAttachment(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)' }}>
            <X size={14} />
          </button>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={(e) => { e.preventDefault(); handleSend(); }} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '16px 24px', borderTop: '1px solid var(--color-border)', backgroundColor: 'var(--color-paper-2)' }}>
        <label style={{ cursor: 'pointer', color: 'var(--color-ink-muted)', padding: '6px' }}>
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
          style={{ flex: 1 }}
        />

        <button
          id="chatSendButton"
          type="submit"
          className="btn-premium"
          disabled={(!inputText.trim() && !attachment) || isTyping}
          style={{ padding: '10px 16px' }}
        >
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
