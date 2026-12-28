import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ThemeLangContext';
import { Moon, Sun, LogOut } from 'lucide-react';

const Navbar = () => {
  const { theme, toggleTheme, lang, setLang, t } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const token = !['/login','/signup'].includes(pathname) && localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" className="nav-brand">
        <img src="/mitra.svg" alt="" width="38" height="38"/>
        {t('appTitle')}
      </Link>
      
      {token && <div className="nav-links">
        {[['/','home'],['/guidance','healthGuidance'],['/documents','Document Lab'],['/schemes','schemes'],['/centers','centers']].map(([path,key]) =>
          <NavLink to={path} key={path}>{t(key)}</NavLink>)}
      </div>}
      <div className="nav-controls">
        <select 
          aria-label="Language" className="lang-select" 
          value={lang} 
          onChange={(e) => setLang(e.target.value)}
        >
          <option value="en">English</option>
          <option value="hi">हिंदी</option>
          <option value="te">తెలుగు</option>
        </select>
        
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle Theme">
          {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
        </button>

        {token && (
          <button className="icon-btn" onClick={handleLogout} title={t('logout')}>
            <LogOut size={20} />
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
