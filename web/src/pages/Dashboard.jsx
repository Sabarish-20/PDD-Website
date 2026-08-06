import React, { useEffect, useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, MessageSquare, PhoneCall, BookOpen, Library, Star, Quote, Play, Film, Volume2, Plus } from 'lucide-react';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px', width: '100%' }}>
      {/* Welcome Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', textTransform: 'lowercase', margin: 0 }}>
            hello, {profile?.full_name ? `${profile.full_name}’s space` : 'friend'}
          </h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '4px', margin: 0 }}>
            {new Date().toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </div>
      </div>

      {/* Featured Profile Card */}
      {profile ? (
        <div className="card-tactile" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '24px', flexWrap: 'wrap', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px', flex: '1 1 300px' }}>
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', overflow: 'hidden', backgroundColor: 'var(--color-paper-3)', border: '2px solid var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {profile.profile_photo_url ? (
                <img src={profile.profile_photo_url} alt={profile.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <Heart size={28} style={{ color: 'var(--color-accent)' }} fill="currentColor" />
              )}
            </div>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-xl)', color: 'var(--color-ink)', margin: 0 }}>
                {profile.full_name}
              </h2>
              <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '2px', margin: 0 }}>
                Relationship: <strong>{profile.relationship}</strong> {profile.gender ? `• Gender: ${profile.gender}` : ''}
              </p>
              {profile.always_said ? (
                <p style={{ fontStyle: 'italic', fontSize: 'var(--text-sm)', color: 'var(--color-accent)', marginTop: '6px', margin: 0 }}>
                  "{profile.always_said}"
                </p>
              ) : null}
            </div>
          </div>

          <button className="btn-premium-secondary" onClick={() => setActiveTab('settings')} style={{ fontSize: 'var(--text-xs)', padding: '8px 18px' }}>
            Edit Profile
          </button>
        </div>
      ) : null}

      {/* Grid of Quick Actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        
        {/* Chat Companion */}
        <div className="card-tactile" onClick={() => setActiveTab('chat')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(156, 77, 204, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9C4DCC', marginBottom: '14px' }}>
            <MessageSquare size={24} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '6px' }}>
            Chat Companion
          </h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: '1.5', margin: 0 }}>
            Chat with a simulated AI personality designed around their traits and memories.
          </p>
        </div>

        {/* Voice Call */}
        <div className="card-tactile" onClick={() => setActiveTab('voice')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(232, 94, 158, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#E85E9E', marginBottom: '14px' }}>
            <PhoneCall size={24} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '6px' }}>
            Voice Call
          </h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: '1.5', margin: 0 }}>
            Simulate a warm real-time audio phone conversation speaking back and forth.
          </p>
        </div>

        {/* Grief Journal */}
        <div className="card-tactile" onClick={() => setActiveTab('journal')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(221, 168, 58, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DDA83A', marginBottom: '14px' }}>
            <BookOpen size={24} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '6px' }}>
            Grief Journal
          </h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: '1.5', margin: 0 }}>
            Write daily reflections, complete emotional logs, and review summaries of your progress.
          </p>
        </div>

        {/* Memory Vault */}
        <div className="card-tactile" onClick={() => setActiveTab('vault')} style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: 'rgba(54, 163, 166, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#36A3A6', marginBottom: '14px' }}>
            <Library size={24} />
          </div>
          <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '6px' }}>
            Memory Vault
          </h3>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: '1.5', margin: 0 }}>
            Save and catalog photos, videos, voice recordings, and stories tagging them with emotions.
          </p>
        </div>

      </div>

      {/* Memory of the Day Section */}
      <div style={{ marginTop: '12px' }}>
        <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Star size={20} style={{ color: 'var(--color-accent)' }} fill="currentColor" /> Memory of the Day
        </h3>

        {isLoading ? (
          <div className="card-tactile" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-ink-muted)' }}>
            Loading memory...
          </div>
        ) : memoryOfTheDay ? (
          <div className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {memoryOfTheDay.type}
              </span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                {formatDate(memoryOfTheDay.memory_date)} • Tagged {memoryOfTheDay.emotion}
              </span>
            </div>

            {memoryOfTheDay.type === 'Photo' && memoryOfTheDay.content ? (
              <div style={{ width: '100%', maxHeight: '320px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                <img src={memoryOfTheDay.content} alt={memoryOfTheDay.title} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              </div>
            ) : null}

            {memoryOfTheDay.type === 'Video' ? (
              <div style={{ position: 'relative', width: '100%', height: '200px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--color-border)' }}>
                <Film size={44} style={{ color: 'var(--color-accent)', opacity: 0.8 }} />
                <div style={{ position: 'absolute', width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', boxShadow: '0 4px 12px var(--color-shadow)' }}>
                  <Play size={20} fill="currentColor" style={{ marginLeft: '2px' }} />
                </div>
              </div>
            ) : null}

            {memoryOfTheDay.type === 'Voice Note' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)' }}>
                <Volume2 size={24} style={{ color: 'var(--color-accent)' }} />
                <div style={{ flex: 1, height: '6px', backgroundColor: 'var(--color-border)', borderRadius: '3px', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ width: '45%', height: '100%', backgroundColor: 'var(--color-accent)', borderRadius: '3px' }} />
                </div>
                <button className="btn-premium" onClick={() => setActiveTab('vault')} style={{ padding: '6px 14px', fontSize: 'var(--text-xs)' }}>
                  Listen
                </button>
              </div>
            ) : null}

            {memoryOfTheDay.type === 'Written Story' ? (
              <div style={{ padding: '20px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)', borderLeft: '4px solid var(--color-accent)' }}>
                <Quote size={20} style={{ color: 'var(--color-accent)', marginBottom: '8px' }} />
                <p style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', fontSize: 'var(--text-base)', lineHeight: '1.6', color: 'var(--color-ink)', margin: 0 }}>
                  "{memoryOfTheDay.content}"
                </p>
              </div>
            ) : null}

            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
              {memoryOfTheDay.title}
            </h4>
          </div>
        ) : (
          <div className="card-tactile" style={{ padding: '40px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', margin: 0 }}>
              Your memory vault is currently empty.
            </p>
            <button className="btn-premium" onClick={() => setActiveTab('vault')}>
              <Plus size={16} />
              <span>Add Your First Memory</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
