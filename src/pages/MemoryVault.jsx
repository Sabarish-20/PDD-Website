import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Plus, Image as ImageIcon, Video, Volume2, BookOpen, Heart, X, Upload } from 'lucide-react';

const EMOTIONS = ["Happy", "Funny", "Proud", "Bittersweet", "Peaceful"];
const TYPES = ["Photo", "Voice Note", "Video", "Written Story"];

export default function MemoryVault({ token, user, memories, setMemories }) {
  const [filterType, setFilterType] = useState('All');
  const [filterEmotion, setFilterEmotion] = useState('All');
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [type, setType] = useState('Photo');
  const [title, setTitle] = useState('');
  const [emotion, setEmotion] = useState('Peaceful');
  const [memoryDate, setMemoryDate] = useState('');
  const [contentFile, setContentFile] = useState('');
  const [storyContent, setStoryContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    fetchMemories();

    if (!user) return;

    // Subscribe to real-time additions/deletions on the memories table
    const channel = supabase
      .channel('memories-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'memories', filter: `user_id=eq.${user.id}` },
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
  }, [user]);

  const fetchMemories = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('memories')
        .select('*')
        .eq('user_id', user.id)
        .order('memory_date', { ascending: false });

      if (error) throw error;
      if (data) setMemories(data);
    } catch (err) {
      console.error("Error fetching vault memories:", err);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setContentFile(reader.result); // Base64 data URL
    };
    reader.readAsDataURL(file);
  };

  const handleAddMemory = async (e) => {
    e.preventDefault();
    if (!title.trim() || !memoryDate) return;

    setIsLoading(true);

    const memoryData = {
      user_id: user.id,
      type,
      title: title.trim(),
      content: type === 'Written Story' ? storyContent.trim() : contentFile,
      emotion,
      memory_date: new Date(memoryDate).toISOString(),
    };

    try {
      const { data, error } = await supabase
        .from('memories')
        .insert([memoryData])
        .select()
        .single();

      if (error) throw error;

      setMemories([data, ...memories]);
      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error("Error inserting memory:", err);
      alert(err.message || "Failed to save memory.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setType('Photo');
    setTitle('');
    setEmotion('Peaceful');
    setMemoryDate('');
    setContentFile('');
    setStoryContent('');
  };

  const getIcon = (type) => {
    switch (type) {
      case 'Photo': return <ImageIcon size={18} />;
      case 'Video': return <Video size={18} />;
      case 'Voice Note': return <Volume2 size={18} />;
      case 'Written Story': return <BookOpen size={18} />;
      default: return <Heart size={18} />;
    }
  };

  const filteredMemories = memories.filter(m => {
    const matchesType = filterType === 'All' || m.type === filterType;
    const matchesEmotion = filterEmotion === 'All' || m.emotion === filterEmotion;
    return matchesType && matchesEmotion;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      
      {/* Header and Add Button */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>Memory Vault</h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>A library of your most cherished moments</p>
        </div>
        <button className="btn-premium" onClick={() => setShowAddModal(true)}>
          <Plus size={16} /> Add Memory
        </button>
      </div>

      {/* Filters Segment */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', backgroundColor: 'var(--color-paper-2)', padding: '12px', borderRadius: '12px', border: '1px solid var(--color-border)' }}>
        
        {/* Type Filter */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {['All', ...TYPES].map(t => (
            <button 
              key={t}
              onClick={() => setFilterType(t)}
              className={`btn-premium btn-premium-secondary ${filterType === t ? 'is-active' : ''}`}
              style={{ 
                padding: '6px 12px', 
                fontSize: 'var(--text-xs)', 
                borderRadius: '8px',
                backgroundColor: filterType === t ? 'var(--color-accent)' : '',
                color: filterType === t ? '#fff' : '',
                borderColor: filterType === t ? 'transparent' : ''
              }}
            >
              {t}
            </button>
          ))}
        </div>

        <div style={{ height: '20px', width: '1px', backgroundColor: 'var(--color-border)' }} />

        {/* Emotion Filter */}
        <div style={{ display: 'flex', gap: '6px' }}>
          {['All', ...EMOTIONS].map(e => (
            <button 
              key={e}
              onClick={() => setFilterEmotion(e)}
              className={`btn-premium btn-premium-secondary ${filterEmotion === e ? 'is-active' : ''}`}
              style={{ 
                padding: '6px 12px', 
                fontSize: 'var(--text-xs)', 
                borderRadius: '8px',
                backgroundColor: filterEmotion === e ? 'var(--color-accent-tint)' : '',
                color: filterEmotion === e ? 'var(--color-accent)' : '',
                borderColor: filterEmotion === e ? 'var(--color-accent)' : ''
              }}
            >
              {e}
            </button>
          ))}
        </div>

      </div>

      {/* Memories Responsive Grid */}
      {filteredMemories.length > 0 ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px' }}>
          {filteredMemories.map(m => (
            <div key={m.id} className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }}>
              
              {/* Media Type Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-accent)' }}>
                  {getIcon(m.type)} {m.type}
                </span>
                <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>
                  {new Date(m.memory_date).toLocaleDateString()}
                </span>
              </div>

              {/* Media Preview Content */}
              {m.type === 'Photo' && m.content && (
                <div style={{ width: '100%', height: '160px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
                  <img src={m.content} alt={m.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
              )}

              {m.type === 'Video' && (
                <div style={{ width: '100%', height: '160px', borderRadius: '8px', backgroundColor: 'var(--color-paper-3)', display: 'flex', justifyContent: 'center', alignItems: 'center', border: '1px solid var(--color-border)' }}>
                  <Video size={32} style={{ color: 'var(--color-accent)' }} />
                </div>
              )}

              {m.type === 'Voice Note' && (
                <div style={{ width: '100%', padding: '16px', borderRadius: '8px', backgroundColor: 'var(--color-paper-3)', display: 'flex', alignItems: 'center', gap: '12px', border: '1px solid var(--color-border)' }}>
                  <Volume2 size={20} style={{ color: 'var(--color-accent)' }} />
                  <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>Audio Playback</span>
                </div>
              )}

              {m.type === 'Written Story' && (
                <div style={{ padding: '12px', borderRadius: '8px', backgroundColor: 'var(--color-paper-3)', border: '1px solid var(--color-border)', fontStyle: 'italic', fontSize: 'var(--text-sm)', minHeight: '80px' }}>
                  "{m.content}"
                </div>
              )}

              {/* Title & Tag */}
              <div>
                <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600, marginBottom: '6px' }}>{m.title}</h4>
                <span style={{ display: 'inline-block', fontSize: '10px', fontWeight: 600, padding: '2px 8px', borderRadius: '10px', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-accent)' }}>
                  {m.emotion}
                </span>
              </div>

            </div>
          ))}
        </div>
      ) : (
        <div className="card-tactile" style={{ textAlign: 'center', padding: '60px' }}>
          <p style={{ color: 'var(--color-ink-muted)' }}>No memories match the selected filters.</p>
        </div>
      )}

      {/* Add Memory Modal Overlay */}
      {showAddModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '24px', zIndex: 100 }}>
          <div className="card-tactile" style={{ maxWidth: '500px', width: '100%', backgroundColor: 'var(--color-paper)', padding: '28px', position: 'relative' }}>
            <button 
              type="button" 
              style={{ position: 'absolute', right: '16px', top: '16px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)' }} 
              onClick={() => setShowAddModal(false)}
            >
              <X size={20} />
            </button>

            <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: '20px', fontFamily: 'var(--font-display)' }}>Add Memory</h3>

            <form onSubmit={handleAddMemory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Memory Type</label>
                <select className="input-premium" value={type} onChange={(e) => setType(e.target.value)}>
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Caption / Title</label>
                <input 
                  id="memoryTitle"
                  type="text" 
                  className="input-premium" 
                  placeholder="e.g. Summer trip to the beach" 
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Date of Memory</label>
                  <input 
                    id="memoryDate"
                    type="date" 
                    className="input-premium" 
                    value={memoryDate}
                    onChange={(e) => setMemoryDate(e.target.value)}
                    required
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Emotion Tag</label>
                  <select className="input-premium" value={emotion} onChange={(e) => setEmotion(e.target.value)}>
                    {EMOTIONS.map(emo => <option key={emo} value={emo}>{emo}</option>)}
                  </select>
                </div>
              </div>

              {type === 'Written Story' ? (
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Write Story</label>
                  <textarea 
                    className="input-premium" 
                    rows={4} 
                    placeholder="Write down the details of this story..."
                    value={storyContent}
                    onChange={(e) => setStoryContent(e.target.value)}
                    required
                  />
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '4px' }}>Upload File</label>
                  <label className="btn-premium btn-premium-secondary" style={{ width: '100%', cursor: 'pointer' }}>
                    <Upload size={14} /> {contentFile ? "File Selected" : "Choose File"}
                    <input type="file" accept={type === 'Photo' ? 'image/*' : type === 'Video' ? 'video/*' : 'audio/*'} onChange={handleFileUpload} style={{ display: 'none' }} />
                  </label>
                </div>
              )}

              <button type="submit" className={`btn-premium ${isLoading ? 'is-loading' : ''}`} style={{ marginTop: '8px' }}>
                Save Memory
              </button>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}
