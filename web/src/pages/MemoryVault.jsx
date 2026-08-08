import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Plus, Image as ImageIcon, Video, Volume2, BookOpen, Heart, X, Upload, Trash2 } from 'lucide-react';

const EMOTIONS = ["Happy", "Funny", "Proud", "Bittersweet", "Peaceful"];
const TYPES = ["Photo", "Voice Note", "Video", "Written Story"];

export default function MemoryVault({ token, user, profile, memories, setMemories }) {
  const [filterType, setFilterType] = useState('All');
  const [filterEmotion, setFilterEmotion] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [type, setType] = useState('Photo');
  const [title, setTitle] = useState('');
  const [emotion, setEmotion] = useState('Peaceful');
  const [memoryDate, setMemoryDate] = useState('');
  const [contentFile, setContentFile] = useState('');
  const [fileName, setFileName] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchMemories();

    if (!user) return;

    const channel = supabase
      .channel('memories-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memories', filter: `profile_id=eq.${profile.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setMemories(prev => {
              if (prev.some(m => m.id === payload.new.id)) return prev;
              return [payload.new, ...prev];
            });
          } else if (payload.eventType === 'DELETE') {
            setMemories(prev => prev.filter(m => m.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setMemories(prev => prev.map(m => m.id === payload.new.id ? payload.new : m));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, profile]);

  const fetchMemories = async () => {
    if (!user || !profile) return;
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('profile_id', profile.id)
        .order('memory_date', { ascending: false });

      if (error) throw error;
      setMemories(data || []);
    } catch (err) {
      console.error("Fetch memories error:", err);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setContentFile(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddMemory = async (e) => {
    if (e) e.preventDefault();
    if (!title.trim() || !user || !profile) return;

    setIsLoading(true);
    try {
      const newMemory = {
        user_id: user.id,
        profile_id: profile.id,
        title: title.trim(),
        type,
        emotion,
        memory_date: memoryDate || new Date().toISOString().split('T')[0],
        content: type === 'Written Story' ? storyContent.trim() : contentFile,
      };

      const { data, error } = await supabase
        .from('memories')
        .insert([newMemory])
        .select()
        .single();

      if (error) throw error;

      setMemories([data, ...memories]);
      setShowAddModal(false);
      // Reset form
      setTitle('');
      setContentFile('');
      setFileName('');
      setStoryContent('');
    } catch (err) {
      console.error("Add memory error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteMemory = async (id) => {
    try {
      const { error } = await supabase
        .from('memories')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setMemories(memories.filter(m => m.id !== id));
    } catch (err) {
      console.error("Delete memory error:", err);
    }
  };

  const filteredMemories = memories.filter(m => {
    const matchesType = filterType === 'All' || m.type === filterType;
    const matchesEmotion = filterEmotion === 'All' || m.emotion === filterEmotion;
    return matchesType && matchesEmotion;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header & Add Button */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', margin: 0 }}>
            Memory Vault
          </h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '4px', margin: 0 }}>
            Preserve photos, voice notes, video clips, and written stories.
          </p>
        </div>
        <button id="vaultAddMemoryButton" className="btn-premium" onClick={() => setShowAddModal(true)} style={{ padding: '10px 18px' }}>
          <Plus size={16} />
          <span>Add Memory</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
        <span style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginRight: '4px' }}>Filter:</span>
        {['All', ...TYPES].map(t => (
          <button
            key={t}
            onClick={() => setFilterType(t)}
            className={`btn-premium-secondary ${filterType === t ? 'is-active' : ''}`}
            style={{
              backgroundColor: filterType === t ? 'var(--color-accent)' : 'var(--color-paper-2)',
              color: filterType === t ? '#fff' : 'var(--color-ink)',
              padding: '6px 14px',
              fontSize: 'var(--text-xs)'
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Grid of Memories */}
      {filteredMemories.length === 0 ? (
        <div className="card-tactile" style={{ textAlign: 'center', padding: '48px 24px', color: 'var(--color-ink-muted)' }}>
          <p style={{ fontSize: 'var(--text-sm)', margin: 0 }}>No memories match your filter criteria.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
          {filteredMemories.map(m => (
            <div key={m.id} className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '20px', position: 'relative' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 'var(--text-xs)', fontWeight: 700, color: 'var(--color-accent)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  {m.type}
                </span>
                <button onClick={() => handleDeleteMemory(m.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)', opacity: 0.8 }}>
                  <Trash2 size={16} />
                </button>
              </div>

              {/* Media Content */}
              {m.type === 'Photo' && m.content && (
                <div style={{ width: '100%', height: '180px', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                  <img src={m.content} alt={m.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}

              {m.type === 'Voice Note' && m.content && (
                <audio controls src={m.content} style={{ width: '100%', marginTop: '8px' }} />
              )}

              {m.type === 'Written Story' && (
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink)', fontStyle: 'italic', lineHeight: '1.5', margin: 0, padding: '12px', borderRadius: '8px', backgroundColor: 'var(--color-paper-3)', borderLeft: '3px solid var(--color-accent)' }}>
                  "{m.content}"
                </p>
              )}

              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
                {m.title}
              </h4>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginTop: 'auto' }}>
                <span>{m.memory_date}</span>
                <span style={{ padding: '2px 8px', borderRadius: '12px', backgroundColor: 'var(--color-paper-3)' }}>{m.emotion}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Memory Modal Overlay */}
      {showAddModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div className="card-tactile" style={{ maxWidth: '520px', width: '100%', padding: '28px', backgroundColor: 'var(--color-paper-2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
                Add New Memory
              </h3>
              <button onClick={() => setShowAddModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAddMemory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Type Select */}
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                  Memory Type
                </label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {TYPES.map(t => (
                    <button
                      type="button"
                      key={t}
                      onClick={() => setType(t)}
                      className={`btn-premium-secondary ${type === t ? 'is-active' : ''}`}
                      style={{
                        backgroundColor: type === t ? 'var(--color-accent)' : 'var(--color-paper-3)',
                        color: type === t ? '#fff' : 'var(--color-ink)',
                        padding: '6px 12px',
                        fontSize: 'var(--text-xs)'
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title */}
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                  Memory Title *
                </label>
                <input
                  id="vaultMemoryTitleInput"
                  type="text"
                  className="input-premium"
                  placeholder="e.g. Summer trip to the lake"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              {/* Memory Date */}
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                  Memory Date
                </label>
                <input
                  type="date"
                  className="input-premium"
                  value={memoryDate}
                  onChange={(e) => setMemoryDate(e.target.value)}
                />
              </div>

              {/* Content / Upload */}
              {type === 'Written Story' ? (
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                    Story Content
                  </label>
                  <textarea
                    className="input-premium"
                    rows={4}
                    placeholder="Write down the memory story..."
                    value={storyContent}
                    onChange={(e) => setStoryContent(e.target.value)}
                    style={{ resize: 'vertical' }}
                  />
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                    Upload {type} File
                  </label>
                  <label className="btn-premium-secondary" style={{ cursor: 'pointer', display: 'inline-flex', padding: '8px 16px', fontSize: 'var(--text-xs)' }}>
                    <Upload size={16} style={{ marginRight: '6px' }} />
                    <span>Select File</span>
                    <input type="file" accept={type === 'Photo' ? 'image/*' : type === 'Voice Note' ? 'audio/*' : 'video/*'} onChange={handleFileUpload} style={{ display: 'none' }} />
                  </label>
                  {fileName && <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginLeft: '8px' }}>{fileName}</span>}
                </div>
              )}

              {/* Emotion Tag */}
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
                  Emotion Tag
                </label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {EMOTIONS.map(e => (
                    <button
                      type="button"
                      key={e}
                      onClick={() => setEmotion(e)}
                      className="btn-premium-secondary"
                      style={{
                        backgroundColor: emotion === e ? 'var(--color-accent-tint)' : 'var(--color-paper-3)',
                        color: emotion === e ? 'var(--color-accent)' : 'var(--color-ink)',
                        borderColor: emotion === e ? 'var(--color-accent)' : 'var(--color-border)',
                        padding: '4px 10px',
                        fontSize: 'var(--text-xs)'
                      }}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="button" className="btn-premium-secondary" onClick={() => setShowAddModal(false)} style={{ flex: 1 }}>
                  Cancel
                </button>
                <button id="vaultSaveMemoryButton" type="submit" className="btn-premium" disabled={isLoading || !title.trim()} style={{ flex: 1 }}>
                  {isLoading ? "Saving..." : "Save Memory"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
