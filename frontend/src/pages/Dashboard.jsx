import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { API } from '../context/AuthContext';

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [myTasks, setMyTasks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/projects`),
      axios.get(`${API}/tasks/my`)
    ]).then(([p, t]) => {
      setProjects(p.data);
      setMyTasks(t.data);
    }).finally(() => setLoading(false));
  }, []);

  const createProject = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API}/projects`, form);
      setProjects(p => [{ ...res.data, my_role: 'admin', task_count: 0, owner_name: user.name }, ...p]);
      setShowModal(false);
      setForm({ name: '', description: '' });
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create project');
    }
  };

  const overdue = myTasks.filter(t => t.due_date && new Date(t.due_date) < new Date() && t.status !== 'done');
  const todayTasks = myTasks.filter(t => t.status !== 'done').slice(0, 5);

  if (loading) return <div style={{ padding: '2rem', color: 'var(--muted)' }}>Loading...</div>;

  return (
    <div style={{ padding: '2rem', maxWidth: '1100px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
        <div>
          <h2 style={{ fontSize: '1.7rem', marginBottom: '0.25rem' }}>Good day, {user?.name?.split(' ')[0]} 👋</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{projects.length} projects · {myTasks.filter(t => t.status !== 'done').length} tasks pending</p>
        </div>
        <button className="btn-primary" onClick={() => setShowModal(true)}>+ New Project</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1rem', marginBottom: '2rem' }}>
        {[
          { label: 'Total Projects', value: projects.length, color: 'var(--accent)' },
          { label: 'Active Tasks', value: myTasks.filter(t => t.status === 'in_progress').length, color: 'var(--yellow)' },
          { label: 'Completed', value: myTasks.filter(t => t.status === 'done').length, color: 'var(--green)' },
          { label: 'Overdue', value: overdue.length, color: 'var(--red)' },
        ].map(s => (
          <div key={s.label} className="card" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: s.color, fontFamily: 'Syne, sans-serif' }}>{s.value}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.25rem' }}>{s.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
        {/* Projects */}
        <div>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Projects</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {projects.length === 0 && (
              <div className="card" style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                No projects yet. Create your first one!
              </div>
            )}
            {projects.map(p => (
              <div key={p.id} className="card" style={{ cursor: 'pointer', transition: 'border-color 0.15s' }}
                onClick={() => navigate(`/project/${p.id}`)}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{p.name}</div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{p.description || 'No description'}</div>
                  </div>
                  <span className={`badge badge-${p.my_role}`}>{p.my_role}</span>
                </div>
                <div style={{ marginTop: '0.75rem', fontSize: '0.8rem', color: 'var(--muted)', display: 'flex', gap: '1rem' }}>
                  <span>👤 {p.owner_name}</span>
                  <span>📋 {p.task_count} tasks</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* My Tasks */}
        <div>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>My Tasks</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {todayTasks.length === 0 && (
              <div className="card" style={{ textAlign: 'center', color: 'var(--muted)', padding: '2rem' }}>
                No pending tasks 🎉
              </div>
            )}
            {todayTasks.map(t => (
              <div key={t.id} className="card" style={{ cursor: 'pointer' }} onClick={() => navigate(`/project/${t.project_id}`)}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 500, marginBottom: '0.25rem', fontSize: '0.9rem' }}>{t.title}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{t.project_name}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                    <span className={`badge badge-${t.priority}`}>{t.priority}</span>
                    <span className={`badge badge-${t.status}`}>{t.status.replace('_', ' ')}</span>
                  </div>
                </div>
                {t.due_date && (
                  <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: new Date(t.due_date) < new Date() ? 'var(--red)' : 'var(--muted)' }}>
                    Due: {new Date(t.due_date).toLocaleDateString()}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Create Project Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ width: '100%', maxWidth: '440px', padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>New Project</h3>
            <form onSubmit={createProject}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Project Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Website Redesign" required />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="What's this project about?" rows={3} style={{ resize: 'vertical' }} />
              </div>
              {error && <p className="error" style={{ marginBottom: '1rem' }}>{error}</p>}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">Create Project</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
