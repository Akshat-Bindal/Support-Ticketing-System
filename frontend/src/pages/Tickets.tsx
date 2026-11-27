import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import Badge from '../components/Badge';
import { CATEGORIES, PRIORITIES, STATUSES, fmt, pretty } from '../constants';
import { Owner, Pagination, Ticket } from '../types';

export default function Tickets() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', category: '' });
  const [search, setSearch] = useState(''); // debounced copy of filters.search
  const [page, setPage] = useState(1);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => { setSearch(filters.search); setPage(1); }, 350);
    return () => clearTimeout(t);
  }, [filters.search]);

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), limit: '10' });
    if (search) params.set('search', search);
    (['status', 'priority', 'category'] as const).forEach((k) => filters[k] && params.set(k, filters[k]));

    setLoading(true);
    setError('');
    api.get<{ data: Ticket[]; pagination: Pagination }>(`/tickets?${params}`)
      .then((r) => { setTickets(r.data); setPagination(r.pagination); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [page, search, filters.status, filters.priority, filters.category]);

  const setFilter = (key: 'status' | 'priority' | 'category', value: string) => {
    setFilters({ ...filters, [key]: value });
    setPage(1);
  };

  return (
    <>
      <div className="page-head">
        <h1>{isAdmin ? 'All tickets' : 'My tickets'}</h1>
        {!isAdmin && <Link className="btn" to="/tickets/new">+ New ticket</Link>}
      </div>

      <div className="card filters">
        <input placeholder="Search title or description…" value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
        <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
        </select>
        <select value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
        </select>
        <select value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>{isAdmin && <th>Raised by</th>}<th>Category</th><th>Priority</th><th>Status</th><th>Created</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={6} className="muted pad">Loading…</td></tr>}
            {!loading && tickets.length === 0 && <tr><td colSpan={6} className="muted pad">No tickets found.</td></tr>}
            {!loading && tickets.map((t) => (
              <tr key={t._id}>
                <td><Link to={`/tickets/${t._id}`} className="link">{t.title}</Link></td>
                {isAdmin && <td>{(t.createdBy as Owner).name}</td>}
                <td>{pretty(t.category)}</td>
                <td><Badge kind="priority" value={t.priority} /></td>
                <td><Badge kind="status" value={t.status} /></td>
                <td className="muted">{fmt(t.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 1 && (
        <div className="pager">
          <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>← Prev</button>
          <span className="muted">Page {pagination.page} of {pagination.totalPages} · {pagination.total} tickets</span>
          <button className="btn small ghost" disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}>Next →</button>
        </div>
      )}
    </>
  );
}
