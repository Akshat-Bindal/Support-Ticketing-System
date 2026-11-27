import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { CATEGORIES, PRIORITIES, pretty } from '../constants';
import { Ticket } from '../types';

export default function NewTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: '', description: '', category: 'other', priority: 'medium' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setForm({ ...form, [k]: v });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const r = await api.post<{ data: Ticket }>('/tickets', form);
      navigate(`/tickets/${r.data._id}`);
    } catch (err: any) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-head"><h1>New ticket</h1></div>
      <form className="card form" onSubmit={submit}>
        {error && <div className="alert">{error}</div>}
        <label>Title<input value={form.title} onChange={(e) => set('title', e.target.value)} required minLength={3} maxLength={150} /></label>
        <label>Description
          <textarea rows={6} value={form.description} onChange={(e) => set('description', e.target.value)} required minLength={10} />
        </label>
        <div className="row">
          <label>Category
            <select value={form.category} onChange={(e) => set('category', e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
            </select>
          </label>
          <label>Priority
            <select value={form.priority} onChange={(e) => set('priority', e.target.value)}>
              {PRIORITIES.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
            </select>
          </label>
        </div>
        <button className="btn" disabled={busy}>{busy ? 'Submitting…' : 'Submit ticket'}</button>
      </form>
    </>
  );
}
