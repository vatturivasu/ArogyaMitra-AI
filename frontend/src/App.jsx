import {useEffect} from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeLangProvider, useApp } from './context/ThemeLangContext';
import { words } from './portal';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import HealthGuidance from './pages/HealthGuidance';
import Assistant from './pages/Assistant';
import Tests from './pages/DocumentLab';
import Schemes from './pages/Schemes';
import Centers from './pages/Centers';
import './workspace.css';

function Portal(){
  const {lang}=useApp(), w=words(lang);
  const {pathname,key}=useLocation();
  useEffect(()=>{window.scrollTo(0,0)},[key]);
  return <div className="app-container">
    <Navbar/>
    <main className="main-content" key={key} data-home={pathname==='/'}>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/guidance" element={<HealthGuidance/>}/>
        <Route path="/assistant" element={<Assistant/>}/>
        <Route path="/documents" element={<Navigate replace to="/tests"/>}/>
        <Route path="/tests" element={<Tests/>}/>
        <Route path="/schemes" element={<Schemes/>}/>
        <Route path="/centers" element={<Centers/>}/>
        <Route path="/login" element={<Login/>}/>
        <Route path="/signup" element={<Signup/>}/>
        <Route path="*" element={<Navigate replace to="/"/>}/>
      </Routes>
    </main>
    <footer><span>ArogyaMitra AI · {w('Health education','ఆరోగ్య అవగాహన','स्वास्थ्य शिक्षा')}</span>
      <a href="https://github.com/vatturivasu/ArogyaMitra-AI" target="_blank" rel="noreferrer">{w('View on GitHub','గిట్‌హబ్‌లో చూడండి','GitHub पर देखें')} ↗</a>
    </footer>
  </div>;
}
export default function App(){
  return <ThemeLangProvider><BrowserRouter><Portal/></BrowserRouter></ThemeLangProvider>;
}
