const crypto = require('node:crypto');
const { getSql } = require('./db');
const COOKIE = 'ledger_session';
function digest(token) { return crypto.createHash('sha256').update(token).digest('hex'); }
function readToken(req) {
  const cookie = req.headers.cookie || '';
  const part = cookie.split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  return part ? decodeURIComponent(part.slice(COOKIE.length + 1)) : '';
}
async function currentUser(req) {
  const token = readToken(req);
  if (!token) return null;
  const sql = getSql();
  const rows = await sql`SELECT u.id, u.username FROM app_sessions s JOIN app_users u ON u.id=s.user_id WHERE s.token_hash=${digest(token)} AND s.expires_at > now() LIMIT 1`;
  return rows[0] || null;
}
async function createSession(res, userId) {
  const sql = getSql();
  const token = crypto.randomBytes(32).toString('base64url');
  await sql`INSERT INTO app_sessions(token_hash,user_id,expires_at) VALUES (${digest(token)},${userId},now()+interval '14 days')`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=1209600${secure}`);
}
async function clearSession(req, res) {
  const token = readToken(req);
  if (token) {
    const sql = getSql();
    await sql`DELETE FROM app_sessions WHERE token_hash=${digest(token)}`;
  }
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}
module.exports = { currentUser, createSession, clearSession };
