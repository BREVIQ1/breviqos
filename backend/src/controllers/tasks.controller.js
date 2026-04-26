const pool = require('../config/database');
const { createNotification } = require('../models/notifications.model');

const FULL_ACCESS_ROLES = ['PARTNER', 'FINANCE_ADMIN'];

async function hasProjectAccess(userId, projectId) {
  if (!projectId) return false;
  const result = await pool.query(
    'SELECT id FROM project_members WHERE project_id = $1 AND user_id = $2',
    [projectId, userId]
  );
  return result.rows.length > 0;
}

async function logActivity(userId, action, entityType, entityId, oldValue, newValue, req) {
  try {
    await pool.query(
      `INSERT INTO activity_log (user_id, action, entity_type, entity_id, old_value, new_value, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        userId, action, entityType, entityId,
        oldValue ? JSON.stringify(oldValue) : null,
        newValue ? JSON.stringify(newValue) : null,
        req.ip || null,
      ]
    );
  } catch (_) {}
}

async function list(req, res) {
  try {
    const { project_id, sprint_id, assignee_id, status, priority, assignedToMe, limit } = req.query;
    const user = req.user;

    const params = [];
    const conditions = [];

    if (project_id) {
      if (!FULL_ACCESS_ROLES.includes(user.role)) {
        const access = await hasProjectAccess(user.id, project_id);
        if (!access) {
          return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this project' } });
        }
      }
      params.push(project_id);
      conditions.push(`t.project_id = $${params.length}`);
    } else if (!FULL_ACCESS_ROLES.includes(user.role)) {
      // Only show tasks from projects user is member of
      params.push(user.id);
      conditions.push(`t.project_id IN (SELECT project_id FROM project_members WHERE user_id = $${params.length})`);
    }

    if (assignedToMe === 'true') {
      params.push(user.id);
      conditions.push(`t.assignee_id = $${params.length}`);
    } else if (assignee_id) {
      params.push(assignee_id);
      conditions.push(`t.assignee_id = $${params.length}`);
    }

    if (sprint_id) {
      params.push(sprint_id);
      conditions.push(`t.sprint_id = $${params.length}`);
    }

    if (status) {
      params.push(status);
      conditions.push(`t.status = $${params.length}`);
    }

    if (priority) {
      params.push(priority);
      conditions.push(`t.priority = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const limitClause = limit ? `LIMIT ${parseInt(limit, 10)}` : '';

    const result = await pool.query(
      `SELECT t.id, t.title, t.status, t.priority, t.type, t.story_points, t.due_date,
              t.estimated_hours, t.tags, t.order_index, t.created_at,
              t.project_id, t.sprint_id, t.epic_id,
              u.first_name || ' ' || u.last_name AS assignee_name,
              u.avatar_url AS assignee_avatar,
              p.name AS project_name,
              e.title AS epic_title, e.color AS epic_color
       FROM tasks t
       LEFT JOIN users u ON u.id = t.assignee_id
       LEFT JOIN projects p ON p.id = t.project_id
       LEFT JOIN epics e ON e.id = t.epic_id
       ${where}
       ORDER BY t.order_index ASC, t.created_at DESC
       ${limitClause}`,
      params
    );

    return res.json({ success: true, data: { tasks: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getById(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;

    const taskResult = await pool.query(
      `SELECT t.*, p.name AS project_name,
              u.first_name || ' ' || u.last_name AS assignee_name,
              r.first_name || ' ' || r.last_name AS reporter_name,
              e.title AS epic_title, e.color AS epic_color,
              s.name AS sprint_name
       FROM tasks t
       LEFT JOIN projects p ON p.id = t.project_id
       LEFT JOIN users u ON u.id = t.assignee_id
       LEFT JOIN users r ON r.id = t.reporter_id
       LEFT JOIN epics e ON e.id = t.epic_id
       LEFT JOIN sprints s ON s.id = t.sprint_id
       WHERE t.id = $1`,
      [id]
    );

    if (!taskResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    const task = taskResult.rows[0];

    if (!FULL_ACCESS_ROLES.includes(user.role)) {
      const access = await hasProjectAccess(user.id, task.project_id);
      if (!access) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this task' } });
      }
    }

    const isClient = user.role === 'CLIENT';
    const commentsResult = await pool.query(
      `SELECT tc.id, tc.body, tc.is_internal, tc.created_at, tc.updated_at,
              u.first_name, u.last_name, u.avatar_url, u.id AS author_id
       FROM task_comments tc
       JOIN users u ON u.id = tc.author_id
       WHERE tc.task_id = $1 ${isClient ? 'AND tc.is_internal = FALSE' : ''}
       ORDER BY tc.created_at ASC`,
      [id]
    );

    const attachmentsResult = await pool.query(
      `SELECT ta.id, ta.filename, ta.file_url, ta.file_size, ta.created_at,
              u.first_name, u.last_name
       FROM task_attachments ta
       JOIN users u ON u.id = ta.uploaded_by
       WHERE ta.task_id = $1`,
      [id]
    );

    const timeLogsResult = await pool.query(
      `SELECT tl.id, tl.date, tl.hours, tl.description, tl.is_billable, tl.approved_at,
              u.first_name, u.last_name
       FROM time_logs tl
       JOIN users u ON u.id = tl.user_id
       WHERE tl.task_id = $1
       ORDER BY tl.date DESC`,
      [id]
    );

    const activityResult = await pool.query(
      `SELECT al.id, al.action, al.old_value, al.new_value, al.created_at,
              u.first_name, u.last_name
       FROM activity_log al
       LEFT JOIN users u ON u.id = al.user_id
       WHERE al.entity_type = 'tasks' AND al.entity_id = $1
       ORDER BY al.created_at DESC`,
      [id]
    );

    return res.json({
      success: true,
      data: {
        task,
        comments: commentsResult.rows,
        attachments: attachmentsResult.rows,
        timeLogs: timeLogsResult.rows,
        activity: activityResult.rows,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function create(req, res) {
  try {
    const {
      projectId, sprintId, epicId, title, description, status, priority, type,
      storyPoints, assigneeId, dueDate, estimatedHours, tags,
    } = req.body;
    const user = req.user;

    if (!FULL_ACCESS_ROLES.includes(user.role)) {
      const access = await hasProjectAccess(user.id, projectId);
      if (!access) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this project' } });
      }
    }

    const result = await pool.query(
      `INSERT INTO tasks (project_id, sprint_id, epic_id, title, description, status, priority, type,
                          story_points, assignee_id, reporter_id, due_date, estimated_hours, tags)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [
        projectId, sprintId || null, epicId || null, title, description || null,
        status || 'BACKLOG', priority || 'MEDIUM', type || 'TASK',
        storyPoints || null, assigneeId || null, user.id,
        dueDate || null, estimatedHours || null, tags || null,
      ]
    );

    const task = result.rows[0];

    await logActivity(user.id, 'TASK_CREATED', 'tasks', task.id, null, { title, status: task.status }, req);

    if (assigneeId && assigneeId !== user.id) {
      await createNotification(
        assigneeId,
        'TASK_ASSIGNED',
        'You have been assigned a task',
        `Task: ${title}`,
        `/tasks/${task.id}`
      );
    }

    return res.status(201).json({ success: true, data: { task } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function update(req, res) {
  try {
    const { id } = req.params;
    const user = req.user;
    const {
      sprintId, epicId, title, description, status, priority, type,
      storyPoints, assigneeId, dueDate, estimatedHours, tags,
    } = req.body;

    const existing = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    const task = existing.rows[0];

    if (!FULL_ACCESS_ROLES.includes(user.role)) {
      const access = await hasProjectAccess(user.id, task.project_id);
      if (!access) {
        return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'No access to this task' } });
      }
    }

    const result = await pool.query(
      `UPDATE tasks
       SET sprint_id       = COALESCE($1, sprint_id),
           epic_id         = COALESCE($2, epic_id),
           title           = COALESCE($3, title),
           description     = COALESCE($4, description),
           status          = COALESCE($5, status),
           priority        = COALESCE($6, priority),
           type            = COALESCE($7, type),
           story_points    = COALESCE($8, story_points),
           assignee_id     = COALESCE($9, assignee_id),
           due_date        = COALESCE($10, due_date),
           estimated_hours = COALESCE($11, estimated_hours),
           tags            = COALESCE($12, tags)
       WHERE id = $13
       RETURNING *`,
      [
        sprintId || null, epicId || null, title || null, description || null,
        status || null, priority || null, type || null,
        storyPoints !== undefined ? storyPoints : null,
        assigneeId || null, dueDate || null,
        estimatedHours !== undefined ? estimatedHours : null,
        tags || null, id,
      ]
    );

    const updatedTask = result.rows[0];

    const changedFields = {};
    ['title', 'status', 'priority', 'assignee_id', 'sprint_id'].forEach((field) => {
      if (task[field] !== updatedTask[field]) {
        changedFields[field] = { from: task[field], to: updatedTask[field] };
      }
    });

    if (Object.keys(changedFields).length) {
      await logActivity(user.id, 'TASK_UPDATED', 'tasks', id, changedFields, null, req);
    }

    if (assigneeId && assigneeId !== task.assignee_id && assigneeId !== user.id) {
      await createNotification(
        assigneeId,
        'TASK_ASSIGNED',
        'You have been assigned a task',
        `Task: ${updatedTask.title}`,
        `/tasks/${id}`
      );
    }

    return res.json({ success: true, data: { task: updatedTask } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function remove(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [id]);

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    return res.json({ success: true, data: { message: 'Task deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const user = req.user;

    const existing = await pool.query('SELECT * FROM tasks WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    const task = existing.rows[0];
    const oldStatus = task.status;

    const result = await pool.query(
      'UPDATE tasks SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );

    await logActivity(user.id, 'TASK_STATUS_CHANGED', 'tasks', id, { status: oldStatus }, { status }, req);

    // Notify PM if task moved to IN_REVIEW
    if (status === 'IN_REVIEW') {
      const pmResult = await pool.query(
        `SELECT pm.user_id FROM project_members pm
         WHERE pm.project_id = $1 AND pm.role_on_project = 'LEAD'`,
        [task.project_id]
      );

      for (const pm of pmResult.rows) {
        if (pm.user_id !== user.id) {
          await createNotification(
            pm.user_id,
            'TASK_IN_REVIEW',
            'Task ready for review',
            `"${task.title}" is ready for review`,
            `/tasks/${id}`
          );
        }
      }
    }

    return res.json({ success: true, data: { task: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function assign(req, res) {
  try {
    const { id } = req.params;
    const { assigneeId } = req.body;
    const user = req.user;

    const existing = await pool.query('SELECT title FROM tasks WHERE id = $1', [id]);
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    const result = await pool.query(
      'UPDATE tasks SET assignee_id = $1 WHERE id = $2 RETURNING *',
      [assigneeId || null, id]
    );

    if (assigneeId && assigneeId !== user.id) {
      await createNotification(
        assigneeId,
        'TASK_ASSIGNED',
        'You have been assigned a task',
        `Task: ${existing.rows[0].title}`,
        `/tasks/${id}`
      );
    }

    return res.json({ success: true, data: { task: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getComments(req, res) {
  try {
    const { id } = req.params;
    const isClient = req.user.role === 'CLIENT';

    const result = await pool.query(
      `SELECT tc.id, tc.body, tc.is_internal, tc.created_at, tc.updated_at,
              u.id AS author_id, u.first_name, u.last_name, u.avatar_url
       FROM task_comments tc
       JOIN users u ON u.id = tc.author_id
       WHERE tc.task_id = $1 ${isClient ? 'AND tc.is_internal = FALSE' : ''}
       ORDER BY tc.created_at ASC`,
      [id]
    );

    return res.json({ success: true, data: { comments: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function addComment(req, res) {
  try {
    const { id } = req.params;
    const { body, isInternal } = req.body;
    const user = req.user;

    const result = await pool.query(
      `INSERT INTO task_comments (task_id, author_id, body, is_internal)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, user.id, body, isInternal !== undefined ? isInternal : true]
    );

    return res.status(201).json({ success: true, data: { comment: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateComment(req, res) {
  try {
    const { id, commentId } = req.params;
    const { body } = req.body;
    const user = req.user;

    const existing = await pool.query(
      'SELECT author_id FROM task_comments WHERE id = $1 AND task_id = $2',
      [commentId, id]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Comment not found' } });
    }

    if (existing.rows[0].author_id !== user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the author can edit this comment' } });
    }

    const result = await pool.query(
      'UPDATE task_comments SET body = $1 WHERE id = $2 RETURNING *',
      [body, commentId]
    );

    return res.json({ success: true, data: { comment: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function deleteComment(req, res) {
  try {
    const { id, commentId } = req.params;
    const user = req.user;

    const existing = await pool.query(
      `SELECT tc.author_id, pm.role_on_project
       FROM task_comments tc
       JOIN tasks t ON t.id = tc.task_id
       LEFT JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = $1
       WHERE tc.id = $2 AND tc.task_id = $3`,
      [user.id, commentId, id]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Comment not found' } });
    }

    const row = existing.rows[0];
    const isAuthor = row.author_id === user.id;
    const isPM = row.role_on_project === 'LEAD' || ['PARTNER', 'PROJECT_MANAGER'].includes(user.role);

    if (!isAuthor && !isPM) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Not authorized to delete this comment' } });
    }

    await pool.query('DELETE FROM task_comments WHERE id = $1', [commentId]);

    return res.json({ success: true, data: { message: 'Comment deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getTimeLogs(req, res) {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT tl.id, tl.date, tl.hours, tl.description, tl.is_billable, tl.approved_at,
              u.first_name, u.last_name, u.id AS user_id
       FROM time_logs tl
       JOIN users u ON u.id = tl.user_id
       WHERE tl.task_id = $1
       ORDER BY tl.date DESC`,
      [id]
    );

    return res.json({ success: true, data: { timeLogs: result.rows } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function addTimeLog(req, res) {
  try {
    const { id } = req.params;
    const { date, hours, description, isBillable } = req.body;
    const user = req.user;

    const taskResult = await pool.query('SELECT project_id FROM tasks WHERE id = $1', [id]);
    if (!taskResult.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Task not found' } });
    }

    const result = await pool.query(
      `INSERT INTO time_logs (task_id, user_id, project_id, date, hours, description, is_billable)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [id, user.id, taskResult.rows[0].project_id, date, hours, description || null, isBillable !== undefined ? isBillable : true]
    );

    return res.status(201).json({ success: true, data: { timeLog: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateTimeLog(req, res) {
  try {
    const { logId } = req.params;
    const { date, hours, description, isBillable } = req.body;
    const user = req.user;

    const existing = await pool.query(
      'SELECT user_id, approved_at FROM time_logs WHERE id = $1',
      [logId]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Time log not found' } });
    }

    if (existing.rows[0].user_id !== user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the owner can update this log' } });
    }

    if (existing.rows[0].approved_at) {
      return res.status(400).json({ success: false, error: { code: 'ALREADY_APPROVED', message: 'Cannot update an approved time log' } });
    }

    const result = await pool.query(
      `UPDATE time_logs
       SET date        = COALESCE($1, date),
           hours       = COALESCE($2, hours),
           description = COALESCE($3, description),
           is_billable = COALESCE($4, is_billable)
       WHERE id = $5
       RETURNING *`,
      [date || null, hours !== undefined ? hours : null, description || null, isBillable !== undefined ? isBillable : null, logId]
    );

    return res.json({ success: true, data: { timeLog: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function deleteTimeLog(req, res) {
  try {
    const { logId } = req.params;
    const user = req.user;

    const existing = await pool.query(
      'SELECT user_id, approved_at FROM time_logs WHERE id = $1',
      [logId]
    );

    if (!existing.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Time log not found' } });
    }

    if (existing.rows[0].user_id !== user.id) {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only the owner can delete this log' } });
    }

    if (existing.rows[0].approved_at) {
      return res.status(400).json({ success: false, error: { code: 'ALREADY_APPROVED', message: 'Cannot delete an approved time log' } });
    }

    await pool.query('DELETE FROM time_logs WHERE id = $1', [logId]);

    return res.json({ success: true, data: { message: 'Time log deleted' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = {
  list, getById, create, update, remove, updateStatus, assign,
  getComments, addComment, updateComment, deleteComment,
  getTimeLogs, addTimeLog, updateTimeLog, deleteTimeLog,
};
