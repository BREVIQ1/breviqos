const bcrypt = require('bcrypt');
const pool = require('../config/database');
const jwt = require('../config/jwt');
const { v4: uuidv4 } = require('uuid');

async function logActivity(userId, action, entityType, entityId, newValue, req) {
  try {
    await pool.query(
      `INSERT INTO activity_log (user_id, action, entity_type, entity_id, new_value, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, action, entityType, entityId, newValue ? JSON.stringify(newValue) : null, req.ip || null]
    );
  } catch (_) {
    // non-fatal
  }
}

async function register(req, res) {
  try {
    const { email, password, firstName, lastName, role } = req.body;

    if (req.user && req.user.role !== 'PARTNER') {
      return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Only PARTNER can register users' } });
    }

    const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Email already in use' } });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, first_name, last_name, role, is_active, created_at`,
      [email.toLowerCase().trim(), passwordHash, firstName, lastName, role]
    );

    const user = result.rows[0];
    await logActivity(user.id, 'USER_REGISTERED', 'users', user.id, { email: user.email, role: user.role }, req);

    return res.status(201).json({ success: true, data: { user } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    const result = await pool.query(
      'SELECT id, email, first_name, last_name, role, password_hash, is_active, avatar_url FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    if (!result.rows.length) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({ success: false, error: { code: 'ACCOUNT_INACTIVE', message: 'Account is deactivated' } });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' } });
    }

    const accessToken = jwt.generateAccessToken({ userId: user.id, role: user.role });
    const refreshToken = jwt.generateRefreshToken();
    const tokenHash = await jwt.hashRefreshToken(refreshToken);
    const expiresAt = jwt.refreshTokenExpiry();

    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, tokenHash, expiresAt]
    );

    await pool.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    await logActivity(user.id, 'USER_LOGIN', 'users', user.id, null, req);

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: jwt.REFRESH_EXPIRES_MS,
    });

    return res.json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          avatarUrl: user.avatar_url,
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function refresh(req, res) {
  try {
    const token = req.cookies && req.cookies.refreshToken;
    if (!token) {
      return res.status(401).json({ success: false, error: { code: 'NO_REFRESH_TOKEN', message: 'Refresh token not found' } });
    }

    const tokensResult = await pool.query(
      `SELECT id, user_id, token_hash, expires_at, revoked_at
       FROM refresh_tokens
       WHERE revoked_at IS NULL AND expires_at > NOW()`,
      []
    );

    let matchedToken = null;
    for (const row of tokensResult.rows) {
      const match = await jwt.compareRefreshToken(token, row.token_hash);
      if (match) {
        matchedToken = row;
        break;
      }
    }

    if (!matchedToken) {
      return res.status(401).json({ success: false, error: { code: 'INVALID_REFRESH_TOKEN', message: 'Invalid or expired refresh token' } });
    }

    // Revoke old token
    await pool.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [matchedToken.id]);

    // Get user
    const userResult = await pool.query(
      'SELECT id, email, role, is_active FROM users WHERE id = $1',
      [matchedToken.user_id]
    );

    if (!userResult.rows.length || !userResult.rows[0].is_active) {
      return res.status(401).json({ success: false, error: { code: 'USER_INACTIVE', message: 'User not found or inactive' } });
    }

    const user = userResult.rows[0];

    // Generate new tokens
    const newAccessToken = jwt.generateAccessToken({ userId: user.id, role: user.role });
    const newRefreshToken = jwt.generateRefreshToken();
    const newTokenHash = await jwt.hashRefreshToken(newRefreshToken);
    const expiresAt = jwt.refreshTokenExpiry();

    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
      [user.id, newTokenHash, expiresAt]
    );

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: jwt.REFRESH_EXPIRES_MS,
    });

    return res.json({ success: true, data: { accessToken: newAccessToken } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function logout(req, res) {
  try {
    const token = req.cookies && req.cookies.refreshToken;

    if (token) {
      const tokensResult = await pool.query(
        'SELECT id, token_hash FROM refresh_tokens WHERE revoked_at IS NULL AND expires_at > NOW()',
        []
      );

      for (const row of tokensResult.rows) {
        const match = await jwt.compareRefreshToken(token, row.token_hash);
        if (match) {
          await pool.query('UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1', [row.id]);
          break;
        }
      }
    }

    res.clearCookie('refreshToken');
    return res.json({ success: true, data: { message: 'Logged out successfully' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function getMe(req, res) {
  try {
    const result = await pool.query(
      `SELECT id, email, first_name, last_name, role, avatar_url, is_active, must_change_password, last_login_at, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
    );

    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    return res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function updateMe(req, res) {
  try {
    const { firstName, lastName, avatarUrl } = req.body;

    const result = await pool.query(
      `UPDATE users
       SET first_name = COALESCE($1, first_name),
           last_name  = COALESCE($2, last_name),
           avatar_url = COALESCE($3, avatar_url)
       WHERE id = $4
       RETURNING id, email, first_name, last_name, role, avatar_url, is_active`,
      [firstName || null, lastName || null, avatarUrl || null, req.user.id]
    );

    return res.json({ success: true, data: { user: result.rows[0] } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

async function changePassword(req, res) {
  try {
    const { currentPassword, newPassword } = req.body;

    const result = await pool.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!result.rows.length) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
    }

    const match = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!match) {
      return res.status(400).json({ success: false, error: { code: 'INVALID_PASSWORD', message: 'Current password is incorrect' } });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await pool.query(
      'UPDATE users SET password_hash = $1, must_change_password = FALSE WHERE id = $2',
      [newHash, req.user.id]
    );

    await logActivity(req.user.id, 'PASSWORD_CHANGED', 'users', req.user.id, null, req);

    return res.json({ success: true, data: { message: 'Password changed successfully' } });
  } catch (err) {
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: err.message } });
  }
}

module.exports = { register, login, refresh, logout, getMe, updateMe, changePassword };
