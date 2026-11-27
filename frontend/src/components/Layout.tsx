import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../auth';
import Notifications from './Notifications';

export default function Layout() {
  const { user, logout } = useAuth();
  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <span className="brand">🎫 Helpdesk</span>
          <nav>
            <NavLink to="/" end>{user?.role === 'admin' ? 'All tickets' : 'My tickets'}</NavLink>
            {user?.role === 'user' && <NavLink to="/tickets/new">New ticket</NavLink>}
            {user?.role === 'admin' && <NavLink to="/dashboard">Dashboard</NavLink>}
          </nav>
          <div className="nav-right">
            <Notifications />
            <span className="who">{user?.name} <em>{user?.role}</em></span>
            <button className="btn small ghost" onClick={logout}>Log out</button>
          </div>
        </div>
      </header>
      <main className="container"><Outlet /></main>
    </>
  );
}
