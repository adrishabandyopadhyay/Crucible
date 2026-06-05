import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import styles from './Summary.module.css';

export default function Summary() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const { teacher, goal, subj, slen, sessElap, sessTotal, probs, gaps, avoid } = state || {};

  const fmt = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const tName = teacher === 'v' ? 'Vidhaan' : 'Kiran';
  const uniq = arr => [...new Set(arr || [])];

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>Crucible<span>.</span></div>
        <div className={styles.h}>session complete</div>
        <div className={styles.sub}>goal: "{goal}"</div>

        <div className={styles.sec}>
          <div className={styles.lbl}>teacher</div>
          <div className={styles.val}>{tName} · {subj}</div>
        </div>
        <div className={styles.sec}>
          <div className={styles.lbl}>time spent</div>
          <div className={styles.val}>{fmt(sessElap)} of {fmt(sessTotal)} used</div>
        </div>
        <div className={styles.sec}>
          <div className={styles.lbl}>problems attempted</div>
          <div className={styles.val}>{probs?.length ? probs.map((p, i) => `${i + 1}. ${p.slice(0, 70)}`).join('\n') : 'none submitted'}</div>
        </div>
        <div className={styles.sec}>
          <div className={styles.lbl}>concept gaps flagged</div>
          <div>{uniq(gaps).length ? uniq(gaps).map(g => <span key={g} className={`${styles.tag} ${styles.bad}`}>{g}</span>) : <span className={styles.none}>none flagged — good session</span>}</div>
        </div>
        <div className={styles.sec}>
          <div className={styles.lbl}>avoidance moments</div>
          <div className={styles.val}>{avoid ? `${avoid} moment(s) — worth noting` : 'clean session, no early exits'}</div>
        </div>
        <div className={styles.sec}>
          <div className={styles.lbl}>revise these topics</div>
          <div>{uniq(gaps).length ? uniq(gaps).map(r => <span key={r} className={styles.tag}>{r}</span>) : <span className={styles.none}>nothing flagged</span>}</div>
        </div>

        <div className={styles.btns}>
          <button className={styles.btn} onClick={() => navigate('/')}>new session</button>
        </div>
      </div>
    </div>
  );
}
