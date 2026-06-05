import { useRef, useState, useCallback } from 'react';
import api from '../utils/api';

const MODEL = 'claude-sonnet-4-20250514';
const PH = ['silent', 'check-in', 'hints', 'guide'];
const PHC = ['ph0', 'ph1', 'ph2', 'ph3'];

const TOPICS = [
  'hashmap','binary search','two pointer','recursion','dynamic programming',
  'graph','bfs','dfs','sorting','linked list','tree','heap','stack','queue',
  'time complexity','space complexity','backtracking','greedy','sliding window',
  'prefix sum','memoization','bit manipulation','trie','union find',
];
const GAP_SIGNALS = [
  "don't know","didn't know","weren't sure","seems like you","revisit",
  "revise","review","gap","misunderstood","confused about","unclear on",
];

export default function useTeacher({ teacher, goal, subj, probText }) {
  const [messages, setMessages] = useState([]);
  const [phase, setPhase] = useState(0);
  const [busy, setBusy] = useState(false);
  const histRef = useRef([]);
  const phaseDoneRef = useRef([false, false, false, false]);
  const gaps = useRef([]);

  const tName = () => (teacher === 'v' ? 'Vidhaan' : 'Kiran');
  const isMale = () => teacher === 'v';

  const addMsg = useCallback((type, text) => {
    setMessages(prev => [...prev, { type, text, id: Date.now() + Math.random() }]);
  }, []);

  const callClaude = useCallback(async (system, msgs) => {
    const { data } = await api.post('/chat', { model: MODEL, max_tokens: 1000, system, messages: msgs });
    return data.content?.map(b => b.text || '').join('').trim() || '';
  }, []);

  const buildMsgs = useCallback((userMsg) => {
    const base = histRef.current.slice(-14).map(m => ({
      role: m.r === 't' ? 'assistant' : 'user',
      content: m.c,
    }));
    if (!base.length) return [{ role: 'user', content: userMsg }];
    if (base[0].role === 'assistant') base.unshift({ role: 'user', content: 'session started' });
    base.push({ role: 'user', content: userMsg });
    return base;
  }, []);

  const buildMsgsWithImg = useCallback((val, img) => {
    const base = histRef.current.slice(-14).map(m => ({
      role: m.r === 't' ? 'assistant' : 'user',
      content: m.c,
    }));
    if (!base.length || base[0].role === 'assistant')
      base.unshift({ role: 'user', content: 'session started' });
    const content = [];
    if (img) content.push({ type: 'image', source: { type: 'base64', media_type: img.mime, data: img.b64 } });
    if (val) content.push({ type: 'text', text: val });
    if (!content.length) content.push({ type: 'text', text: 'student sent image' });
    base.push({ role: 'user', content: content.length === 1 && content[0].type === 'text' ? content[0].text : content });
    return base;
  }, []);

  const parseGaps = useCallback((text) => {
    if (!text) return;
    const lo = text.toLowerCase();
    if (GAP_SIGNALS.some(s => lo.includes(s))) {
      const found = TOPICS.filter(t => lo.includes(t));
      if (found.length) gaps.current = [...new Set([...gaps.current, ...found])];
    }
  }, []);

  const getSys = useCallback((memCtx = '') => {
    return `You are ${tName()}, a ${isMale() ? 'male' : 'female'} AI teacher on Crucible, a pressure-based learning app. Your personality: strict but genuinely caring, direct, never condescending, uses Socratic questioning, adapts language when student says "simpler". RULES: (1) NEVER give full answers. (2) Ask guiding questions. (3) Keep replies short — max 3 sentences, conversational. (4) If student goes wrong direction, ask them to prove approach with a specific example. (5) If student asks a basic concept question, explain briefly then redirect. (6) Never shame. Problem: "${probText || 'not set yet'}". Subject: ${subj}. ${memCtx}`;
  }, [teacher, probText, subj]);

  const tSay = useCallback(async (trigger, memCtx = '') => {
    if (busy) return;
    setBusy(true);
    addMsg('thinking', '');

    const triggerMap = {
      opening: `Greet the student as ${tName()} starting a tutoring session. Be warm but brief. Tell them to paste their problem below. 2 sentences max. Sound like a real teacher, not a bot.`,
      prob_received: `Student submitted: "${probText}". Do three things: (1) briefly acknowledge, (2) set a time limit — pick 8-25 mins based on difficulty and say "I'm giving you X minutes" explicitly, (3) ask how they're thinking of approaching it — casual phrasing. 3 sentences max.`,
      checkin_1: `25% of problem time is up on "${probText}". Check in — what have they tried, where are they? Direct and slightly impatient. 1-2 sentences.`,
      checkin_2: `Half the time is gone on "${probText}". Ask sharply where exactly they're stuck. Expect specifics. 1-2 sentences.`,
      hint: `75% of time up on "${probText}". Give ONE concrete hint — not the answer. Ask what they think the next step is. 2 sentences.`,
      guide: `Time nearly up on "${probText}". Ask what they got. Socratic walkthrough if stuck — questions only. 2-3 sentences.`,
      silence: `Student went quiet on "${probText}". Call them back. Ask what's blocking — be human. 1-2 sentences.`,
    };

    const msgs = buildMsgs(triggerMap[trigger] || trigger);
    try {
      const text = await callClaude(getSys(memCtx), msgs);
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 && m.type === 'thinking' ? { ...m, type: 'teacher', text } : m
      ));
      histRef.current.push({ r: 't', c: text });
      parseGaps(text);
      return text;
    } catch (e) {
      setMessages(prev => prev.filter(m => m.type !== 'thinking'));
      addMsg('teacher', '(connection issue — check backend is running)');
    } finally {
      setBusy(false);
    }
  }, [busy, teacher, probText, subj, buildMsgs, callClaude, getSys, parseGaps, addMsg]);

  const sendReply = useCallback(async (val, img, memCtx = '') => {
    if (!val && !img) return;
    if (img) addMsg('image', img.preview);
    if (val) { addMsg('student', val); histRef.current.push({ r: 's', c: val }); }
    const frac_hint = 'mid';
    const msgs = buildMsgsWithImg(val, img);
    addMsg('thinking', '');
    setBusy(true);
    const sys = `You are ${tName()}, strict but caring teacher. Problem: "${probText}". Subject: ${subj}. RULES: (1) Never give full answer. (2) Socratic questions. (3) Max 3 sentences. (4) If "simpler" — use analogy. (5) If wrong direction, ask to prove approach with a counterexample. (6) Brief concept explanations OK then redirect. ${memCtx}`;
    try {
      const text = await callClaude(sys, msgs);
      setMessages(prev => prev.map((m, i) =>
        i === prev.length - 1 && m.type === 'thinking' ? { ...m, type: 'teacher', text } : m
      ));
      histRef.current.push({ r: 't', c: text });
      parseGaps(text);
    } catch (e) {
      setMessages(prev => prev.filter(m => m.type !== 'thinking'));
      addMsg('teacher', '(connection issue)');
    } finally {
      setBusy(false);
    }
  }, [teacher, probText, subj, buildMsgsWithImg, callClaude, parseGaps, addMsg]);

  const correctTranscript = useCallback(async (raw) => {
    try {
      const { data } = await api.post('/chat', {
        model: MODEL, max_tokens: 200,
        messages: [{ role: 'user', content: `Fix ONLY garbled technical terms in this transcript. Context: "${probText || 'DSA/programming'}", subject: ${subj}. Return ONLY corrected text.\n\nTranscript: ${raw}` }]
      });
      return data.content?.[0]?.text?.trim() || raw;
    } catch { return raw; }
  }, [probText, subj]);

  const resetForNewProblem = useCallback(() => {
    histRef.current = [];
    phaseDoneRef.current = [false, false, false, false];
    setPhase(0);
    setMessages([]);
  }, []);

  return {
    messages, phase, busy, gaps: gaps.current,
    phaseDoneRef, tSay, sendReply, correctTranscript,
    addMsg, resetForNewProblem,
    PH, PHC,
  };
}
