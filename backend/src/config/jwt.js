const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcrypt');

const ACCESS_SECRET = process.env.JWT_SECRET || 'dev_secret_change_in_production_min_32';
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_in_production_32';
const ACCESS_EXPIRES = '15m';
const REFRESH_EXPIRES = '7d';
const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

function generateAccessToken(payload) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRES });
}

function generateRefreshToken() {
  return crypto.randomBytes(64).toString('hex');
}

function verifyAccessToken(token) {
  return jwt.verify(token, ACCESS_SECRET);
}

async function hashRefreshToken(token) {
  return bcrypt.hash(token, 10);
}

async function compareRefreshToken(token, hash) {
  return bcrypt.compare(token, hash);
}

function refreshTokenExpiry() {
  return new Date(Date.now() + REFRESH_EXPIRES_MS);
}

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  hashRefreshToken,
  compareRefreshToken,
  refreshTokenExpiry,
  REFRESH_EXPIRES_MS,
};
