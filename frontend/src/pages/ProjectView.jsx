import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../context/AuthContext';
import { useAuth } from '../context/AuthContext';

const STATUSES = ['todo', 'in_progress', 'done'];
const STATUS_LABELS = { todo: 'To Do', in_progress: 'In Progress', done: 'Done' };

export default function ProjectView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [tab, setTab] = useState('board');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', status: 'todo', priority: 'medium', due_date: '', assigned_to: '' });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('member');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const isAdmin = project?.my_role === 'admin';

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/projects/${id}`),
      axios.get(`${API}/tasks/project/${id}`),
      axios.get(`${API}/teams/${id}/members`),
      axios.get(`${API}/auth/users`)
    ]).then(([p, t, m, u]) => {
      setProject(p.data);
      setTasks(t.data);
      setMembers(m.data);
      setAllUsers(u.data);
    }).catch(() => navigate('/')).finally(() => setLoading(false));
  }, [id]);

  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ title: '', description: '', status: 'todo', priority: 'medium', due_date: '', assigned_to: '' });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditTask(task);
    setTaskForm({
      title: task.title, description: task.description || '', status: task.status,
      priority: task.priority, due_date: task.due_date ? task.due_date.split('T')[0] : '',
      assigned_to: task.assigned_to || ''
    });
    setShowTaskModal(true);
  };

  const saveTask = async (e) => {
    e.preventDefault(); setError('');
    try {
      const payload = { ...taskForm, project_id: id, assigned_to: taskForm.assigned_to || null };
      if (editTask) {
        const res = await axios.put(`${API}/tasks/${editTask.id}`, payload);
        setTasks(ts => ts.map(t => t.id === editTask.id ? { ...res.data, assigned_to_name: allUsers.find(u => u.id == res.data.assigned_to)?.name } : t));
      } else {
        const res = await axios.post(`${API}/tasks`, payload);
        setTasks(ts => [{ ...res.data, assigned_to_name: allUsers.find(u => u.id == res.data.assigned_to)?.name }, ...ts]);
      }
      setShowTaskModal(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save task');
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Delete this task?')) return;
    try {
      await axios.delete(`${API}/tasks/${taskId}`);
      setTasks(ts => ts.filter(t => t.id !== taskId));
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const quickStatusChange = async (task, newStatus) => {
    try {
      const res = await axios.put(`${API}/tasks/${task.id}`, { ...task, status: newStatus, due_date: task.due_date ? task.due_date.split('T')[0] : null });
      setTasks(ts => ts.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch {}
  };

  const addMember = async (e) => {
    e.preventDefault(); setError('');
    try {
      await axios.post(`${API}/teams/${id}/members`, { email: memberEmail, role: memberRole });
      const res = await axios.get(`${API}/teams/${id}/members`);
      setMembers(res.data);
      setMemberEmail(''); setMemberRole('member');
    } catch (err) { setError(err.response?.data?.error || 'Failed to add member'); }
  };

  const removeMember = async (userId) => {
    if (!confirm('Remove member?')) return;
    try {
      await axios.delete(`${API}/teams/${id}/members/${userId}`);
      setMembers(m => m.filter(mem => mem.id !== userId));
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  const deleteProject = async () => {
    if (!confirm(`Delete "${project.name}"? This cannot be undone.`)) return;
    try {
      await axios.delete(`${API}/projects/${id}`);
      navigate('/');
    } catch (err) { alert(err.response?.data?.error || 'Failed'); }
  };

  if (loading) return <div style={{ padding: '2rem', color: 'var(--muted)' }}>Loading...</div>;
  if (!project) return null;

  const tasksByStatus = STATUSES.reduce((acc, s) => ({ ...acc, [s]: tasks.filter(t => t.status === s) }), {});

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
        <div>
          <button onClick={() => navigate('/')} style={{ background: 'none', border: 'none', color: 'var(--muted)', fontSize: '0.85rem', padding: 0, marginBottom: '0.5rem', cursor: 'pointer' }}>
            ← Back to Dashboard
          </button>
          <h2 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>{project.name}</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>{project.description || 'No description'} · <span className={`badge badge-${project.my_role}`}>{project.my_role}</span></p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {isAdmin && <button className="btn-secondary" onClick={() => setShowTeamModal(true)}>👥 Manage Team</button>}
          <button className="btn-primary" onClick={openCreateTask}>+ Add Task</button>
          {isAdmin && <button className="btn-danger" onClick={deleteProject}>Delete</button>}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
        {['board', 'list', 'team'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            background: tab === t ? 'var(--accent)' : 'transparent',
            color: tab === t ? '#fff' : 'var(--muted)',
            border: 'none', padding: '0.4rem 1rem', borderRadius: '6px', fontWeight: 500, fontSize: '0.85rem', cursor: 'pointer'
          }}>
            {t === 'board' ? '📋 Board' : t === 'list' ? '📃 List' : '👥 Team'}
          </button>
        ))}
      </div>

      {/* Board View */}
      {tab === 'board' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
          {STATUSES.map(status => (
            <div key={status}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <h4 style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--muted)' }}>{STATUS_LABELS[status]}</h4>
                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{tasksByStatus[status].length}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', minHeight: '100px' }}>
                {tasksByStatus[status].map(task => (
                  <div key={task.id} className="card" style={{ padding: '1rem' }}>
                    <div style={{ fontWeight: 500, marginBottom: '0.4rem', fontSize: '0.9rem' }}>{task.title}</div>
                    {task.description && <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>{task.description.slice(0, 80)}{task.description.length > 80 ? '…' : ''}</div>}
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                      <span className={`badge badge-${task.priority}`}>{task.priority}</span>
                      {task.assigned_to_name && <span style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>👤 {task.assigned_to_name}</span>}
                    </div>
                    {task.due_date && (
                      <div style={{ fontSize: '0.75rem', color: new Date(task.due_date) < new Date() && task.status !== 'done' ? 'var(--red)' : 'var(--muted)', marginBottom: '0.5rem' }}>
                        📅 {new Date(task.due_date).toLocaleDateString()}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.5rem' }}>
                      {status !== 'todo' && <button onClick={() => quickStatusChange(task, STATUSES[STATUSES.indexOf(status) - 1])} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '4px', padding: '0.2rem 0.5rem', fontSize: '0.7rem', color: 'var(--muted)', cursor: 'pointer' }}>←</button>}
                      {status !== 'done' && <button onClick={() => quickStatusChange(task, STATUSES[STATUSES.indexOf(status) + 1])} style={{ background: 'var(--bg3)', border: '1px solid var(--border)', borderRadius: '4px', padding: '0.2rem 0.5rem', fontSize: '0.7rem', color: 'var(--accent)', cursor: 'pointer' }}>→</button>}
                      <button onClick={() => openEditTask(task)} style={{ background: 'none', border: 'none', fontSize: '0.75rem', color: 'var(--muted)', cursor: 'pointer', marginLeft: 'auto' }}>✏️</button>
                      <button onClick={() => deleteTask(task.id)} style={{ background: 'none', border: 'none', fontSize: '0.75rem', color: 'var(--red)', cursor: 'pointer' }}>🗑️</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* List View */}
      {tab === 'list' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 80px 80px 120px 100px', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.75rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>
            <span>Title</span><span>Assigned</span><span>Status</span><span>Priority</span><span>Due Date</span><span>Actions</span>
          </div>
          {tasks.map(task => (
            <div key={task.id} className="card" style={{ display: 'grid', gridTemplateColumns: '1fr 100px 80px 80px 120px 100px', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', padding: '0.75rem 1rem' }}>
              <span style={{ fontWeight: 500, fontSize: '0.9rem' }}>{task.title}</span>
              <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{task.assigned_to_name || '—'}</span>
              <span className={`badge badge-${task.status}`}>{task.status.replace('_', ' ')}</span>
              <span className={`badge badge-${task.priority}`}>{task.priority}</span>
              <span style={{ fontSize: '0.8rem', color: task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done' ? 'var(--red)' : 'var(--muted)' }}>
                {task.due_date ? new Date(task.due_date).toLocaleDateString() : '—'}
              </span>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button onClick={() => openEditTask(task)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem' }}>✏️</button>
                <button onClick={() => deleteTask(task.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: 'var(--red)' }}>🗑️</button>
              </div>
            </div>
          ))}
          {tasks.length === 0 && <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>No tasks yet. Add your first task!</div>}
        </div>
      )}

      {/* Team View */}
      {tab === 'team' && (
        <div style={{ maxWidth: '600px' }}>
          {isAdmin && (
            <div className="card" style={{ marginBottom: '1.5rem' }}>
              <h4 style={{ marginBottom: '1rem' }}>Add Team Member</h4>
              <form onSubmit={addMember}>
                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <input value={memberEmail} onChange={e => setMemberEmail(e.target.value)} placeholder="Email address" type="email" required style={{ flex: 1 }} />
                  <select value={memberRole} onChange={e => setMemberRole(e.target.value)} style={{ width: '120px' }}>
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button className="btn-primary" type="submit">Add</button>
                </div>
                {error && <p className="error" style={{ marginTop: '0.5rem' }}>{error}</p>}
              </form>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {members.map(m => (
              <div key={m.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontWeight: 500 }}>{m.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>{m.email}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <span className={`badge badge-${m.role}`}>{m.role}</span>
                  {isAdmin && m.id !== user.id && (
                    <button className="btn-danger" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} onClick={() => removeMember(m.id)}>Remove</button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '2rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>{editTask ? 'Edit Task' : 'New Task'}</h3>
            <form onSubmit={saveTask}>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Title *</label>
                <input value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} required />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Description</label>
                <textarea value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} rows={3} style={{ resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Status</label>
                  <select value={taskForm.status} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value }))}>
                    {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Priority</label>
                  <select value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Due Date</label>
                  <input type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} />
                </div>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: 'var(--muted)' }}>Assign To</label>
                  <select value={taskForm.assigned_to} onChange={e => setTaskForm(f => ({ ...f, assigned_to: e.target.value }))}>
                    <option value="">Unassigned</option>
                    {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
              </div>
              {error && <p className="error" style={{ marginBottom: '1rem' }}>{error}</p>}
              <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                <button type="button" className="btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary">{editTask ? 'Save Changes' : 'Create Task'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
