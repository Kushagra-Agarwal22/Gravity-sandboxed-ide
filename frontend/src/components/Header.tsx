import React, { useState } from 'react';
import { User } from '../hooks/useAuth';
import { Terminal, Github, LogOut, Link2, Sparkles } from 'lucide-react';

interface HeaderProps {
  user: User | null;
  logout: () => void;
  onLinkGitHub: (token: string) => Promise<boolean>;
}

export const Header: React.FC<HeaderProps> = ({ user, logout, onLinkGitHub }) => {
  const [showGithubModal, setShowGithubModal] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [isLinking, setIsLinking] = useState(false);
  const [msg, setMsg] = useState('');

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setIsLinking(true);
    setMsg('');
    try {
      await onLinkGitHub(tokenInput.trim());
      setMsg('✓ Connected successfully!');
      setTimeout(() => {
        setShowGithubModal(false);
        setTokenInput('');
        setMsg('');
      }, 1500);
    } catch (err: any) {
      setMsg(`✗ Error: ${err.message || 'Failed'}`);
    } finally {
      setIsLinking(false);
    }
  };

  return (
    <>
      <header className="header">
        <div className="header-brand">
          <div className="logo-container">
            <Terminal size={22} className="logo-icon" />
          </div>
          <div className="brand-texts">
            <span className="brand-title">Antigravity</span>
            <span className="brand-tag">Cloud IDE</span>
          </div>
        </div>

        {user && (
          <div className="header-actions">
            {/* GitHub Token integration status indicator */}
            {user.githubToken ? (
              <div className="github-badge connected" onClick={() => setShowGithubModal(true)}>
                <Github size={16} />
                <span>GitHub Connected</span>
              </div>
            ) : (
              <div className="github-badge disconnected" onClick={() => setShowGithubModal(true)}>
                <Link2 size={16} />
                <span>Link GitHub</span>
              </div>
            )}

            <div className="user-profile">
              <div className="avatar">
                {user.name ? user.name[0].toUpperCase() : user.email[0].toUpperCase()}
              </div>
              <div className="user-meta">
                <span className="user-name">{user.name || user.email.split('@')[0]}</span>
                <span className="user-role">Developer</span>
              </div>
            </div>

            <button className="logout-btn" onClick={logout} title="Sign Out">
              <LogOut size={18} />
            </button>
          </div>
        )}
      </header>

      {/* GitHub connection modal */}
      {showGithubModal && (
        <div className="modal-backdrop">
          <div className="modal-content glassmorphism">
            <h3>
              <Github size={20} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
              GitHub Repository Sync Setup
            </h3>
            <p className="modal-desc">
              Provide a GitHub Personal Access Token (PAT) with <code>repo</code> permissions so the IDE can automatically create repositories and push your code files.
            </p>
            <form onSubmit={handleLinkSubmit}>
              <div className="form-group">
                <label>Personal Access Token (classic or fine-grained)</label>
                <input
                  type="password"
                  placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxx"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  className="modal-input"
                  required
                />
              </div>
              {msg && <div className={`modal-msg ${msg.startsWith('✓') ? 'success' : 'error'}`}>{msg}</div>}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowGithubModal(false);
                    setMsg('');
                  }}
                  disabled={isLinking}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isLinking}>
                  {isLinking ? 'Connecting...' : 'Save Token'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
