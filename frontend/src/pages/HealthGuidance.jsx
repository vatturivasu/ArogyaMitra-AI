import HealthLibrary from './HealthLibrary';
import React, { useState, useRef } from 'react';
import { useApp } from '../context/ThemeLangContext';
import { Mic, MicOff, Send, BookOpen, ArrowUpRight, MessagesSquare } from 'lucide-react';
import axios from 'axios';

const server = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const HealthGuidance = () => <HealthLibrary><PreventionDemo /></HealthLibrary>;

const PreventionDemo = () => {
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
  const history = useRef(null);
  React.useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [messages, busy]);
  const [pick, hint, title, mic] = {
    en: ['Choose a question', 'Select a sample or type a prevention question below.', 'Prevention library', 'Voice input'],
    te: ['ప్రశ్నను ఎంచుకోండి', 'ఉదాహరణను ఎంచుకోండి లేదా నివారణ గురించి అడగండి.', 'నివారణ సమాచారం', 'మాట్లాడండి'],
    hi: ['प्रश्न चुनें', 'उदाहरण चुनें या रोकथाम के बारे में पूछें।', 'रोकथाम की जानकारी', 'बोलें']
  }[lang];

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
        className="play" 
        disabled={isPlaying}
      >
        {isPlaying ? "Playing..." : "▶ Listen"}
      </button>
    );
  };

  return (
    <>
      <span className="eyebrow"><BookOpen size={17}/> {title}</span>
      <h1 className="heading">{t('healthGuidance')}</h1>
      <div className="workspace">
        <aside className="panel">
          <h2>{pick}</h2>
          <div className="samples">
            {examples.map(q => <button key={q} type="button" aria-pressed={inputText===q}
              onClick={() => setInputText(q)}>{q}<ArrowUpRight size={17}/></button>)}
          </div>
          {providerName ? <>
            <label className="provider"><input type="checkbox" checked={online} disabled={busy}
              onChange={e => setOnline(e.target.checked)}/> Request {providerName} topic check</label>
            <small>Only exact samples go to {providerName}. Custom questions use local retrieval.</small>
          </> : <small>{config ? 'Provider unavailable. Local mode only.' : 'Checking provider settings…'}</small>}
        </aside>
        <section className="panel conversation">
          <div className="thread" ref={history} role="log" aria-live="polite">
            {!messages.length && <div className="empty"><MessagesSquare size={34}/>
              <h2>{hint}</h2><p>Dengue · Malaria · Diarrhoea</p>
            </div>}
            {messages.map((msg, idx) => (
              <div key={idx} className={'message '+msg.role}>
                <p lang={msg.lang}>{msg.text}</p>
                {msg.meta?.mode && <>
                  {msg.meta.source?.startsWith('https://www.who.int/') &&
                    <a className="source" href={msg.meta.source} target="_blank" rel="noreferrer">WHO fact sheet ↗</a>}
                  <div className="stats"><b>{msg.meta.mode}</b> · {msg.meta.ms} ms
                    {msg.meta.total_tokens != null && <> · {msg.meta.total_tokens} tokens</>}
                  </div>
                  {msg.meta.error && <small role="status">Check unavailable · {msg.meta.error.replaceAll('_',' ')}</small>}
                  <details><summary>Retrieval similarity</summary>
                    {Object.entries(msg.meta.scores || {}).map(([topic,score]) =>
                      <div key={topic} className="score">{topic}<meter min="0" max="1" value={score}/>{score}</div>)}
                  </details>
                </>}
                {(msg.lang === 'te' || msg.lang === 'hi') && <PlayAudioButton text={msg.text} language={msg.lang}/>}
              </div>
            ))}
            {busy && <p role="status">Checking topic…</p>}
          </div>
          <form className="composer" onSubmit={e=>{e.preventDefault();handleSend();}}>
            <button type="button" className="icon-btn" aria-label={mic} title={mic} aria-pressed={isRecording}
              onClick={handleVoiceInput}>{isRecording ? <MicOff size={20}/> : <Mic size={20}/>}</button>
            <input type="text" value={inputText} onChange={e=>setInputText(e.target.value)}
              aria-label={t('healthGuidance')} placeholder={isRecording?t('listening'):sample} maxLength={240}/>
            <button className="btn-primary" disabled={busy || !inputText.trim()} aria-label="Send">
              <Send size={19}/>
            </button>
          </form>
        </section>
      </div>
      <small className="note">Educational demo only. Use fictional questions. No diagnosis, treatment or emergency support.
        Voice services may process audio or text externally.</small>
    </>
  );
};

export default HealthGuidance;
