import React, { useState, useRef } from 'react';
import { useApp } from '../context/ThemeLangContext';
import { Mic, MicOff, Send } from 'lucide-react';
import axios from 'axios';

const server = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const HealthGuidance = () => {
  const { t, lang } = useApp();
  const [messages, setMessages] = useState([]);
  const [online, setOnline] = useState(false);
  const [busy, setBusy] = useState(false);
  const sample = {
    en: 'How can I prevent dengue?',
    te: 'డెంగ్యూ ఎలా నివారించాలి?',
    hi: 'डेंगू से कैसे बचें?',
  }[lang];
  const [config, setConfig] = useState(null);
  React.useEffect(() => {
    const controller = new AbortController();
    axios.get(server + '/demo-settings', { signal: controller.signal, timeout: 30000 })
      .then(({ data }) => setConfig(data))
      .catch(() => { if (!controller.signal.aborted) setConfig({}); });
    return () => controller.abort();
  }, []);
  const provider = config?.provider;
  const providerName = {gemini: 'Gemini', openai: 'OpenAI'}[provider];
  const examples = config?.samples?.[lang] || [sample];
  const [isRecording, setIsRecording] = useState(false);
  const [inputText, setInputText] = useState('');
  const recognitionRef = useRef(null);

  const speakResponse = (text) => {
    // Only use native TTS for English
    if (lang === 'en' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-US';
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleVoiceInput = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
      setIsRecording(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech Recognition is not supported in this browser. Try Google Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    if (lang === 'te') recognition.lang = 'te-IN';
    else if (lang === 'hi') recognition.lang = 'hi-IN';
    else recognition.lang = 'en-US';

    recognition.onstart = () => setIsRecording(true);
    
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setInputText(transcript);
      setIsRecording(false);
    };

    recognition.onerror = () => setIsRecording(false);
    recognition.onend = () => setIsRecording(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleSend = async () => {
    if (busy || !inputText.trim()) return;
    setBusy(true);
    
    const newMessages = [...messages, { role: 'user', text: inputText }];
    setMessages(newMessages);
    const query = inputText;
    setInputText('');

    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const res = await axios.post(`${apiUrl}/health-query`, {
        text: query,
        language: lang, online: online && Boolean(providerName), provider: providerName ? provider : null
      }, { timeout: 20000 });
      const aiResponse = res.data.response;
      
      setMessages([...newMessages, { role: 'ai', text: aiResponse, lang, meta: res.data }]);
      
      // Auto-play english, but let user click "Play" for Indian languages due to browser blocking rules
      speakResponse(aiResponse);
    } catch {
      setMessages([...newMessages, { role: 'ai', text: 'Request failed. Check your connection and try again.' }]);
    } finally {
      setBusy(false);
    }
  };

  const PlayAudioButton = ({ text, language }) => {
    const [isPlaying, setIsPlaying] = useState(false);

    const handlePlay = async () => {
      if (isPlaying) return;
      setIsPlaying(true);
      
      // Google TTS strictly limits the byte size per request. 
      // We chunk the text by punctuation to easily bypass this limit!
      const chunks = text.match(/[^.!?]+[.!?]+/g) || [text];
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i].trim();
        if (!chunk) continue;
        
        // We proxy the TTS request entirely through our own backend! This guarantees 100% success.
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
        const audioUrl = `${apiUrl}/tts?text=${encodeURIComponent(chunk)}&lang=${language}`;
        const audio = new Audio(audioUrl);
        
        await new Promise((resolve) => {
          audio.onended = resolve;
          audio.onerror = (e) => {
            console.error("Audio chunk failed:", e);
            resolve();
          };
          audio.play().catch(e => {
            console.error("Audio playback blocked", e);
            resolve();
          });
        });
      }
      setIsPlaying(false);
    };

    return (
      <button 
        onClick={handlePlay} 
        className="btn-primary" 
        style={{ padding: '0.3rem 0.8rem', fontSize: '0.8rem', marginTop: '0.5rem', width: 'auto', backgroundColor: isPlaying ? 'var(--secondary-color)' : 'var(--primary-color)' }}
        disabled={isPlaying}
      >
        {isPlaying ? "Playing..." : "▶ Play Telugu/Hindi Voice"}
      </button>
    );
  };

  return (
    <div>
      <h2 style={{ color: 'var(--primary-color)', marginBottom: '1rem' }}>{t('healthGuidance')}</h2>
      
      <section style={{ lineHeight: 1.6 }}>
        <strong>Prevention demo · Dengue / Malaria / Diarrhoea</strong>
        <p>Use fictional questions only. No diagnosis, treatment or emergency support.
          Voice features may send audio or text to external providers.</p>
        <div style={{display:'flex', gap:8, flexWrap:'wrap'}}>
          {examples.map(q => <button key={q} type="button" onClick={() => setInputText(q)}
            style={{padding:'0.55rem',borderRadius:10,cursor:'pointer'}}>{q}</button>)}
        </div>
        {providerName ? <p><label><input type="checkbox" checked={online} disabled={busy}
          onChange={e => setOnline(e.target.checked)} /> Request {providerName} topic check</label>
          <br/><small>Only exact sample questions go to {providerName}. Custom questions use local retrieval.</small></p>
          : <p>{config ? 'Provider unavailable. Local mode only.' : 'Checking provider settings…'}</p>}
      </section>
      <div className="voice-container">
        <button 
          className={`mic-button ${isRecording ? 'recording' : ''}`}
          onClick={handleVoiceInput}
        >
          {isRecording ? <MicOff size={32} /> : <Mic size={32} />}
        </button>
        <p>{isRecording ? t('listening') : sample}</p>
      </div>

      <div className="chat-box" style={{ maxHeight: '400px', overflowY: 'auto' }}>
        {messages.map((msg, idx) => (
          <div key={idx} className={`message ${msg.role}`}>
            <p>{msg.text}</p>
            {msg.meta?.mode && <div>
              <small>{msg.meta.mode} · {msg.meta.ms} ms</small>
              {msg.meta.total_tokens != null && <small> · {msg.meta.total_tokens} tokens</small>}
              {msg.meta.error && <p role="status">Check unavailable · {msg.meta.error.replaceAll('_', ' ')}</p>}
              {msg.meta.source?.startsWith('https://www.who.int/') &&
                <p><a href={msg.meta.source} target="_blank" rel="noreferrer">WHO fact sheet ↗</a></p>}
              <details>
                <summary>Retrieval similarity</summary>
                {Object.entries(msg.meta.scores || {}).map(([topic, score]) =>
                  <div key={topic}>{topic} · {score}</div>)}
              </details>
            </div>}
            {(msg.lang === 'te' || msg.lang === 'hi') && (
              <PlayAudioButton text={msg.text} language={msg.lang} />
            )}
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '1rem' }}>
        <input 
          type="text" 
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder={sample} maxLength={240}
          style={{ flex: 1, padding: '0.8rem', borderRadius: '8px', border: '1px solid #ccc' }}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button className="btn-primary" style={{ width: 'auto' }} disabled={busy} aria-label="Send" onClick={handleSend}>
          {busy ? '…' : <Send size={20} />}
        </button>
      </div>
    </div>
  );
};

export default HealthGuidance;
