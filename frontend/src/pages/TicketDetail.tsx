import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import Badge from '../components/Badge';
import { CATEGORIES, PRIORITIES, STATUSES, fmt, pretty } from '../constants';
import { Activity, Comment, Owner, Priority, Status, Ticket } from '../types';

const describe = (a: Activity): string => {
  switch (a.action) {
    case 'TICKET_CREATED': return 'created the ticket';
    case 'TICKET_UPDATED': return `updated ${Object.keys(a.meta?.changes || {}).join(', ') || 'the ticket'}`;
    case 'STATUS_CHANGED': return `changed status from ${pretty(a.meta?.from ?? '?')} to ${pretty(a.meta?.to ?? '?')}`;
    case 'COMMENT_ADDED': return 'added a comment';
    case 'TICKET_RESOLVED': return 'marked the ticket as resolved';
    default: return a.action.toLowerCase().replace(/_/g, ' ');
  }
};

export default function TicketDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activity, setActivity] = useState<Activity[]>([]);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', category: 'other', priority: 'medium' });

  const loadActivity = useCallback(
    () => api.get<{ data: Activity[] }>(`/tickets/${id}/activity`).then((r) => setActivity(r.data)).catch(() => {}),
    [id]
  );

  const load = useCallback(async () => {
    try {
      const [t, c] = await Promise.all([
        api.get<{ data: Ticket }>(`/tickets/${id}`),
        api.get<{ data: Comment[] }>(`/tickets/${id}/comments`),
      ]);
      setTicket(t.data);
      setComments(c.data);
      loadActivity();
    } catch (e: any) {
      setError(e.message);
    }
  }, [id, loadActivity]);

  useEffect(() => { load(); }, [load]);

  // Event listeners write the activity log asynchronously, so refresh it again shortly after an action.
  const afterAction = async () => {
    await load();
    setTimeout(loadActivity, 700);
  };

  const run = async (fn: () => Promise<unknown>) => {
    setActionError('');
    try { await fn(); await afterAction(); } catch (e: any) { setActionError(e.message); }
  };

  if (error) return <div className="alert">{error} <Link to="/" className="link">Back to tickets</Link></div>;
  if (!ticket) return <div className="center">Loading…</div>;

  const owner = ticket.createdBy as Owner;
  const isOwner = owner._id === user?._id;
  const canEdit = isOwner && ticket.status === 'open';
  const canDelete = isAdmin || canEdit;

  const startEdit = () => {
    setForm({ title: ticket.title, description: ticket.description, category: ticket.category, priority: ticket.priority });
    setEditing(true);
  };

  const saveEdit = (e: FormEvent) => {
    e.preventDefault();
    run(async () => { await api.put(`/tickets/${id}`, form); setEditing(false); });
  };

  const remove = async () => {
    if (!confirm('Delete this ticket and its comments? This cannot be undone.')) return;
    setActionError('');
    try { await api.del(`/tickets/${id}`); navigate('/'); } catch (e: any) { setActionError(e.message); }
  };

  const addComment = (e: FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    run(async () => { await api.post(`/tickets/${id}/comments`, { message }); setMessage(''); });
  };

  return (
    <>
      <Link to="/" className="link back">← Back to tickets</Link>
      {actionError && <div className="alert">{actionError}</div>}

      <div className="layout-2">
        <div>
          <div className="card">
            {!editing ? (
              <>
                <div className="page-head">
                  <h1>{ticket.title}</h1>
                  <div className="btn-row">
                    {canEdit && <button className="btn small ghost" onClick={startEdit}>Edit</button>}
                    {canDelete && <button className="btn small danger" onClick={remove}>Delete</button>}
                  </div>
                </div>
                <div className="meta">
                  <Badge kind="status" value={ticket.status} />
                  <Badge kind="priority" value={ticket.priority} />
                  <span className="muted">{pretty(ticket.category)}</span>
                </div>
                <p className="desc">{ticket.description}</p>
                <p className="muted small-text">
                  Raised by <strong>{owner.name}</strong> · {fmt(ticket.createdAt)}
                  {ticket.resolvedAt && <> · Resolved {fmt(ticket.resolvedAt)}</>}
                </p>
                {isOwner && ticket.status !== 'open' && <p className="muted small-text">This ticket can no longer be edited because it is no longer open.</p>}
              </>
            ) : (
              <form className="form" onSubmit={saveEdit}>
                <label>Title<input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required minLength={3} /></label>
                <label>Description<textarea rows={5} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required minLength={10} /></label>
                <div className="row">
                  <label>Category
                    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{pretty(c)}</option>)}
                    </select>
                  </label>
                  <label>Priority
                    <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                      {PRIORITIES.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
                    </select>
                  </label>
                </div>
                <div className="btn-row">
                  <button className="btn">Save changes</button>
                  <button type="button" className="btn ghost" onClick={() => setEditing(false)}>Cancel</button>
                </div>
              </form>
            )}
          </div>

          <div className="card">
            <h2>Comments ({comments.length})</h2>
            {comments.length === 0 && <p className="muted">No comments yet.</p>}
            {comments.map((c) => (
              <div key={c._id} className={`comment ${c.authorRole === 'admin' ? 'staff' : ''}`}>
                <div className="comment-head">
                  <strong>{c.author?.name ?? 'Unknown'}</strong>
                  {c.authorRole === 'admin' && <span className="badge staff-tag">Support</span>}
                  <span className="muted small-text">{fmt(c.createdAt)}</span>
                </div>
                <p>{c.message}</p>
              </div>
            ))}
            <form className="form" onSubmit={addComment}>
              <textarea rows={3} placeholder={isAdmin ? 'Reply to this ticket…' : 'Add a comment…'} value={message}
                onChange={(e) => setMessage(e.target.value)} maxLength={2000} />
              <div><button className="btn" disabled={!message.trim()}>Post comment</button></div>
            </form>
          </div>
        </div>

        <aside>
          {isAdmin && (
            <div className="card">
              <h2>Manage</h2>
              <label>Status
                <select value={ticket.status} onChange={(e) => run(() => api.patch(`/tickets/${id}/status`, { status: e.target.value as Status }))}>
                  {STATUSES.map((s) => <option key={s} value={s}>{pretty(s)}</option>)}
                </select>
              </label>
              <label>Priority
                <select value={ticket.priority} onChange={(e) => run(() => api.patch(`/tickets/${id}/priority`, { priority: e.target.value as Priority }))}>
                  {PRIORITIES.map((p) => <option key={p} value={p}>{pretty(p)}</option>)}
                </select>
              </label>
              <p className="muted small-text">Raised by {owner.name} ({owner.email})</p>
            </div>
          )}

          <div className="card">
            <h2>Activity</h2>
            {activity.length === 0 && <p className="muted">No activity yet.</p>}
            <ul className="timeline">
              {activity.map((a) => (
                <li key={a._id}>
                  <span><strong>{a.actor?.name ?? 'Someone'}</strong> {describe(a)}</span>
                  <small className="muted">{fmt(a.createdAt)}</small>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </>
  );
}
