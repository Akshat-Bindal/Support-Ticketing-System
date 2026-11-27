import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { fmt } from '../constants';
import { AppNotification } from '../types';

export default function Notifications() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(async () => {
    try {
      const r = await api.get<{ unread: number; data: AppNotification[] }>('/notifications');
      setItems(r.data);
      setUnread(r.unread);
    } catch { /* ignore polling errors */ }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [load]);

  const openNotification = async (n: AppNotification) => {
    if (!n.read) await api.patch(`/notifications/${n._id}/read`).catch(() => {});
    setOpen(false);
    load();
    navigate(`/tickets/${n.ticket}`);
  };

  return (
    <div className="notif">
      <button className="icon-btn" onClick={() => { setOpen(!open); load(); }} aria-label="Notifications">
        🔔{unread > 0 && <span className="dot">{unread}</span>}
      </button>
      {open && (
        <div className="dropdown">
          {items.length === 0 && <p className="muted pad">No notifications yet</p>}
          {items.map((n) => (
            <button key={n._id} className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openNotification(n)}>
              <span>{n.message}</span>
              <small className="muted">{fmt(n.createdAt)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
