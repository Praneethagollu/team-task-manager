const express = require('express');
const { pool } = require('../models/db');
const auth = require('../middleware/auth');

const router = express.Router();

// Get members of a project
router.get('/:projectId/members', auth, async (req, res) => {
  try {
    const member = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.user.id]
    );
    if (!member.rows.length) return res.status(403).json({ error: 'Access denied' });

    const result = await pool.query(`
      SELECT u.id, u.name, u.email, pm.role
      FROM project_members pm
      JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = $1
      ORDER BY pm.role DESC, u.name
    `, [req.params.projectId]);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add member to project (admin only)
router.post('/:projectId/members', auth, async (req, res) => {
  const { email, role } = req.body;
  if (!email) return res.status(400).json({ error: 'Email required' });

  try {
    const admin = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.user.id]
    );
    if (!admin.rows.length || admin.rows[0].role !== 'admin')
      return res.status(403).json({ error: 'Admin access required' });

    const user = await pool.query('SELECT id, name, email FROM users WHERE email=$1', [email]);
    if (!user.rows.length) return res.status(404).json({ error: 'User not found' });

    await pool.query(
      'INSERT INTO project_members (project_id, user_id, role) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
      [req.params.projectId, user.rows[0].id, role || 'member']
    );
    res.status(201).json({ message: 'Member added', user: user.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update member role (admin only)
router.put('/:projectId/members/:userId', auth, async (req, res) => {
  const { role } = req.body;
  try {
    const admin = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.user.id]
    );
    if (!admin.rows.length || admin.rows[0].role !== 'admin')
      return res.status(403).json({ error: 'Admin access required' });

    await pool.query(
      'UPDATE project_members SET role=$1 WHERE project_id=$2 AND user_id=$3',
      [role, req.params.projectId, req.params.userId]
    );
    res.json({ message: 'Role updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Remove member (admin only)
router.delete('/:projectId/members/:userId', auth, async (req, res) => {
  try {
    const admin = await pool.query(
      'SELECT role FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.user.id]
    );
    if (!admin.rows.length || admin.rows[0].role !== 'admin')
      return res.status(403).json({ error: 'Admin access required' });

    await pool.query(
      'DELETE FROM project_members WHERE project_id=$1 AND user_id=$2',
      [req.params.projectId, req.params.userId]
    );
    res.json({ message: 'Member removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
