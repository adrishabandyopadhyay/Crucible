import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import styles from './Welcome.module.css';

export default function Welcome() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [teacher, setTeacher] = useState(null);
  const [goal, setGoal] = useState('');
  const [slen, setSlen] = useState('60');
  const [subj, setSubj] = useState('DSA / coding');
  const [memory, setMemory] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    api.get('/memory').then(r => setMemory(r.data)).catch(() => {});
    api.get('/sessions').then(r => setHistory(r.data)).catch(() => {});
  }, []);

  const canStart = teacher && goal.trim();

  const start = () => {
    navigate('/session', { state: { teacher, goal, slen: parseInt(slen), subj } });
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.brand}>Crucible<span>.</span></div>
        <div className={styles.userRow}>
          <span className={styles.username}>{user?.name}</span>
          <button className={styles.logoutBtn} onClick={logout}>logout</button>
        </div>
      </div>

      <div className={styles.main}>
        {memory?.gaps?.length > 0 && (
          <div className={styles.memBanner}>
            <strong>remembered from last time:</strong> you struggled with {memory.gaps.slice(0, 3).join(', ')}.
          </div>
        )}

        <span className={styles.seclbl}>choose your teacher</span>
        <div className={styles.tcRow}>
          {[
            { id: 'v', name: 'Vidhaan', sub: 'strict, sharp, fair', color: '#1a1a1a' },
            { id: 'k', name: 'Kiran', sub: 'warm, direct, relentless', color: '#c0392b' },
          ].map(t => (
            <div
              key={t.id}
              className={`${styles.tc} ${teacher === t.id ? styles.sel : ''}`}
              onClick={() => setTeacher(t.id)}
            >
              <div className={styles.av} style={{ background: t.color }}>{t.name[0]}</div>
              <div className={styles.tn}>{t.name}</div>
              <div className={styles.ts}>{t.sub}</div>
            </div>
          ))}
        </div>

        <div className={styles.fg}>
          <label>what's your goal today?</label>
          <input value={goal} onChange={e => setGoal(e.target.value)} placeholder="e.g. solve 2 DSA problems, understand binary search..." />
        </div>

        <div className={styles.frow}>
          <div className={styles.fg}>
            <label>session length</label>
            <select value={slen} onChange={e => setSlen(e.target.value)}>
              <option value="30">30 min</option>
              <option value="60">1 hour</option>
              <option value="90">1.5 hours</option>
              <option value="120">2 hours</option>
            </select>
          </div>
          <div className={styles.fg}>
            <label>subject</label>
            <select value={subj} onChange={e => setSubj(e.target.value)}>
              <option>DSA / coding</option>
              <option>math / ML theory</option>
              <option>general concept</option>
              <option>exam question</option>
            </select>
          </div>
        </div>

        <button className={styles.enterBtn} onClick={start} disabled={!canStart}>
          enter the crucible
        </button>

        {history.length > 0 && (
          <div className={styles.history}>
            <div className={styles.histTitle}>recent sessions</div>
            {history.slice(0, 5).map(s => (
              <div key={s._id} className={styles.histItem}>
                <span className={styles.histGoal}>{s.goal}</span>
                <span className={styles.histMeta}>{s.subject} · {s.problems.length} problem(s) · {new Date(s.completedAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
