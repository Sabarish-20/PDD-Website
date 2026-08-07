import React from 'react';
import { Heart, Plus, User } from 'lucide-react';

export default function SelectProfile({ profiles, onSelectProfile, onAddNewProfile }) {
  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '24px', background: 'radial-gradient(circle, var(--color-paper-2) 0%, var(--color-paper) 100%)' }}>
      <div style={{ maxWidth: '800px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-flex', padding: '16px', borderRadius: '50%', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-accent)', marginBottom: '16px' }}>
            <Heart size={32} fill="currentColor" />
          </div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', marginBottom: '8px' }}>
            Select a Profile
          </h1>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-base)' }}>
            Choose who you would like to connect with today.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '24px' }}>
          {profiles.map((prof) => (
            <div 
              key={prof.id} 
              className="card-tactile" 
              style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', cursor: 'pointer', textAlign: 'center', transition: 'transform 0.2s, box-shadow 0.2s' }}
              onClick={() => onSelectProfile(prof)}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              <div style={{ width: '80px', height: '80px', borderRadius: '50%', overflow: 'hidden', backgroundColor: 'var(--color-paper-3)', border: '2px solid var(--color-accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {prof.profile_photo_url ? (
                  <img src={prof.profile_photo_url} alt={prof.full_name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <User size={32} style={{ color: 'var(--color-accent)' }} />
                )}
              </div>
              <div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'var(--text-lg)', color: 'var(--color-ink)', margin: 0 }}>
                  {prof.full_name}
                </h3>
                <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)', margin: '4px 0 0 0' }}>
                  {prof.relationship || 'Loved One'}
                </p>
              </div>
            </div>
          ))}

          {/* Add New Profile Card */}
          <div 
            className="card-tactile" 
            style={{ padding: '24px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', cursor: 'pointer', textAlign: 'center', border: '2px dashed var(--color-border)', backgroundColor: 'transparent' }}
            onClick={onAddNewProfile}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-accent)';
              e.currentTarget.style.backgroundColor = 'var(--color-accent-tint)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'var(--color-border)';
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--color-paper)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--color-ink-muted)' }}>
              <Plus size={32} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 'var(--text-base)', color: 'var(--color-ink-muted)', margin: 0 }}>
              Add New Profile
            </h3>
          </div>
        </div>
      </div>
    </div>
  );
}
