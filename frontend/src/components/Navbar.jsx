import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../context/ThemeLangContext';
import { Moon, Sun, LogOut, Menu, X } from 'lucide-react';

const Navbar = () => {
  const { theme, toggleTheme, lang, setLang, t } = useApp();
  const [expanded,setExpanded]=React.useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const token = !['/login','/signup'].includes(pathname) && localStorage.getItem('token');

  const handleLogout = () => {
    setExpanded(false);
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to={token ? "/" : "/login"} className="nav-brand">
        <span lang="en">Arogya<b>Mitra</b></span><sup>AI</sup>
      </Link>
      
      {token && <div id="pages" className="nav-links" data-expanded={expanded}>
        {[['/','home'],['/guidance','healthGuidance'],['/documents','Document Lab'],['/schemes','schemes'],['/centers','centers']].map(([path,key]) =>
          <NavLink onClick={()=>setExpanded(false)} to={path} key={path}>{key==='healthGuidance' ? {en:'Health library',te:'ఆరోగ్య గ్రంథాలయం',hi:'स्वास्थ्य पुस्तकालय'}[lang] : t(key)}</NavLink>)}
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
          <button className="icon-btn" onClick={handleLogout} aria-label={t("logout")} title={t("logout")}>
            <LogOut size={20} />
          </button>
        )}
        {token && <button className="icon-btn menu-toggle" aria-label="Menu" aria-controls="pages" aria-expanded={expanded}
          onClick={()=>setExpanded(!expanded)}>{expanded?<X size={20}/>:<Menu size={20}/>}</button>}
      </div>
    </nav>
  );
};

export default Navbar;
