import React, { useState, useEffect } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Users, Share2, MessageCircle, Trash2, Heart, Plus } from 'lucide-react';

export default function FamilyTree({ token, user, collaborators, setCollaborators }) {
  const [newName, setNewName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const inviteUrl = 'https://griefbridge.app/invite';

  useEffect(() => {
    fetchCollaborators();

    if (!user) return;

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
    if (e) e.preventDefault();
    const name = newName.trim();
    if (!name || !user) return;

    setIsLoading(true);
    try {
      const newCollab = {
        user_id: user.id,
        name,
        role: "Family Member",
        memories_added: 0
      };

      const { data, error } = await supabase
        .from('collaborators')
        .insert([newCollab])
        .select()
        .single();

      if (error) throw error;

      setCollaborators(prev => [...prev, data]);
      setNewName('');
    } catch (err) {
      console.error("Add collaborator error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteCollaborator = async (id) => {
    try {
      const { error } = await supabase
        .from('collaborators')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setCollaborators(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      console.error("Delete collaborator error:", err);
    }
  };

  const copyInviteLink = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', width: '100%' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid var(--color-border)', paddingBottom: '16px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', margin: 0 }}>
          Family & Memory Collaborators
        </h1>
        <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '4px', margin: 0 }}>
          Invite family members and friends to contribute stories, photos, and voice notes.
        </p>
      </div>

      {/* Share Invite Link Card */}
      <div className="card-tactile" style={{ padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
            Invite Family Link
          </h3>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginTop: '4px', margin: 0 }}>
            Share this link with family to invite them to this memorial space.
          </p>
        </div>

        <button className="btn-premium" onClick={copyInviteLink} style={{ padding: '10px 18px' }}>
          <Share2 size={16} />
          <span>{copied ? "Link Copied!" : "Copy Invite Link"}</span>
        </button>
      </div>

      {/* Add Collaborator Form */}
      <form onSubmit={handleAddCollaborator} className="card-tactile" style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
          Add Collaborator Manually
        </h3>
        
        <div style={{ display: 'flex', gap: '12px' }}>
          <input
            id="familyNewNameInput"
            type="text"
            className="input-premium"
            placeholder="Enter family member name (e.g. Aunt Sarah)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            disabled={isLoading}
            style={{ flex: 1 }}
          />
          <button id="familyAddButton" type="submit" className="btn-premium" disabled={isLoading || !newName.trim()}>
            <Plus size={16} />
            <span>Add Member</span>
          </button>
        </div>
      </form>

      {/* List of Collaborators */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <h3 style={{ fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
          Active Collaborators ({collaborators.length})
        </h3>

        {collaborators.length === 0 ? (
          <div className="card-tactile" style={{ textAlign: 'center', padding: '40px', color: 'var(--color-ink-muted)' }}>
            No collaborators added yet. Invite family members to share memories together.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
            {collaborators.map(c => (
              <div key={c.id} className="card-tactile" style={{ padding: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-base)', fontWeight: 700, color: 'var(--color-ink)', margin: 0 }}>
                    {c.name}
                  </h4>
                  <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)', marginTop: '2px', margin: 0 }}>
                    {c.role || 'Family Member'} • {c.memories_added || 0} memories shared
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteCollaborator(c.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-error)', opacity: 0.8 }}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
