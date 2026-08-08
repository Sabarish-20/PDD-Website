import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { BookOpen, Calendar, Trash2, Heart, Award, Send } from 'lucide-react';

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
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split('T')[0]);
  const [isLoading, setIsLoading] = useState(false);

  const dayOfYear = Math.floor((new Date() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const todayPrompt = PROMPTS[dayOfYear % PROMPTS.length];

  useEffect(() => {
    fetchJournalEntries();

    if (!user) return;

    const channel = supabase
      .channel('journal-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'journal_entries', filter: `profile_id=eq.${profile.id}` },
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
  }, [user, profile]);

  const fetchJournalEntries = async () => {
    if (!user || !profile) return;
    try {
      const { data, error } = await supabase
        .from('journal_entries')
        .select('*')
        .eq('profile_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEntries(data || []);
    } catch (err) {
      console.error("Journal fetch error:", err);
    }
  };

  const handleSaveEntry = async (e) => {
    if (e) e.preventDefault();
    if (!entryText.trim() || !user || !profile) return;

    setIsLoading(true);
    try {
      const newEntry = {
        user_id: user.id,
        profile_id: profile.id,
        content: entryText.trim(),
        mood,
        prompt: todayPrompt,
        created_at: new Date(entryDate).toISOString(),
      };

      const { data, error } = await supabase
        .from('journal_entries')
        .insert([newEntry])
        .select()
        .single();

      if (error) throw error;

      setEntries([data, ...entries]);
      setEntryText('');
      setMood(2);
    } catch (err) {
      console.error("Save journal entry error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      const { error } = await supabase
        .from('journal_entries')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setEntries(entries.filter(e => e.id !== id));
    } catch (err) {
      console.error("Delete journal entry error:", err);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', margin: 0 }}>
          Daily Reflection & Grief Journal
        </h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '4px', margin: 0 }}>
          Write down your thoughts, preserve emotional milestones, and process your journey.
        </p>
      </div>

      {/* Prompt Card */}
      <div className="card-tactile" style={{ borderLeft: '4px solid var(--color-accent)', padding: '20px 24px' }}>
        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Today's Reflection Prompt
        </span>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', color: 'var(--color-ink)', marginTop: '6px', margin: 0 }}>
          "{todayPrompt}"
        </h3>
      </div>

      {/* Write New Entry */}
      <form onSubmit={handleSaveEntry} className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '24px' }}>
        <textarea
          id="journalEntryTextarea"
          className="input-premium"
          rows={4}
          placeholder="Write your journal entry..."
          value={entryText}
          onChange={(e) => setEntryText(e.target.value)}
          disabled={isLoading}
          style={{ resize: 'vertical' }}
        />

        {/* Date Selector */}
        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '8px' }}>
            Date of Entry
          </label>
          <input
            type="date"
            className="input-premium"
            value={entryDate}
            onChange={(e) => setEntryDate(e.target.value)}
            disabled={isLoading}
            style={{ padding: '8px 12px', fontSize: 'var(--text-sm)' }}
          />
        </div>

        {/* Mood Selector */}
        <div>
          <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '8px' }}>
            How are you feeling today?
          </label>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {MOODS.map(m => (
              <button
                type="button"
                key={m.val}
                onClick={() => setMood(m.val)}
                className={`btn-premium-secondary ${mood === m.val ? 'is-active' : ''}`}
                style={{
                  backgroundColor: mood === m.val ? 'var(--color-accent-tint)' : 'var(--color-paper-2)',
                  borderColor: mood === m.val ? 'var(--color-accent)' : 'var(--color-border)',
                  color: mood === m.val ? 'var(--color-accent)' : 'var(--color-ink)',
                  padding: '6px 14px',
                  fontSize: 'var(--text-xs)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <span>{m.face}</span>
                <span>{m.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          id="journalSaveButton"
          type="submit"
          className="btn-premium"
          disabled={!entryText.trim() || isLoading}
          style={{ alignSelf: 'flex-end', padding: '10px 24px' }}
        >
          <Send size={16} />
          <span>Save Journal Entry</span>
        </button>
      </form>

      {/* Journal History */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
          Reflection History ({entries.length})
        </h3>

        {entries.length === 0 ? (
          <div className="card-tactile" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-ink-muted)' }}>
            No journal entries recorded yet. Write your first reflection above.
          </div>
        ) : (
          entries.map(item => {
            const moodObj = MOODS.find(m => m.val === item.mood) || MOODS[2];
            return (
              <div key={item.id} className="card-tactile" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '18px' }}>{moodObj.face}</span>
                    <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)' }}>{moodObj.label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                      {new Date(item.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                    <button
                      onClick={() => handleDeleteEntry(item.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)', opacity: 0.8 }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {item.prompt && (
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-accent)', fontStyle: 'italic', margin: 0 }}>
                    Prompt: "{item.prompt}"
                  </p>
                )}

                <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink)', lineHeight: '1.6', margin: 0, whiteSpace: 'pre-wrap' }}>
                  {item.content}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
