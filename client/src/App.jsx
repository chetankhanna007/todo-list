import React, { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import { User, ArrowRight, ListTodo } from 'lucide-react';

export default function App() {
  const [username, setUsername] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load username from localStorage if it exists
    const storedName = localStorage.getItem('username');
    if (storedName) {
      setUsername(storedName);
      setIsSetup(true);
    }
    setLoading(false);
  }, []);

  const handleSetupSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    localStorage.setItem('username', username.trim());
    setIsSetup(true);
  };

  const handleLogout = () => {
    // Log out clears the name so the user can enter a new one
    localStorage.removeItem('username');
    setUsername('');
    setIsSetup(false);
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-secondary)',
        fontSize: '1.2rem',
        letterSpacing: '0.5px'
      }}>
        Loading QuestFlow...
      </div>
    );
  }

  return (
    <div className="app-container">
      {isSetup ? (
        <Dashboard username={username} onLogout={handleLogout} />
      ) : (
        <div className="auth-wrapper">
          <div className="auth-card">
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
              <ListTodo size={42} style={{ color: 'var(--primary)' }} />
            </div>
            <h2 className="auth-title">Welcome to QuestFlow</h2>
            <p className="auth-subtitle font-sans">Set up your workspace to get started</p>
            <form onSubmit={handleSetupSubmit}>
              <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                <label className="form-label" htmlFor="user-name-input">What should we call you?</label>
                <div style={{ position: 'relative' }}>
                  <User size={18} style={{ 
                    position: 'absolute', 
                    left: '12px', 
                    top: '50%', 
                    transform: 'translateY(-50%)', 
                    color: 'var(--text-muted)' 
                  }} />
                  <input
                    id="user-name-input"
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '2.5rem' }}
                    placeholder="Enter your name..."
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary">
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}>
                  Get Started <ArrowRight size={18} />
                </span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
