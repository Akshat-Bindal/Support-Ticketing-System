import { useEffect, useState } from 'react';
import { api } from '../api';
import { CATEGORIES, PRIORITIES, STATUSES, pretty } from '../constants';
import { Stats } from '../types';

function Bars({ title, data, keys }: { title: string; data: Record<string, number>; keys: string[] }) {
  const max = Math.max(1, ...keys.map((k) => data[k] || 0));
  return (
    <div className="card">
      <h2>{title}</h2>
      {keys.map((k) => (
        <div key={k} className="bar-row">
          <span className="bar-label">{pretty(k)}</span>
          <div className="bar-track"><div className="bar-fill" style={{ width: `${((data[k] || 0) / max) * 100}%` }} /></div>
          <span className="bar-num">{data[k] || 0}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<{ data: Stats }>('/admin/stats').then((r) => setStats(r.data)).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert">{error}</div>;
  if (!stats) return <div className="center">Loading…</div>;

  return (
    <>
      <div className="page-head"><h1>Dashboard</h1></div>
      <div className="stat-grid">
        <div className="card stat"><span>Total tickets</span><strong>{stats.total}</strong></div>
        <div className="card stat"><span>Open</span><strong>{stats.byStatus.open || 0}</strong></div>
        <div className="card stat"><span>In progress</span><strong>{stats.byStatus.in_progress || 0}</strong></div>
        <div className="card stat"><span>Resolved</span><strong>{stats.byStatus.resolved || 0}</strong></div>
      </div>
      <div className="grid-3">
        <Bars title="By status" data={stats.byStatus} keys={STATUSES} />
        <Bars title="By priority" data={stats.byPriority} keys={PRIORITIES} />
        <Bars title="By category" data={stats.byCategory} keys={CATEGORIES} />
      </div>
    </>
  );
}
