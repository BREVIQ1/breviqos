const pool = require('../config/database');
const { createNotification } = require('../models/notifications.model');

async function getOverview(req, res) {
  try {
    const invoiceStats = await pool.query(
      `SELECT
         COALESCE(SUM(total), 0) AS total_invoiced,
         COALESCE(SUM(CASE WHEN status = 'PAID' THEN total ELSE 0 END), 0) AS collected,
         COALESCE(SUM(CASE WHEN status IN ('SENT', 'VIEWED', 'OVERDUE') THEN total ELSE 0 END), 0) AS outstanding
       FROM invoices WHERE status != 'CANCELLED'`
    );

    const expenseStats = await pool.query(
      "SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE status IN ('APPROVED', 'REIMBURSED')"
    );

    const monthlyRevenue = await pool.query(
      `SELECT
         DATE_TRUNC('month', paid_date) AS month,
         SUM(total) AS revenue
       FROM invoices
       WHERE status = 'PAID' AND paid_date IS NOT NULL
       GROUP BY DATE_TRUNC('month', paid_date)
       ORDER BY month DESC
       LIMIT 12`
    );

    const monthlyExpenses = await pool.query(
      `SELECT
         DATE_TRUNC('month', date) AS month,
         SUM(amount) AS expenses
       FROM expenses
       WHERE status IN ('APPROVED', 'REIMBURSED')
       GROUP BY DATE_TRUNC('month', date)
       ORDER BY month DESC
       LIMIT 12`
    );

    const profitability = await pool.query(
      `SELECT
         p.id, p.name, p.budget_total,
         COALESCE(SUM(DISTINCT inv.total), 0) AS invoiced_total,
         COALESCE((
           SELECT SUM(e2.amount) FROM expenses e2
           WHERE e2.project_id = p.id AND e2.status IN ('APPROVED', 'REIMBURSED')
         ), 0) AS total_expenses,
         COALESCE((
           SELECT SUM(tl.hours * COALESCE(pm.billing_rate, 0))
           FROM time_logs tl
           JOIN project_members pm ON pm.project_id = tl.project_id AND pm.user_id = tl.user_id
           WHERE tl.project_id = p.id
         ), 0) AS time_cost
       FROM projects p
       LEFT JOIN invoices inv ON inv.project_id = p.id AND inv.status != 'CANCELLED'
       GROUP BY p.id
       ORDER BY invoiced_total DESC`
    );

    return res.json({
      success: true,
      data: {
        summary: {
          ...invoiceStats.rows[0],
          totalExpenses: expenseStats.rows[0].total_expenses,
        },
        monthlyRevenue: monthlyRevenue.rows,
        monthlyExpenses: monthlyExpenses.rows,
        projectProfitability: profitability.rows,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getProjectFinance(req, res) {
  try {
    const { projectId } = req.params;

    const invoicesResult = await pool.query(
      `SELECT id, invoice_number, status, issue_date, due_date, paid_date, subtotal, tax_amount, total
       FROM invoices WHERE project_id = $1 ORDER BY created_at DESC`,
      [projectId]
    );

    const expensesResult = await pool.query(
      `SELECT id, category, amount, currency, date, description, status
       FROM expenses WHERE project_id = $1 ORDER BY date DESC`,
      [projectId]
    );

    const timeValueResult = await pool.query(
      `SELECT COALESCE(SUM(tl.hours * COALESCE(pm.billing_rate, 0)), 0) AS time_value,
              COALESCE(SUM(tl.hours), 0) AS total_hours
       FROM time_logs tl
       JOIN project_members pm ON pm.project_id = tl.project_id AND pm.user_id = tl.user_id
       WHERE tl.project_id = $1`,
      [projectId]
    );

    return res.json({
      success: true,
      data: {
        invoices: invoicesResult.rows,
        expenses: expensesResult.rows,
        timeValue: timeValueResult.rows[0],
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function listExpenses(req, res) {
  try {
    const { projectId, status, dateFrom, dateTo } = req.query;
    const params = [];
    const conditions = [];

    if (projectId) {
      params.push(projectId);
      conditions.push(`e.project_id = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`e.status = $${params.length}`);
    }

    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`e.date >= $${params.length}`);
    }

    if (dateTo) {
      params.push(dateTo);
      conditions.push(`e.date <= $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT e.id, e.category, e.amount, e.currency, e.date, e.description, e.status,
              e.receipt_url, e.rejection_reason, e.created_at,
              p.name AS project_name,
              u.first_name || ' ' || u.last_name AS submitted_by_name,
              a.first_name || ' ' || a.last_name AS approved_by_name
       FROM expenses e
       LEFT JOIN projects p ON p.id = e.project_id
       JOIN users u ON u.id = e.submitted_by
       LEFT JOIN users a ON a.id = e.approved_by
       ${where}
       ORDER BY e.date DESC`,
      params
    );

    return res.json({ success: true, data: { expenses: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function createExpense(req, res) {
  try {
    const { projectId, category, amount, currency, date, description, receiptUrl } = req.body;
    const user = req.user;

    const result = await pool.query(
      `INSERT INTO expenses (project_id, submitted_by, category, amount, currency, date, description, receipt_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        projectId || null, user.id,
        category || 'OTHER', amount,
        currency || 'USD', date,
        description || null, receiptUrl || null,
      ]
    );

    return res.status(201).json({ success: true, data: { expense: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateExpense(req, res) {
  try {
    const { id } = req.params;
    const { category, amount, currency, date, description, receiptUrl } = req.body;

    const existing = await pool.query('SELECT status FROM expenses WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Expense not found' } });
    }

    if (existing.rows[0].status !== 'PENDING') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Only PENDING expenses can be updated' } });
    }

    const result = await pool.query(
      `UPDATE expenses
       SET category    = COALESCE($1, category),
           amount      = COALESCE($2, amount),
           currency    = COALESCE($3, currency),
           date        = COALESCE($4, date),
           description = COALESCE($5, description),
           receipt_url = COALESCE($6, receipt_url)
       WHERE id = $7
       RETURNING *`,
      [category || null, amount !== undefined ? amount : null, currency || null, date || null, description || null, receiptUrl || null, id]
    );

    return res.json({ success: true, data: { expense: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function approveExpense(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const existing = await pool.query('SELECT submitted_by, status FROM expenses WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Expense not found' } });
    }

    if (existing.rows[0].status !== 'PENDING') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Only PENDING expenses can be approved' } });
    }

    const result = await pool.query(
      `UPDATE expenses SET status = 'APPROVED', approved_by = $1 WHERE id = $2 RETURNING *`,
      [user.id, id]
    );

    await createNotification(
      existing.rows[0].submitted_by,
      'EXPENSE_APPROVED',
      'Your expense has been approved',
      `Expense #${id} has been approved`,
      `/finance/expenses/${id}`
    );

    return res.json({ success: true, data: { expense: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function rejectExpense(req, res) {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const user = req.user;

    const existing = await pool.query('SELECT submitted_by, status FROM expenses WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Expense not found' } });
    }

    if (existing.rows[0].status !== 'PENDING') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Only PENDING expenses can be rejected' } });
    }

    const result = await pool.query(
      `UPDATE expenses SET status = 'REJECTED', approved_by = $1, rejection_reason = $2 WHERE id = $3 RETURNING *`,
      [user.id, reason || null, id]
    );

    await createNotification(
      existing.rows[0].submitted_by,
      'EXPENSE_REJECTED',
      'Your expense has been rejected',
      reason || `Expense #${id} has been rejected`,
      `/finance/expenses/${id}`
    );

    return res.json({ success: true, data: { expense: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function listInvoices(req, res) {
  try {
    const { projectId, clientId, status } = req.query;
    const params = [];
    const conditions = [];

    if (projectId) {
      params.push(projectId);
      conditions.push(`i.project_id = $${params.length}`);
    }

    if (clientId) {
      params.push(clientId);
      conditions.push(`i.client_id = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`i.status = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT i.id, i.invoice_number, i.status, i.issue_date, i.due_date, i.paid_date,
              i.subtotal, i.tax_rate, i.tax_amount, i.total, i.notes, i.payment_terms, i.created_at,
              c.name AS client_name,
              p.name AS project_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       LEFT JOIN projects p ON p.id = i.project_id
       ${where}
       ORDER BY i.created_at DESC`,
      params
    );

    return res.json({ success: true, data: { invoices: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function createInvoice(req, res) {
  try {
    const { projectId, clientId, lineItems, taxRate, notes, paymentTerms, dueDate } = req.body;
    const user = req.user;

    if (!clientId) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'clientId is required' } });
    }

    // Auto-generate invoice number: INV-YYYY-NNN
    const year = new Date().getFullYear();
    const countResult = await pool.query(
      "SELECT COUNT(*) FROM invoices WHERE invoice_number LIKE $1",
      [`INV-${year}-%`]
    );
    const seq = parseInt(countResult.rows[0].count) + 1;
    const invoiceNumber = `INV-${year}-${String(seq).padStart(3, '0')}`;

    // Calculate totals from line items
    let subtotal = 0;
    const processedItems = (lineItems || []).map((item) => {
      const total = parseFloat(item.quantity || 1) * parseFloat(item.unitPrice);
      subtotal += total;
      return { ...item, total };
    });

    const taxRateVal = parseFloat(taxRate) || 0;
    const taxAmount = subtotal * (taxRateVal / 100);
    const total = subtotal + taxAmount;

    const invoiceResult = await pool.query(
      `INSERT INTO invoices
         (project_id, client_id, invoice_number, subtotal, tax_rate, tax_amount, total, notes, payment_terms, due_date, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
       RETURNING *`,
      [
        projectId || null, clientId, invoiceNumber,
        subtotal.toFixed(2), taxRateVal, taxAmount.toFixed(2), total.toFixed(2),
        notes || null, paymentTerms || null, dueDate || null, user.id,
      ]
    );

    const invoice = invoiceResult.rows[0];

    // Insert line items
    for (const item of processedItems) {
      await pool.query(
        `INSERT INTO invoice_line_items (invoice_id, description, quantity, unit_price, total, line_type)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          invoice.id, item.description,
          parseFloat(item.quantity || 1), parseFloat(item.unitPrice),
          item.total.toFixed(2), item.lineType || 'FIXED_FEE',
        ]
      );
    }

    return res.status(201).json({ success: true, data: { invoice } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getInvoice(req, res) {
  try {
    const { id } = req.params;

    const invoiceResult = await pool.query(
      `SELECT i.*, c.name AS client_name, p.name AS project_name
       FROM invoices i
       JOIN clients c ON c.id = i.client_id
       LEFT JOIN projects p ON p.id = i.project_id
       WHERE i.id = $1`,
      [id]
    );

    if (!invoiceResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Invoice not found' } });
    }

    const lineItemsResult = await pool.query(
      'SELECT * FROM invoice_line_items WHERE invoice_id = $1 ORDER BY created_at ASC',
      [id]
    );

    return res.json({
      success: true,
      data: { invoice: invoiceResult.rows[0], lineItems: lineItemsResult.rows },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateInvoice(req, res) {
  try {
    const { id } = req.params;
    const { notes, paymentTerms, taxRate } = req.body;

    const existing = await pool.query('SELECT status, subtotal FROM invoices WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Invoice not found' } });
    }

    if (existing.rows[0].status !== 'DRAFT') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Only DRAFT invoices can be updated' } });
    }

    const subtotal = parseFloat(existing.rows[0].subtotal);
    const taxRateVal = taxRate !== undefined ? parseFloat(taxRate) : null;
    const taxAmount = taxRateVal !== null ? subtotal * (taxRateVal / 100) : null;
    const total = taxAmount !== null ? subtotal + taxAmount : null;

    const result = await pool.query(
      `UPDATE invoices
       SET notes         = COALESCE($1, notes),
           payment_terms = COALESCE($2, payment_terms),
           tax_rate      = COALESCE($3, tax_rate),
           tax_amount    = COALESCE($4, tax_amount),
           total         = COALESCE($5, total)
       WHERE id = $6
       RETURNING *`,
      [notes || null, paymentTerms || null, taxRateVal, taxAmount, total, id]
    );

    return res.json({ success: true, data: { invoice: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function sendInvoice(req, res) {
  try {
    const { id } = req.params;

    const existing = await pool.query(
      `SELECT i.status, i.project_id, i.client_id
       FROM invoices i WHERE i.id = $1`,
      [id]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Invoice not found' } });
    }

    if (existing.rows[0].status !== 'DRAFT') {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Only DRAFT invoices can be sent' } });
    }

    const result = await pool.query(
      "UPDATE invoices SET status = 'SENT', issue_date = CURRENT_DATE WHERE id = $1 RETURNING *",
      [id]
    );

    // Notify PM and Finance users
    const notifyResult = await pool.query(
      `SELECT u.id FROM users u
       WHERE u.role IN ('PARTNER', 'FINANCE_ADMIN', 'PROJECT_MANAGER') AND u.is_active = TRUE`
    );

    for (const row of notifyResult.rows) {
      await createNotification(
        row.id,
        'INVOICE_SENT',
        'Invoice sent',
        `Invoice ${result.rows[0].invoice_number} has been sent`,
        `/finance/invoices/${id}`
      );
    }

    return res.json({ success: true, data: { invoice: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function markPaid(req, res) {
  try {
    const { id } = req.params;
    const { paidDate } = req.body;

    const existing = await pool.query('SELECT status, invoice_number FROM invoices WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Invoice not found' } });
    }

    if (!['SENT', 'VIEWED', 'OVERDUE'].includes(existing.rows[0].status)) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_STATE', message: 'Invoice cannot be marked as paid in current state' } });
    }

    const result = await pool.query(
      "UPDATE invoices SET status = 'PAID', paid_date = $1 WHERE id = $2 RETURNING *",
      [paidDate || new Date().toISOString().split('T')[0], id]
    );

    const notifyResult = await pool.query(
      `SELECT u.id FROM users u
       WHERE u.role IN ('PARTNER', 'FINANCE_ADMIN', 'PROJECT_MANAGER') AND u.is_active = TRUE`
    );

    for (const row of notifyResult.rows) {
      await createNotification(
        row.id,
        'INVOICE_PAID',
        'Invoice paid',
        `Invoice ${existing.rows[0].invoice_number} has been paid`,
        `/finance/invoices/${id}`
      );
    }

    return res.json({ success: true, data: { invoice: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getUtilizationReport(req, res) {
  try {
    const { dateFrom, dateTo } = req.query;
    const params = [];
    const conditions = ['tl.user_id IS NOT NULL'];

    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`tl.date >= $${params.length}`);
    }

    if (dateTo) {
      params.push(dateTo);
      conditions.push(`tl.date <= $${params.length}`);
    }

    const where = `WHERE ${conditions.join(' AND ')}`;

    const result = await pool.query(
      `SELECT
         u.id, u.first_name, u.last_name, u.role,
         COALESCE(SUM(tl.hours), 0) AS total_hours,
         COALESCE(SUM(CASE WHEN tl.is_billable THEN tl.hours ELSE 0 END), 0) AS billable_hours,
         COALESCE(SUM(CASE WHEN NOT tl.is_billable THEN tl.hours ELSE 0 END), 0) AS non_billable_hours,
         CASE
           WHEN COALESCE(SUM(tl.hours), 0) > 0
           THEN ROUND((SUM(CASE WHEN tl.is_billable THEN tl.hours ELSE 0 END) / SUM(tl.hours)) * 100, 2)
           ELSE 0
         END AS utilization_pct
       FROM users u
       LEFT JOIN time_logs tl ON tl.user_id = u.id
       ${where}
       GROUP BY u.id
       ORDER BY utilization_pct DESC`,
      params
    );

    return res.json({ success: true, data: { utilization: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getProfitabilityReport(req, res) {
  try {
    const result = await pool.query(
      `SELECT
         p.id, p.name, p.budget_total,
         COALESCE((
           SELECT SUM(i.total) FROM invoices i
           WHERE i.project_id = p.id AND i.status != 'CANCELLED'
         ), 0) AS invoiced_total,
         COALESCE((
           SELECT SUM(e.amount) FROM expenses e
           WHERE e.project_id = p.id AND e.status IN ('APPROVED', 'REIMBURSED')
         ), 0) AS total_expenses,
         COALESCE((
           SELECT SUM(tl.hours * COALESCE(pm.billing_rate, 0))
           FROM time_logs tl
           JOIN project_members pm ON pm.project_id = tl.project_id AND pm.user_id = tl.user_id
           WHERE tl.project_id = p.id
         ), 0) AS time_cost
       FROM projects p
       ORDER BY p.created_at DESC`
    );

    const profitability = result.rows.map((row) => {
      const invoicedTotal = parseFloat(row.invoiced_total);
      const totalCost = parseFloat(row.total_expenses) + parseFloat(row.time_cost);
      const margin = invoicedTotal > 0 ? ((invoicedTotal - totalCost) / invoicedTotal) * 100 : 0;
      return { ...row, total_cost: totalCost.toFixed(2), margin_pct: Math.round(margin * 100) / 100 };
    });

    return res.json({ success: true, data: { profitability } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = {
  getOverview, getProjectFinance,
  listExpenses, createExpense, updateExpense, approveExpense, rejectExpense,
  listInvoices, createInvoice, getInvoice, updateInvoice, sendInvoice, markPaid,
  getUtilizationReport, getProfitabilityReport,
};
