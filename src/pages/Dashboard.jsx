import React, { useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, MessageSquare, PhoneCall, BookOpen, Library, Calendar, Star, Quote, Play, Film, Volume2 } from 'lucide-react';

export default function Dashboard({ profile, memories, setMemories, setActiveTab }) {
  const [memoryOfTheDay, setMemoryOfTheDay] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchMemories();
  }, [profile]);

  const fetchMemories = async () => {
    if (!profile) return;
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('user_id', profile.user_id)
        .order('memory_date', { ascending: false });

      if (error) throw error;

      if (data) {
        setMemories(data);
        if (data.length > 0) {
          // Select Memory of the Day deterministically based on today's calendar day
          const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
          const index = dayOfYear % data.length;
          setMemoryOfTheDay(data[index]);
        }
      }
    } catch (err) {
      console.error("Error fetching dashboard memories:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Welcome Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>
            hello, {profile?.full_name ? `${profile.full_name}’s space` : 'friend'}
          </h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', marginTop: '4px' }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Featured Memorial Card */}
      {profile && (
        <div className="card-tactile" style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '20px' }}>
          <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--color-paper-3)', overflow: 'hidden', border: '1px solid var(--color-border)', flexShrink: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            {profile.profile_photo_url ? (
              <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Heart size={28} style={{ color: 'var(--color-accent)' }} />
            )}
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 600 }}>{profile.full_name}</h3>
            <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '2px' }}>
              Relationship: {profile.relationship} {profile.gender ? `• Gender: ${profile.gender}` : ''}
            </p>
            {profile.always_said && (
              <p style={{ fontStyle: 'italic', fontSize: 'var(--text-sm)', color: 'var(--color-accent)', marginTop: '8px' }}>
                "Always said: {profile.always_said}"
              </p>
            )}
          </div>
          <button className="btn-premium btn-premium-secondary" style={{ padding: '8px 16px', fontSize: 'var(--text-xs)' }} onClick={() => setActiveTab('settings')}>
            Edit Profile
          </button>
        </div>
      )}

      {/* Quick Action Navigation Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        
        <div className="card-tactile" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }} onClick={() => setActiveTab('chat')}>
          <div style={{ color: 'oklch(62% 0.16 290)' }}>
            <MessageSquare size={28} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)' }}>Chat Companion</h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: 1.4 }}>
            Chat with a simulated AI personality designed around their traits and favorite topics.
          </p>
        </div>

        <div className="card-tactile" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }} onClick={() => setActiveTab('voice')}>
          <div style={{ color: 'oklch(62% 0.16 350)' }}>
            <PhoneCall size={28} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)' }}>Voice Call</h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: 1.4 }}>
            Simulate a warm real-time audio phone conversation speaking back and forth.
          </p>
        </div>

        <div className="card-tactile" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }} onClick={() => setActiveTab('journal')}>
          <div style={{ color: 'oklch(70% 0.15 60)' }}>
            <BookOpen size={28} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)' }}>Grief Journal</h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: 1.4 }}>
            Write daily reflections, complete emotional logs, and review summaries of your progress.
          </p>
        </div>

        <div className="card-tactile" style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '12px' }} onClick={() => setActiveTab('vault')}>
          <div style={{ color: 'oklch(65% 0.14 180)' }}>
            <Library size={28} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)' }}>Memory Vault</h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: 1.4 }}>
            Save and catalog photos, videos, voice recordings, and stories tagging them with emotions.
          </p>
        </div>

      </div>

      {/* Memory of the Day */}
      <div style={{ marginTop: '12px' }}>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Star size={20} fill="var(--color-accent)" color="var(--color-accent)" /> Memory of the Day
        </h2>

        {isLoading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: 'var(--color-ink-muted)' }}>Loading memories...</div>
        ) : memoryOfTheDay ? (
          <div className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {memoryOfTheDay.type}
              </span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                {formatDate(memoryOfTheDay.memory_date)} • Tagged {memoryOfTheDay.emotion}
              </span>
            </div>

            {/* Media Rendering */}
            {memoryOfTheDay.type === 'Photo' && memoryOfTheDay.content && (
              <div style={{ width: '100%', maxHeight: '300px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                <img src={memoryOfTheDay.content} alt={memoryOfTheDay.title} style={{ width: '100%', height: '100%', objectFit: 'contain', maxHeight: '300px' }} />
              </div>
            )}

            {memoryOfTheDay.type === 'Video' && (
              <div style={{ position: 'relative', width: '100%', height: '180px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', display: 'flex', justifyContent: 'center', alignItems: 'center', border: '1px solid var(--color-border)' }}>
                <Film size={40} style={{ color: 'var(--color-accent)' }} />
                <div style={{ position: 'absolute', width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', cursor: 'pointer' }}>
                  <Play size={20} style={{ marginLeft: '4px' }} />
                </div>
              </div>
            )}

            {memoryOfTheDay.type === 'Voice Note' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)' }}>
                <Volume2 size={24} style={{ color: 'var(--color-accent)' }} />
                <div style={{ flex: 1, height: '4px', backgroundColor: 'var(--color-border)', borderRadius: '2px', position: 'relative' }}>
                  <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '40%', backgroundColor: 'var(--color-accent)', borderRadius: '2px' }} />
                </div>
                <button className="btn-premium" style={{ padding: '6px 12px', fontSize: 'var(--text-xs)' }}>
                  Listen
                </button>
              </div>
            )}

            {memoryOfTheDay.type === 'Written Story' && (
              <div style={{ padding: '20px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)', borderLeft: '4px solid var(--color-accent)' }}>
                <Quote size={24} style={{ color: 'var(--color-accent-tint)', marginBottom: '8px' }} />
                <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 'var(--text-base)', lineHeight: 1.6 }}>
                  "{memoryOfTheDay.content}"
                </p>
              </div>
            )}

            <div>
              <h4 style={{ fontSize: 'var(--text-lg)', fontWeight: 600, fontFamily: 'var(--font-display)' }}>{memoryOfTheDay.title}</h4>
            </div>

          </div>
        ) : (
          <div className="card-tactile" style={{ textAlign: 'center', padding: '40px' }}>
            <p style={{ color: 'var(--color-ink-muted)', marginBottom: '16px' }}>Your memory vault is currently empty.</p>
            <button className="btn-premium" onClick={() => setActiveTab('vault')}>
              Add Your First Memory
            </button>
          </div>
        )}
      </div>

    </div>
  );
}
