import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: '220px', background: 'var(--bg2)', borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column', padding: '1.5rem 1rem', flexShrink: 0
      }}>
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.3rem', color: 'var(--accent)', fontFamily: 'Syne, sans-serif' }}>
            ⚡ TaskFlow
          </h1>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flex: 1 }}>
          <NavLink to="/" end style={({ isActive }) => ({
            padding: '0.6rem 0.8rem', borderRadius: '8px', fontSize: '0.9rem', fontWeight: 500,
            color: isActive ? '#fff' : 'var(--muted)',
            background: isActive ? 'var(--accent)' : 'transparent',
            transition: 'all 0.15s'
          })}>
            🏠 Dashboard
          </NavLink>
        </nav>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>
            {user?.name}
          </div>
          <button className="btn-secondary" style={{ width: '100%', fontSize: '0.8rem' }} onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, overflow: 'auto', background: 'var(--bg)' }}>
        <Outlet />
      </main>
    </div>
  );
}
