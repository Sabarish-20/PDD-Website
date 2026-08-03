import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Users, Plus, Share2, MessageCircle, Trash2, Heart } from 'lucide-react';

export default function FamilyTree({ token, user, collaborators, setCollaborators }) {
  const [newName, setNewName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [inviteUrl] = useState('https://griefbridge.app/invite');

  useEffect(() => {
    fetchCollaborators();

    if (!user) return;

    // Subscribe to real-time additions/deletions/updates on collaborators table
    const channel = supabase
      .channel('collaborators-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'collaborators', filter: `user_id=eq.${user.id}` },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setCollaborators(prev => {
              if (prev.some(c => c.id === payload.new.id)) return prev;
              return [...prev, payload.new];
            });
          } else if (payload.eventType === 'DELETE') {
            setCollaborators(prev => prev.filter(c => c.id !== payload.old.id));
          } else if (payload.eventType === 'UPDATE') {
            setCollaborators(prev => prev.map(c => c.id === payload.new.id ? payload.new : c));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchCollaborators = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('collaborators')
        .select('*')
        .eq('user_id', user.id)
        .order('memories_added', { ascending: false });

      if (error) throw error;
      if (data) setCollaborators(data);
    } catch (err) {
      console.error("Error fetching collaborators:", err);
    }
  };

  const handleAddCollaborator = async (e) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;

    setIsLoading(true);

    const collabData = {
      user_id: user.id,
      name,
      memories_added: 0
    };

    try {
      const { data, error } = await supabase
        .from('collaborators')
        .insert([collabData])
        .select()
        .single();

      if (error) throw error;
      setCollaborators([...collaborators, data]);
      setNewName('');
    } catch (err) {
      console.error("Add collaborator error:", err);
      alert(err.message || "Failed to add collaborator.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleIncrement = async (c) => {
    try {
      const { data, error } = await supabase
        .from('collaborators')
        .update({ memories_added: c.memories_added + 1 })
        .eq('id', c.id)
        .select()
        .single();

      if (error) throw error;
      setCollaborators(collaborators.map(item => item.id === c.id ? data : item));
    } catch (err) {
      console.error("Increment collaborator memories error:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to remove this family member?")) return;
    try {
      const { error } = await supabase
        .from('collaborators')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setCollaborators(collaborators.filter(item => item.id !== id));
    } catch (err) {
      console.error("Delete collaborator error:", err);
    }
  };

  const handleWhatsAppShare = () => {
    const text = `Join my GriefBridge family vault to share memories: ${inviteUrl}`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handleCopyLink = () => {
    const text = `Join my GriefBridge family vault to share memories: ${inviteUrl}`;
    navigator.clipboard.writeText(text);
    alert("Invite link copied to clipboard!");
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-3xl)' }}>Family Vault Collaborators</h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>Invite loved ones to contribute stories and photos to the vault</p>
      </div>

      {/* Invite section */}
      <div className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>Invite Collaborators</h3>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', lineHeight: 1.4 }}>
          Sharing memories is a collective journey. Invite siblings, cousins, or friends to contribute to this memorial space.
        </p>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <button className="btn-premium" style={{ flex: 1 }} onClick={handleCopyLink}>
            <Share2 size={16} /> Copy Invite Link
          </button>
          
          <button className="btn-premium btn-premium-secondary" style={{ flex: 1, backgroundColor: 'oklch(68% 0.16 140)', color: '#fff', borderColor: 'transparent' }} onClick={handleWhatsAppShare}>
            <MessageCircle size={16} /> WhatsApp Invite
          </button>
        </div>
      </div>

      {/* Collaborators List */}
      <div>
        <h2 style={{ fontSize: 'var(--text-xl)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Users size={20} /> Family & Friends
        </h2>
        
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {collaborators.length > 0 ? (
            collaborators.map(c => (
              <div key={c.id} className="card-tactile" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px' }}>
                <div>
                  <h4 style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>{c.name}</h4>
                  <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '2px' }}>
                    {c.memories_added} memories added
                  </p>
                </div>
                
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <button 
                    onClick={() => handleIncrement(c)} 
                    className="btn-premium btn-premium-secondary" 
                    style={{ padding: '6px 12px', fontSize: 'var(--text-xs)' }}
                    title="Record memory added"
                  >
                    + Add Record
                  </button>
                  
                  <button 
                    onClick={() => handleDelete(c.id)} 
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-ink-muted)' }}
                    title="Remove member"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="card-tactile" style={{ textAlign: 'center', padding: '40px' }}>
              <p style={{ color: 'var(--color-ink-muted)' }}>No collaborators added yet.</p>
            </div>
          )}
        </div>
      </div>

      {/* Add manually form */}
      <div className="card-tactile" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h3 style={{ fontSize: 'var(--text-sm)', fontWeight: 600 }}>Add Collaborator Manually</h3>
        <form onSubmit={handleAddCollaborator} style={{ display: 'flex', gap: '12px' }}>
          <input 
            type="text" 
            className="input-premium" 
            placeholder="Enter name (e.g. Aunt Mary)" 
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={isLoading}
            required
          />
          <button type="submit" className={`btn-premium ${isLoading ? 'is-loading' : ''}`} disabled={isLoading || !newName.trim()}>
            Add Member
          </button>
        </form>
      </div>

    </div>
  );
}
