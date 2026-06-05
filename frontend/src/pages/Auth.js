import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from './Auth.module.css';

export default function Auth() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handle = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <div className={styles.brand}>Crucible<span>.</span></div>
        <div className={styles.tagline}>where pressure becomes understanding</div>
        <div className={styles.tabs}>
          <button className={mode === 'login' ? styles.active : ''} onClick={() => setMode('login')}>login</button>
          <button className={mode === 'register' ? styles.active : ''} onClick={() => setMode('register')}>register</button>
        </div>
        <form onSubmit={handle} className={styles.form}>
          {mode === 'register' && (
            <input placeholder="your name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          )}
          <input type="email" placeholder="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
          <input type="password" placeholder="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required />
          {error && <div className={styles.error}>{error}</div>}
          <button type="submit" disabled={loading}>{loading ? 'loading...' : mode}</button>
        </form>
      </div>
    </div>
  );
}
