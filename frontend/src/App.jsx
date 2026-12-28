import Assistant from './pages/Assistant';
import Analytics from './pages/Analytics';
import {useApp} from './context/ThemeLangContext';
import './workspace.css';
import DocumentLab from './pages/DocumentLab';
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeLangProvider } from './context/ThemeLangContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import HealthGuidance from './pages/HealthGuidance';
import Schemes from './pages/Schemes';
import Centers from './pages/Centers';

const PrivateRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  return token ? children : <Navigate to="/login" />;
};

function Footer(){
  const {lang}=useApp();
  return <footer><span>ArogyaMitra AI · {lang==='te'?'ఆరోగ్య సమాచారం':'Health information'}</span>
    <a href="https://github.com/vatturivasu/ArogyaMitra-AI" target="_blank" rel="noreferrer">{lang==='te'?'గిట్‌హబ్‌లో చూడండి':'View on GitHub'} ↗</a>
  </footer>;
}

const App = () => {
  return (
    <ThemeLangProvider>
      <Router>
        <div className="app-container">
          <Navbar />
          <main className="main-content">
            <Routes>
              <Route path="/assistant" element={<PrivateRoute><Assistant /></PrivateRoute>} />
              <Route path="/analytics" element={<Navigate replace to="/visit"/>}/>
              <Route path="/visit" element={<PrivateRoute><Analytics /></PrivateRoute>} />
              <Route path="/documents" element={<Navigate replace to="/tests"/>}/>
              <Route path="/tests" element={<PrivateRoute><DocumentLab /></PrivateRoute>} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route 
                path="/" 
                element={
                  <PrivateRoute>
                    <Home />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/guidance" 
                element={
                  <PrivateRoute>
                    <HealthGuidance />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/schemes" 
                element={
                  <PrivateRoute>
                    <Schemes />
                  </PrivateRoute>
                } 
              />
              <Route 
                path="/centers" 
                element={
                  <PrivateRoute>
                    <Centers />
                  </PrivateRoute>
                } 
              />
            </Routes>
          </main>
          <Footer/>
        </div>
      </Router>
    </ThemeLangProvider>
  );
};

export default App;
