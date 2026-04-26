const pool = require('../config/database');

async function list(req, res) {
  try {
    const result = await pool.query(
      `SELECT c.id, c.name, c.industry, c.contact_name, c.contact_email, c.contact_phone,
              c.billing_rate_default, c.is_active, c.created_at,
              COUNT(p.id) AS project_count
       FROM clients c
       LEFT JOIN projects p ON p.client_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );

    return res.json({ success: true, data: { clients: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;

    const clientResult = await pool.query(
      `SELECT id, name, industry, contact_name, contact_email, contact_phone, billing_rate_default, is_active, created_at
       FROM clients WHERE id = $1`,
      [id]
    );

    if (!clientResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Client not found' } });
    }

    const projectsResult = await pool.query(
      `SELECT id, name, status, billing_type, budget_total, start_date, end_date
       FROM projects WHERE client_id = $1 ORDER BY created_at DESC`,
      [id]
    );

    return res.json({
      success: true,
      data: { client: clientResult.rows[0], projects: projectsResult.rows },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const { name, industry, contactName, contactEmail, contactPhone, billingRateDefault } = req.body;

    const result = await pool.query(
      `INSERT INTO clients (name, industry, contact_name, contact_email, contact_phone, billing_rate_default)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name, industry || null, contactName || null, contactEmail || null, contactPhone || null, billingRateDefault || null]
    );

    return res.status(201).json({ success: true, data: { client: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const { name, industry, contactName, contactEmail, contactPhone, billingRateDefault } = req.body;

    const result = await pool.query(
      `UPDATE clients
       SET name                  = COALESCE($1, name),
           industry              = COALESCE($2, industry),
           contact_name          = COALESCE($3, contact_name),
           contact_email         = COALESCE($4, contact_email),
           contact_phone         = COALESCE($5, contact_phone),
           billing_rate_default  = COALESCE($6, billing_rate_default)
       WHERE id = $7
       RETURNING *`,
      [
        name || null, industry || null, contactName || null,
        contactEmail || null, contactPhone || null,
        billingRateDefault !== undefined ? billingRateDefault : null,
        id,
      ]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Client not found' } });
    }

    return res.json({ success: true, data: { client: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function remove(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      'UPDATE clients SET is_active = FALSE WHERE id = $1 RETURNING id, name, is_active',
      [id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Client not found' } });
    }

    return res.json({ success: true, data: { client: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getProjects(req, res) {
  try {
    const { id } = req.params;

    const clientCheck = await pool.query('SELECT id FROM clients WHERE id = $1', [id]);
    if (!clientCheck.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Client not found' } });
    }

    const result = await pool.query(
      `SELECT p.id, p.name, p.description, p.status, p.billing_type, p.budget_total,
              p.start_date, p.end_date, p.deadline, p.created_at,
              u.first_name || ' ' || u.last_name AS owner_name,
              COUNT(DISTINCT pm.user_id) AS member_count,
              COUNT(DISTINCT t.id) AS task_count
       FROM projects p
       LEFT JOIN users u ON u.id = p.owner_id
       LEFT JOIN project_members pm ON pm.project_id = p.id
       LEFT JOIN tasks t ON t.project_id = p.id
       WHERE p.client_id = $1
       GROUP BY p.id, u.first_name, u.last_name
       ORDER BY p.created_at DESC`,
      [id]
    );

    return res.json({ success: true, data: { projects: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { list, getById, create, update, remove, getProjects };
