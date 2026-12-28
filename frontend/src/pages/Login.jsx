import Welcome from '../components/Welcome';
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useApp } from '../context/ThemeLangContext';

// DEMO credentials
const DEMO_USER = 'demo';
const DEMO_PASS = 'demo123';

const Login = () => {
  const { t } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = (e) => {
    e.preventDefault();
    // Check demo credentials OR any user registered via signup
    const savedUsers = JSON.parse(localStorage.getItem('registeredUsers') || '[]');
    const found = savedUsers.find(u => u.username === username && u.password === password);
    const isDemo = username === DEMO_USER && password === DEMO_PASS;

    if (isDemo || found) {
      localStorage.setItem('token', username + '_token');
      navigate('/');
    } else {
      setError('Invalid username or password');
    }
  };

  const handleDemoLogin = (path = '/guidance') => {
    localStorage.setItem('token', 'demo_token');
    navigate(path);
  };

  return (
    <div className="landing">
      <Welcome guest onStart={() => handleDemoLogin()}/>
      <div className="auth-container">
      <button className="lab-entry" style={{margin:'0 0 24px',color:'var(--primary-color)'}} onClick={()=>handleDemoLogin('/documents')}>Try Document Lab ↗</button>
      <h2>{t('login')}</h2>
      {error && <p style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>{error}</p>}
      <small className="notice">Demo account only. Credentials stay in this browser as plain text. Use a made-up password.</small>
      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label htmlFor="username">{t('username')}</label>
          <input
            id="username" autoComplete="username" type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="password">{t('password')}</label>
          <input
            id="password" autoComplete="off" type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primary">{t('login')}</button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1.5rem' }}>
        Don't have an account?{' '}
        <Link to="/signup" style={{ color: 'var(--secondary-color)' }}>{t('signup')}</Link>
      </p>
    </div></div>
  );
};

export default Login;
