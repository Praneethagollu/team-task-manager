const express = require('express');
const { pool } = require('../models/db');
const auth = require('../middleware/auth');

const router = express.Router();

// Get tasks for a project
router.get('/project/:projectId', auth, async (req, res) => {
  try {
    // Verify membership
    const member = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.user.id]
    );
    if (!member.rows.length) return res.status(403).json({ error: 'Access denied' });

    const result = await pool.query(`
      SELECT t.*, 
        u.name as assigned_to_name,
        c.name as created_by_name
      FROM tasks t
      LEFT JOIN users u ON u.id = t.assigned_to
      LEFT JOIN users c ON c.id = t.created_by
      WHERE t.project_id = $1
      ORDER BY t.created_at DESC
    `, [req.params.projectId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get my tasks across all projects
router.get('/my', auth, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT t.*, p.name as project_name,
        u.name as assigned_to_name
      FROM tasks t
      JOIN projects p ON p.id = t.project_id
      LEFT JOIN users u ON u.id = t.assigned_to
      WHERE t.assigned_to = $1
      ORDER BY t.due_date ASC NULLS LAST
    `, [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create task
router.post('/', auth, async (req, res) => {
  const { title, description, status, priority, due_date, project_id, assigned_to } = req.body;
  if (!title || !project_id) return res.status(400).json({ error: 'Title and project required' });

  try {
    const member = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [project_id, req.user.id]
    );
    if (!member.rows.length) return res.status(403).json({ error: 'Access denied' });

    const result = await pool.query(`
      INSERT INTO tasks (title, description, status, priority, due_date, project_id, assigned_to, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
    `, [title, description, status || 'todo', priority || 'medium', due_date || null, project_id, assigned_to || null, req.user.id]);

    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update task
router.put('/:id', auth, async (req, res) => {
  const { title, description, status, priority, due_date, assigned_to } = req.body;
  try {
    const task = await pool.query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
    if (!task.rows.length) return res.status(404).json({ error: 'Task not found' });

    const member = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [task.rows[0].project_id, req.user.id]
    );
    if (!member.rows.length) return res.status(403).json({ error: 'Access denied' });

    const result = await pool.query(`
      UPDATE tasks SET title=$1, description=$2, status=$3, priority=$4, due_date=$5, assigned_to=$6
      WHERE id=$7 RETURNING *
    `, [title, description, status, priority, due_date || null, assigned_to || null, req.params.id]);

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete task
router.delete('/:id', auth, async (req, res) => {
  try {
    const task = await pool.query('SELECT * FROM tasks WHERE id=$1', [req.params.id]);
    if (!task.rows.length) return res.status(404).json({ error: 'Task not found' });

    const member = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [task.rows[0].project_id, req.user.id]
    );
    if (!member.rows.length || (member.rows[0].role !== 'admin' && task.rows[0].created_by !== req.user.id))
      return res.status(403).json({ error: 'Access denied' });

    await pool.query('DELETE FROM tasks WHERE id=$1', [req.params.id]);
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
