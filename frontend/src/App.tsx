import React, { useState, useEffect } from 'react';
import { useAuth } from './hooks/useAuth';
import { Header } from './components/Header';
import { CodeEditor } from './components/Editor';
import { Terminal } from './components/Terminal';
import api from './axiosInstance';
import { Play, Save, GitBranch, FolderPlus, Terminal as TermIcon, FileCode } from 'lucide-react';

interface Workspace {
  id: number;
  name: string;
  files: Array<{ id: number; name: string; content: string }>;
}

const LANGUAGES = [
  { label: 'Python 3', value: 'python', ext: 'py', defaultCode: 'print("Hello from Antigravity Sandboxed Python!")\n' },
  { label: 'Node.js', value: 'javascript', ext: 'js', defaultCode: 'console.log("Hello from Antigravity Sandboxed Node.js!");\n' },
  { label: 'C++', value: 'cpp', ext: 'cpp', defaultCode: '#include <iostream>\n\nint main() {\n    std::cout << "Hello from Antigravity Sandboxed C++!" << std::endl;\n    return 0;\n}\n' },
  { label: 'Java', value: 'java', ext: 'java', defaultCode: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Antigravity Sandboxed Java!");\n    }\n}\n' },
  { label: 'SQL', value: 'sql', ext: 'sql', defaultCode: 'SELECT \'Hello, SQL sandbox!\';\n' },
];

function App() {
  const { user, loading, error: authErr, login, register, logout, linkGitHubToken } = useAuth();
  
  // Auth state controls
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Workspace and Code state
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);
  const [selectedLanguage, setSelectedLanguage] = useState('python');
  const [fileName, setFileName] = useState('main.py');
  const [code, setCode] = useState(LANGUAGES[0].defaultCode);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');

  // Execution & Terminal Tunneling
  const [socketId, setSocketId] = useState('');
  const [isRunning, setIsRunning] = useState(false);

  // GitHub Push State
  const [showPushModal, setShowPushModal] = useState(false);
  const [githubRepoName, setGithubRepoName] = useState('');
  const [isPushing, setIsPushing] = useState(false);
  const [pushStatus, setPushStatus] = useState('');

  // Generate unique socketId tunnel identifier on startup
  useEffect(() => {
    setSocketId(`socket_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`);
  }, []);

  // Fetch workspaces when user logs in
  useEffect(() => {
    if (user) {
      fetchWorkspaces();
    }
  }, [user]);

  // Adjust filename extension and code templates when language changes
  const handleLanguageChange = (langValue: string) => {
    setSelectedLanguage(langValue);
    const lang = LANGUAGES.find((l) => l.value === langValue)!;
    
    // Automatically match appropriate filename
    if (langValue === 'java') {
      setFileName('Main.java');
    } else {
      setFileName(`main.${lang.ext}`);
    }
    
    // Load default template code
    setCode(lang.defaultCode);
  };

  const fetchWorkspaces = async () => {
    try {
      const res = await api.get('/api/exec/workspaces');
      setWorkspaces(res.data);
      if (res.data.length > 0 && !activeWorkspace) {
        setActiveWorkspace(res.data[0]);
        // Set first file content if any
        if (res.data[0].files.length > 0) {
          const file = res.data[0].files[0];
          setFileName(file.name);
          setCode(file.content);
        }
      }
    } catch (err) {
      console.error('Failed to load workspaces:', err);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setErrorMsg('');
    try {
      if (isRegisterMode) {
        await register(email, password, name);
      } else {
        await login(email, password);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    try {
      const res = await api.post('/api/exec/workspace/create', { name: newWorkspaceName.trim() });
      const newWs = { ...res.data, files: [] };
      setWorkspaces([...workspaces, newWs]);
      setActiveWorkspace(newWs);
      setNewWorkspaceName('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveFile = async () => {
    if (!activeWorkspace) return;
    try {
      await api.post('/api/exec/save', {
        workspaceId: activeWorkspace.id,
        fileName,
        content: code,
      });
      alert('✓ File saved successfully to database!');
      fetchWorkspaces();
    } catch (err) {
      console.error(err);
      alert('✗ Failed to save file.');
    }
  };

  const handleRunCode = async () => {
    if (!socketId) return;
    setIsRunning(true);
    try {
      await api.post('/api/exec/run', {
        language: selectedLanguage,
        code,
        fileName,
        workspaceId: activeWorkspace?.id,
        socketId,
      });
    } catch (err: any) {
      console.error(err);
    } finally {
      // Release visual indicator slightly later
      setTimeout(() => setIsRunning(false), 2000);
    }
  };

  const handlePushToGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkspace || !githubRepoName.trim()) return;
    setIsPushing(true);
    setPushStatus('⏳ Creating GitHub repository...');
    try {
      // 1. Create Repository
      await api.post('/api/github/repo/create', {
        repoName: githubRepoName.trim(),
        isPrivate: true,
      });

      setPushStatus('⏳ Pushing files to GitHub...');
      // 2. Commit & Push Files
      await api.post('/api/github/workspace/push', {
        workspaceId: activeWorkspace.id,
        repoName: githubRepoName.trim(),
      });

      setPushStatus('✓ Workspace synced successfully to your GitHub!');
      setTimeout(() => {
        setShowPushModal(false);
        setGithubRepoName('');
        setPushStatus('');
      }, 2000);
    } catch (err: any) {
      setPushStatus(`✗ Sync failed: ${err.response?.data?.details || err.message}`);
    } finally {
      setIsPushing(false);
    }
  };

  if (loading) {
    return (
      <div className="auth-container">
        <div style={{ textAlign: 'center' }}>
          <TermIcon size={40} className="logo-icon" style={{ animation: 'spin 2s linear infinite' }} />
          <p style={{ marginTop: '16px', color: '#a1a1aa' }}>Spinning up sandboxes...</p>
        </div>
      </div>
    );
  }

  // Not Logged In Screen
  if (!user) {
    return (
      <div className="auth-container">
        <div className="auth-card glassmorphism">
          <div className="auth-header">
            <div className="logo-container" style={{ display: 'inline-flex' }}>
              <TermIcon size={24} />
            </div>
            <h2>Welcome to Antigravity</h2>
            <p>Develop, compile, and execute code in isolated containers.</p>
          </div>

          <div className="auth-tabs">
            <div
              className={`auth-tab ${!isRegisterMode ? 'active' : ''}`}
              onClick={() => {
                setIsRegisterMode(false);
                setErrorMsg('');
              }}
            >
              Sign In
            </div>
            <div
              className={`auth-tab ${isRegisterMode ? 'active' : ''}`}
              onClick={() => {
                setIsRegisterMode(true);
                setErrorMsg('');
              }}
            >
              Sign Up
            </div>
          </div>

          {errorMsg && <div className="error-banner">{errorMsg}</div>}

          <form onSubmit={handleAuthSubmit}>
            {isRegisterMode && (
              <div className="form-group">
                <label>Your Name</label>
                <input
                  type="text"
                  placeholder="Kusha"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="form-input"
                  required
                />
              </div>
            )}
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                placeholder="dev@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="form-input"
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="form-input"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" disabled={authLoading}>
              {authLoading ? 'Please wait...' : isRegisterMode ? 'Create Sandbox Account' : 'Sign In'}
            </button>
          </form>

          <div className="auth-divider">Or continue with</div>

          <div className="oauth-buttons">
            <a href={`${import.meta.env.VITE_API_URL || 'http://localhost:4002'}/api/auth/google`} className="oauth-btn" style={{ textDecoration: 'none' }}>
              <span>Google</span>
            </a>
            <a href={`${import.meta.env.VITE_API_URL || 'http://localhost:4002'}/api/auth/github`} className="oauth-btn" style={{ textDecoration: 'none' }}>
              <span>GitHub</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Primary Web IDE Dashboard Screen
  return (
    <>
      <Header user={user} logout={logout} onLinkGitHub={linkGitHubToken} />

      <div className="app-layout">
        {/* Sidebar Panel */}
        <aside className="sidebar">
          {/* Select programming language */}
          <div className="sidebar-section">
            <span className="sidebar-title">Environment Runtime</span>
            <select
              value={selectedLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="control-select"
            >
              {LANGUAGES.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {/* Filename modifier */}
          <div className="sidebar-section">
            <span className="sidebar-title">Active Filename</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileCode size={16} className="text-muted" />
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="control-input"
                style={{ marginBottom: 0 }}
              />
            </div>
          </div>

          {/* Create workspaces */}
          <div className="sidebar-section">
            <span className="sidebar-title">Create Workspace</span>
            <form onSubmit={handleCreateWorkspace}>
              <input
                type="text"
                placeholder="Sandbox project name"
                value={newWorkspaceName}
                onChange={(e) => setNewWorkspaceName(e.target.value)}
                className="control-input"
              />
              <button type="submit" className="btn btn-secondary" style={{ padding: '6px' }}>
                <FolderPlus size={16} style={{ marginRight: '6px' }} />
                New Workspace
              </button>
            </form>
          </div>

          {/* Active Workspaces List */}
          <div className="workspace-list">
            <span className="sidebar-title" style={{ paddingLeft: '8px' }}>Your Workspaces</span>
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                className={`workspace-item ${activeWorkspace?.id === ws.id ? 'active' : ''}`}
                onClick={() => {
                  setActiveWorkspace(ws);
                  if (ws.files.length > 0) {
                    setFileName(ws.files[0].name);
                    setCode(ws.files[0].content);
                  }
                }}
              >
                <span>📂 {ws.name}</span>
                <span style={{ fontSize: '10px', opacity: 0.6 }}>({ws.files.length} files)</span>
              </div>
            ))}
          </div>
        </aside>

        {/* Primary Code Panel */}
        <main className="main-panel">
          <div className="actions-bar">
            <div className="actions-left">
              <button className="run-btn" onClick={handleRunCode} disabled={isRunning}>
                <Play size={15} fill="#fff" />
                <span>{isRunning ? 'Running...' : 'Run Sandbox'}</span>
              </button>
              <button className="save-btn" onClick={handleSaveFile}>
                <Save size={15} style={{ marginRight: '6px', verticalAlign: 'middle' }} />
                Save Sandbox Code
              </button>
            </div>

            <div className="actions-right">
              {/* Push files button */}
              <button
                className="sync-btn"
                onClick={() => setShowPushModal(true)}
                disabled={!user.githubToken}
                title={user.githubToken ? 'Sync files to GitHub' : 'Please link GitHub PAT in header first'}
              >
                <GitBranch size={15} />
                <span>Sync to GitHub</span>
              </button>
            </div>
          </div>

          {/* Split Pane Editor and Terminal Panels */}
          <div className="pane-layout">
            <div className="editor-pane">
              <CodeEditor
                language={selectedLanguage}
                code={code}
                onChange={(val) => setCode(val || '')}
                fileName={fileName}
              />
            </div>
            <div className="terminal-pane-wrapper">
              {socketId && <Terminal socketId={socketId} />}
            </div>
          </div>
        </main>
      </div>

      {/* GitHub Sync Modal */}
      {showPushModal && (
        <div className="modal-backdrop">
          <div className="modal-content glassmorphism">
            <h3>
              <GitBranch size={20} style={{ marginRight: '8px', verticalAlign: 'middle', color: 'var(--accent-primary)' }} />
              Push Workspace to GitHub
            </h3>
            <p className="modal-desc">
              Create a brand new repository and sync files from workspace <strong>{activeWorkspace?.name}</strong>.
            </p>
            <form onSubmit={handlePushToGitHub}>
              <div className="form-group">
                <label>Repository Name</label>
                <input
                  type="text"
                  placeholder="my-sandboxed-ide-code"
                  value={githubRepoName}
                  onChange={(e) => setGithubRepoName(e.target.value)}
                  className="modal-input"
                  required
                />
              </div>
              {pushStatus && (
                <div className={`modal-msg ${pushStatus.startsWith('✗') ? 'error' : 'success'}`}>
                  {pushStatus}
                </div>
              )}
              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setShowPushModal(false);
                    setGithubRepoName('');
                    setPushStatus('');
                  }}
                  disabled={isPushing}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isPushing}>
                  {isPushing ? 'Syncing...' : 'Sync to GitHub'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
