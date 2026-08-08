import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';
import { Heart, Lock, User, AlertCircle } from 'lucide-react';

export default function Auth({ onAuthSuccess }) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const performAuthAction = async (e) => {
    if (e) e.preventDefault();
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || trimmedPass.length < 6) {
      setErrorMessage("Please enter a username and password (min 6 characters).");
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    // Map username to a white-labeled email domain
    const email = `${trimmedUser.toLowerCase()}@griefbridge.app`;

    try {
      if (isRegistering) {
        // Sign Up
        const { data, error } = await supabase.auth.signUp({
          email,
          password: trimmedPass
        });
        if (error) throw error;
        if (data?.user) {
          onAuthSuccess(data.user, data.session?.access_token || null);
        }
      } else {
        // Sign In
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password: trimmedPass
        });
        if (error) throw error;
        if (data?.user) {
          onAuthSuccess(data.user, data.session?.access_token || null);
        }
      }
    } catch (error) {
      console.error("Auth error:", error);
      setErrorMessage(error.message || "An authentication error occurred.");
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', minHeight: '100vh', padding: '24px', backgroundColor: 'var(--color-paper)' }}>
      <div className="card-tactile" style={{ maxWidth: '420px', width: '100%', padding: '32px' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{ display: 'inline-flex', padding: '14px', borderRadius: '50%', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-accent)', marginBottom: '12px' }}>
            <Heart size={36} fill="currentColor" />
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--text-3xl)', color: 'var(--color-ink)', marginBottom: '4px' }}>
            GriefBridge
          </h2>
          <p style={{ color: 'var(--color-ink-muted)', fontSize: 'var(--text-sm)' }}>
            {isRegistering ? "Create your private memory space" : "Welcome back to your memories"}
          </p>
        </div>

        <form onSubmit={performAuthAction} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Username
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <User size={18} style={{ position: 'absolute', left: '12px', color: 'var(--color-accent)' }} />
              <input
                id="authUsername"
                type="text"
                className="input-premium"
                style={{ paddingLeft: '40px' }}
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={isLoading}
                autoCapitalize="none"
                autoComplete="username"
                required
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-ink-muted)', marginBottom: '6px' }}>
              Password
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock size={18} style={{ position: 'absolute', left: '12px', color: 'var(--color-accent)' }} />
              <input
                id="authPassword"
                type="password"
                className="input-premium"
                style={{ paddingLeft: '40px' }}
                placeholder="Enter your password (min 6 characters)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                minLength={6}
                autoComplete="current-password"
                required
              />
            </div>
          </div>

          {errorMessage && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 14px', borderRadius: '8px', backgroundColor: 'var(--color-accent-tint)', color: 'var(--color-error)', fontSize: 'var(--text-xs)' }}>
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            className="btn-premium"
            style={{ width: '100%', marginTop: '8px', padding: '12px' }}
            disabled={!username || password.length < 6 || isLoading}
          >
            {isLoading ? "Authenticating..." : (isRegistering ? "Create Account" : "Sign In")}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px' }}>
          <button
            type="button"
            style={{ background: 'none', border: 'none', color: 'var(--color-accent)', fontWeight: 600, fontSize: 'var(--text-sm)', cursor: 'pointer' }}
            onClick={() => {
              setIsRegistering(!isRegistering);
              setErrorMessage('');
            }}
            disabled={isLoading}
          >
            {isRegistering ? "Already have an account? Sign In" : "New to GriefBridge? Register"}
          </button>
        </div>

        <p style={{ textAlign: 'center', color: 'var(--color-ink-muted)', fontSize: 'var(--text-xs)', marginTop: '24px', lineHeight: '1.5' }}>
          By continuing, you agree to keep memories shared here respectful and private.
        </p>
      </div>
    </div>
  );
}
