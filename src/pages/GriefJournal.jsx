import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { BookOpen, Smile, Calendar, Trash2, Heart, Award } from 'lucide-react';

const MOODS = [
  { val: 0, face: "😢", label: "Very Sad" },
  { val: 1, face: "🙁", label: "Sad" },
  { val: 2, face: "😐", label: "Neutral" },
  { val: 3, face: "🙂", label: "Good" },
  { val: 4, face: "😄", label: "Very Good" }
];

const PROMPTS = [
  "What’s something they taught you?",
  "Describe a memory where you laughed together.",
  "What did they always want for our family?",
  "What do you miss most about them today?",
  "What was their favorite song or movie, and why did they love it?",
  "Write down a piece of advice they gave that still helps you."
];

export default function GriefJournal({ token, user, profile }) {
  const [entries, setEntries] = useState([]);
  const [entryText, setEntryText] = useState('');
  const [mood, setMood] = useState(2);
  const [isLoading, setIsLoading] = useState(false);

  // Select a deterministic daily prompt
  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const todayPrompt = PROMPTS[dayOfYear % PROMPTS.length];

  useEffect(() => {
    fetchJournalEntries();

    if (!user) return;

    // Subscribe to real-time additions/deletions on the journal_entries table
    const channel = supabase
      .channel('journal-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'journal_entries', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setEntries(prev => {
              if (prev.some(e => e.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            setEntries(prev => prev.filter(e => e.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setEntries(prev => prev.map(e => e.id === payload.new.id ? payload.new : e));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchJournalEntries = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      if (error) throw error;
      if (data) setEntries(data);
    } catch (err) {
      console.error("Error fetching journal entries:", err);
    }
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    const trimmed = entryText.trim();
    if (!trimmed) return;

    setIsLoading(true);

    const now = new Date();
    const entryData = {
      user_id: user.id,
      date: now.toISOString().split('T')[0],
      mood,
      preview: todayPrompt,
      text: trimmed,
      timestamp: Date.now()
    };

    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .insert([entryData])
        .select()
        .single();

      if (error) throw error;

      setEntries([data, ...entries]);
      setEntryText('');
      setMood(2);
    } catch (err) {
      console.error("Error saving journal entry:", err);
      alert(err.message || "Failed to save journal entry.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    if (!confirm("Are you sure you want to delete this entry?")) return;
    try {
      const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', id);
      if (error) throw error;
      setEntries(entries.filter(e => e.id !== id));
    } catch (err) {
      console.error("Delete journal error:", err);
    }
  };

  // Build weekly calendar dots
  const getWeeklyCalendar = () => {
    const days = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(today.getDate() - i);
      const dateStr = day.toISOString().split('T')[0];
      const entry = entries.find(e => e.date === dateStr);
      days.push({
        weekday: day.toLocaleDateString(undefined, { weekday: 'narrow' }),
        date: dateStr,
        mood: entry ? entry.mood : null
      });
    }
    return days;
  };

  const getMoodColor = (m) => {
    if (m === null) return 'var(--color-paper-3)';
    switch (m) {
      case 0: return 'oklch(50% 0.14 260)'; // Blue-indigo
      case 1: return 'oklch(60% 0.12 220)'; // Soft blue
      case 2: return 'oklch(60% 0.02 60)';  // Gray
      case 3: return 'oklch(74% 0.15 65)';  // Orange
      case 4: return 'oklch(68% 0.16 140)'; // Green
      default: return 'var(--color-paper-3)';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>Grief Journal</h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>Write reflections and capture your emotional waves</p>
      </div>

      {/* Week Calendar Strip */}
      <div>
        <h3 style={{ fontSize: 'var(--text-sm)', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Calendar size={16} /> This Week
        </h3>
        <div style={{ display: 'flex', justifyContent: 'space-around', backgroundColor: 'var(--color-paper-2)', padding: '16px', borderRadius: '16px', border: '1px solid var(--color-border)' }}>
          {getWeeklyCalendar().map((day, idx) => (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{day.weekday}</span>
              <div style={{ width: '12px', height: '12px', borderRadius: '50%', backgroundColor: getMoodColor(day.mood) }} />
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
        
        {/* Editor Form */}
        <div className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Today's Prompt</h3>
            <p style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontStyle: 'italic', color: 'var(--color-accent)' }}>
              " {todayPrompt} "
            </p>
          </div>

          <form onSubmit={handleSaveEntry} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>Your Entry</label>
              <textarea 
                id="journalEditor"
                className="input-premium"
                rows={5}
                placeholder="Write down your thoughts and recollections..."
                value={entryText}
                onChange={(e) => setEntryText(e.target.value)}
                required
                disabled={isLoading}
              />
            </div>

            {/* Mood selector */}
            <div>
              <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '8px' }}>How is your mood today?</label>
              <div style={{ display: 'flex', gap: '12px' }}>
                {MOODS.map(m => (
                  <button 
                    key={m.val}
                    type="button"
                    onClick={() => setMood(m.val)}
                    className="btn-premium btn-premium-secondary"
                    style={{ 
                      flex: 1, 
                      padding: '8px 0', 
                      borderRadius: '12px', 
                      fontSize: 'var(--text-xl)', 
                      backgroundColor: mood === m.val ? 'var(--color-accent-tint)' : '', 
                      borderColor: mood === m.val ? 'var(--color-accent)' : ''
                    }}
                    title={m.label}
                  >
                    {m.face}
                  </button>
                ))}
              </div>
            </div>

            <button 
              id="journalSaveButton"
              type="submit" 
              className={`btn-premium ${isLoading ? 'is-loading' : ''}`}
              disabled={!entryText.trim() || isLoading}
            >
              Save Entry
            </button>
          </form>
        </div>

        {/* Weekly Summary overview */}
        {entries.length > 0 && (
          <div className="card-tactile" style={{ borderLeft: '4px solid var(--color-success)', display: 'flex', gap: '16px', alignItems: 'center' }}>
            <Award size={32} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
            <div>
              <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>Weekly Reflection Insight</h3>
              <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', marginTop: '4px', lineHeight: 1.4 }}>
                You have recorded {entries.length} reflection entries. Consistently capturing memories helps organize feelings and preserve relationships. Great job honoring {profile?.full_name || 'your loved one'}.
              </p>
            </div>
          </div>
        )}

        {/* Past entries list */}
        {entries.length > 0 && (
          <div>
            <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BookOpen size={20} /> Past Reflections
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {entries.map(e => (
                <div key={e.id} className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)' }}>
                      {new Date(e.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <span style={{ fontSize: 'var(--text-lg)' }} title={MOODS[e.mood]?.label}>
                        {MOODS[e.mood]?.face}
                      </span>
                      <button 
                        onClick={() => handleDeleteEntry(e.id)} 
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)' }}
                        title="Delete Entry"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                  <p style={{ color: 'var(--color-accent)', fontSize: 'var(--text-xs)', fontStyle: 'italic' }}>
                    Prompt: "{e.preview}"
                  </p>
                  <p style={{ fontSize: 'var(--text-sm)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{e.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

    </div>
  );
}
