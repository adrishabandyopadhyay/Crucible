import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useTeacher from '../hooks/useTeacher';
import api from '../utils/api';
import styles from './Session.module.css';

export default function Session() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { teacher, goal, slen, subj } = state || {};

  // timers
  const [sessElap, setSessElap] = useState(0);
  const sessTotal = slen * 60;
  const [probElap, setProbElap] = useState(0);
  const [probTotal, setProbTotal] = useState(0);
  const [phase, setPhase] = useState(0);
  const phaseDone = useRef([false, false, false, false]);
  const sessInt = useRef(null);
  const probInt = useRef(null);
  const silInt = useRef(null);
  const silSecs = useRef(0);

  // ui state
  const [probText, setProbText] = useState('');
  const [probInput, setProbInput] = useState('');
  const [replyVal, setReplyVal] = useState('');
  const [view, setView] = useState('setup'); // 'setup' | 'chat'
  const [suspended, setSuspended] = useState(false);
  const [pauses, setPauses] = useState(0);
  const [breaks, setBreaks] = useState(0);
  const [pauseOn, setPauseOn] = useState(false);
  const [breakOn, setBreakOn] = useState(false);
  const [memory, setMemory] = useState(null);
  const [setupImg, setSetupImg] = useState(null);
  const [pendImg, setPendImg] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [correcting, setCorrecting] = useState(false);
  const [recZone, setRecZone] = useState(null);
  const recRef = useRef(null);
  const chatRef = useRef(null);
  const summData = useRef({ probs: [], gaps: [], avoid: 0 });

  const hook = useTeacher({ teacher, goal, subj, probText });
  const { messages, busy, tSay, sendReply, correctTranscript, addMsg, resetForNewProblem, PH, PHC } = hook;

  const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const tName = () => teacher === 'v' ? 'Vidhaan' : 'Kiran';
  const isMale = () => teacher === 'v';

  // fetch memory on mount, greet
  useEffect(() => {
    api.get('/memory').then(r => setMemory(r.data)).catch(() => {});
    sessInt.current = setInterval(() => {
      setSessElap(e => { if (e + 1 >= sessTotal) { clearInterval(sessInt.current); endSession(true); } return e + 1; });
    }, 1000);
    startSilWatch();
    setTimeout(() => tSay('opening'), 600);
    return () => { clearInterval(sessInt.current); clearInterval(probInt.current); clearInterval(silInt.current); };
  }, []);

  // scroll chat
  useEffect(() => { if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight; }, [messages]);

  const memCtx = memory?.gaps?.length ? `Student's known weak areas: ${memory.gaps.join(', ')}.` : '';

  // silence watch
  const startSilWatch = () => {
    if (silInt.current) clearInterval(silInt.current);
    silSecs.current = 0;
    silInt.current = setInterval(() => {
      if (pauseOn || breakOn || suspended || busy || !probText) return;
      silSecs.current++;
      if (silSecs.current >= 100) { silSecs.current = 0; setSuspended(true); summData.current.avoid++; }
    }, 1000);
  };
  const resetSil = () => { silSecs.current = 0; };

  // problem submit
  const submitProb = async () => {
    const p = probInput.trim();
    if (!p && !setupImg) return;
    const txt = p || '(image problem)';
    setProbText(txt);
    summData.current.probs.push(txt);
    setView('chat');
    resetForNewProblem();
    addMsg('sys', 'problem received — teacher is setting your time limit...');
    if (setupImg) setPendImg(setupImg);
    setSetupImg(null);
    const text = await tSay('prob_received', memCtx);
    // extract timer
    const m = text?.match(/(\d+)\s*min/i);
    const mins = m ? Math.min(Math.max(parseInt(m[1]), 5), 25) : 12;
    const total = mins * 60;
    setProbTotal(total);
    setProbElap(0);
    phaseDone.current = [false, false, false, false];
    if (probInt.current) clearInterval(probInt.current);
    probInt.current = setInterval(() => {
      if (pauseOn || breakOn || suspended) return;
      setProbElap(e => {
        const next = e + 1;
        const frac = next / total;
        setPhase(frac < .25 ? 0 : frac < .5 ? 1 : frac < .75 ? 2 : 3);
        if (frac >= .25 && !phaseDone.current[1]) { phaseDone.current[1] = true; tSay('checkin_1', memCtx); }
        if (frac >= .5 && !phaseDone.current[2]) { phaseDone.current[2] = true; tSay('checkin_2', memCtx); }
        if (frac >= .75 && !phaseDone.current[3]) { phaseDone.current[3] = true; tSay('hint', memCtx); }
        if (next >= total) { clearInterval(probInt.current); tSay('guide', memCtx); }
        return next;
      });
    }, 1000);
    resetSil();
  };

  const handleSend = async () => {
    if (!replyVal.trim() && !pendImg) return;
    const val = replyVal;
    setReplyVal(''); setTranscript(''); resetSil();
    await sendReply(val, pendImg, memCtx);
    setPendImg(null);
    summData.current.gaps = [...new Set([...summData.current.gaps, ...hook.gaps])];
  };

  const reqPause = () => {
    if (pauseOn || pauses >= 3) return;
    const mins = window.prompt(`${tName()} is watching. How many minutes? (max 10)`, '5');
    if (!mins) return;
    const secs = Math.min(Math.max(parseInt(mins) || 5, 1), 10) * 60;
    setPauses(p => p + 1); setPauseOn(true);
    addMsg('sys', `solving pause · ${Math.round(secs / 60)} min`);
    addMsg('teacher', `fine. ${Math.round(secs / 60)} minutes. show me something when you're back.`);
    setTimeout(() => { setPauseOn(false); addMsg('teacher', 'time. what did you get?'); resetSil(); }, secs * 1000);
  };

  const doBreak = () => {
    if (breakOn || breaks >= 2) return;
    setBreaks(b => b + 1); setBreakOn(true);
    addMsg('sys', `break ${breaks + 1}/2 · session timer paused`);
    addMsg('teacher', 'okay. come back soon. press Enter to resume.');
  };
  const resumeBreak = (e) => {
    if (e.key === 'Enter' && breakOn) { setBreakOn(false); addMsg('sys', 'break over'); addMsg('teacher', 'good — where were you?'); resetSil(); }
  };

  // voice
  const toggleMic = (zone) => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) { alert('Use Chrome for voice.'); return; }
    if (isRecording && recZone === zone) { recRef.current?.stop(); return; }
    if (isRecording) recRef.current?.stop();
    setRecZone(zone); setIsRecording(true); setTranscript('');
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new SR(); r.continuous = true; r.interimResults = true; r.lang = 'en-IN';
    recRef.current = r;
    let final = '';
    r.onresult = e => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript + ' ';
        else interim += e.results[i][0].transcript;
      }
      setTranscript((final + interim).trim());
    };
    r.onend = async () => {
      setIsRecording(false);
      if (!final.trim()) return;
      setCorrecting(true);
      const fixed = await correctTranscript(final.trim());
      setCorrecting(false);
      setTranscript(fixed);
      if (zone === 'setup') setProbInput(fixed);
      else setReplyVal(fixed);
    };
    r.start();
  };

  const handleImg = (e, zone) => {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const b64 = ev.target.result.split(',')[1];
      const obj = { b64, mime: file.type, preview: ev.target.result };
      if (zone === 'setup') setSetupImg(obj);
      else setPendImg(obj);
    };
    reader.readAsDataURL(file);
  };

  const endSession = async (timeUp) => {
    clearInterval(sessInt.current); clearInterval(probInt.current); clearInterval(silInt.current);
    const gaps = [...new Set([...summData.current.gaps, ...hook.gaps])];
    // save session to DB
    try {
      await api.post('/sessions', {
        teacher, goal, subject: subj, sessionMins: slen,
        problems: summData.current.probs,
        gapsFound: gaps,
        avoidanceMoments: summData.current.avoid,
        timeSpentSecs: sessElap,
      });
      // update memory
      await api.put('/memory', { gaps, avoidanceCount: summData.current.avoid, preferredTeacher: teacher });
    } catch (e) { console.error('Save error:', e.message); }
    navigate('/summary', { state: { teacher, goal, subj, slen, sessElap, sessTotal, probs: summData.current.probs, gaps, avoid: summData.current.avoid } });
  };

  const doEnd = () => {
    const r = window.prompt('ending early — what happened?\n(cancel to stay)');
    if (r === null) return;
    summData.current.avoid++;
    endSession(false);
  };

  const frac = probTotal ? probElap / probTotal : 0;

  return (
    <div className={styles.page}>
      {/* suspend overlay */}
      {suspended && (
        <div className={styles.overlay}>
          <div className={styles.ovH}>hey — you still there?</div>
          <div className={styles.ovS}>you went quiet. session paused.</div>
          <button className={styles.enterBtn} onClick={() => { setSuspended(false); resetSil(); addMsg('teacher', "good — you're back. where are you with the problem?"); }}>i'm back</button>
        </div>
      )}

      {/* header */}
      <div className={styles.top}>
        <div className={styles.brand}>Crucible<span>.</span></div>
        <div className={styles.tpill}>
          <div className={`${styles.tdot} ${isMale() ? styles.m : ''}`} />
          <span>{tName()}</span>
        </div>
        <div className={styles.sp} />
        <div className={styles.stim}>{fmt(Math.max(sessTotal - sessElap, 0))}</div>
        <span className={`${styles.ptag} ${styles[PHC[phase]]}`}>{PH[phase]}</span>
        <button className={styles.bxs} onClick={doEnd}>end session</button>
      </div>
      <div className={styles.prog}><div className={styles.progf} style={{ width: Math.min(frac * 100, 100) + '%' }} /></div>

      {/* problem bar */}
      {probText && (
        <div className={styles.pbar}>
          <span className={styles.pbarLabel}>problem —</span>
          <strong>{probText.length > 55 ? probText.slice(0, 55) + '…' : probText}</strong>
          {probTotal > 0 && <span className={styles.ptim}>{fmt(Math.max(probTotal - probElap, 0))}</span>}
        </div>
      )}

      {/* chat */}
      <div className={styles.chat} ref={chatRef}>
        {messages.map(m => (
          m.type === 'sys' ? <div key={m.id} className={styles.sys}>{m.text}</div> :
          m.type === 'student' ? <div key={m.id} className={styles.bubS}>{m.text}</div> :
          m.type === 'image' ? <img key={m.id} src={m.text} className={styles.imgBub} alt="student upload" /> :
          m.type === 'thinking' ? <div key={m.id} className={`${styles.bubT} ${isMale() ? styles.mv : ''} ${styles.thinking}`}>thinking…</div> :
          <div key={m.id} className={`${styles.bubT} ${isMale() ? styles.mv : ''}`}>{m.text}</div>
        ))}
      </div>

      {/* input zone */}
      <div className={styles.izone}>
        {view === 'setup' ? (
          <div>
            <textarea className={styles.ta} value={probInput} onChange={e => setProbInput(e.target.value)} placeholder="paste your problem, describe it, or use the mic..." />
            <div className={styles.row}>
              <button className={`${styles.mic} ${isRecording && recZone === 'setup' ? styles.rec : ''}`} onClick={() => toggleMic('setup')}>🎤</button>
              <span className={styles.hint}>teacher sets the time limit based on difficulty</span>
              <label className={styles.bxs} style={{ cursor: 'pointer' }}>📷 image<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImg(e, 'setup')} /></label>
              <button className={styles.bxs} onClick={submitProb}>submit problem →</button>
            </div>
            {setupImg && <img src={setupImg.preview} className={styles.thumb} alt="preview" />}
            {transcript && <div className={`${styles.tr} ${correcting ? styles.correcting : ''}`}>{correcting ? 'correcting…' : transcript}</div>}
          </div>
        ) : (
          <div>
            <div className={styles.ra}>
              <button className={`${styles.mic} ${isRecording && recZone === 'reply' ? styles.rec : ''}`} onClick={() => toggleMic('reply')}>🎤</button>
              <input className={styles.ri} value={replyVal} onChange={e => setReplyVal(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleSend(); resumeBreak(e); }} placeholder="reply to teacher..." />
              <button className={styles.bxs} onClick={handleSend}>send</button>
            </div>
            {transcript && <div className={`${styles.tr} ${correcting ? styles.correcting : ''}`}>{correcting ? 'correcting…' : transcript}</div>}
            {pendImg && <img src={pendImg.preview} className={styles.thumb} alt="preview" />}
            <div className={styles.arow}>
              <button className={styles.bxs} onClick={reqPause} disabled={pauses >= 3 || pauseOn}>⏸ i'm solving</button>
              <button className={styles.bxs} onClick={doBreak} disabled={breaks >= 2 || breakOn}>☕ break ({2 - breaks} left)</button>
              <button className={styles.bxs} onClick={() => { setReplyVal("simpler please — i don't understand"); }}>simpler please</button>
              <label className={styles.bxs} style={{ cursor: 'pointer' }}>📷<input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => handleImg(e, 'reply')} /></label>
              <button className={styles.bxs} onClick={() => { setView('setup'); setProbInput(''); clearInterval(probInt.current); resetForNewProblem(); addMsg('sys', 'new problem — paste below'); }}>+ new problem</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
