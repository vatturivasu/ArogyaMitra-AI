import {labels,paths,words} from '../portal';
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

  React.useEffect(()=>setExpanded(false),[pathname]);
  const handleLogout = () => {
    setExpanded(false);
    localStorage.removeItem('token');
    for(const key of ['activity','recent','bookmarks'])sessionStorage.removeItem(key);
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <Link to="/" onClick={()=>setExpanded(false)} className="nav-brand">
        <img src="/mitra.svg" width="32" height="32" alt=""/><span lang="en">Arogya<b>Mitra</b></span><sup>AI</sup>
      </Link>
      
      <div id="pages" className="nav-links" data-expanded={expanded}>
        {!token&&<Link className="mobile-login" to="/login" onClick={()=>setExpanded(false)}>{t("login")}</Link>}
        {paths.map((path,i)=><NavLink to={path} key={path} onClick={()=>setExpanded(false)}>{labels[lang][i]}</NavLink>)}
      </div>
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
        {!token&&pathname!=='/login'&&<Link className="sign-in" to="/login" onClick={()=>setExpanded(false)}>{words(lang)('Sign in','లాగిన్','लॉग इन')}</Link>}
        <button className="icon-btn menu-toggle" aria-label="Menu" aria-controls="pages" aria-expanded={expanded}
          onClick={()=>setExpanded(!expanded)}>{expanded?<X size={20}/>:<Menu size={20}/>}</button>
      </div>
    </nav>
  );
};

export default Navbar;
