const crypto = require('node:crypto');
const { promisify } = require('node:util');
const scrypt = promisify(crypto.scrypt);
const { getSql } = require('../lib/db');
const { currentUser, createSession, clearSession } = require('../lib/session');
const send = (res, code, value) => res.status(code).json(value);
module.exports = async function handler(req, res) {
  try {
    const sql = getSql();
    if (req.method === 'GET') {
      const user = await currentUser(req);
      return send(res, 200, { user: user ? { username: user.username } : null });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Phương thức không được hỗ trợ.' });
    const action = req.query.action;
    if (action === 'logout') { await clearSession(req, res); return send(res, 200, { ok: true }); }
    const { username, password } = req.body || {};
    if (typeof username !== 'string' || !/^[\p{L}\p{N}_.-]{3,32}$/u.test(username.trim())) return send(res, 400, { error: 'Tên đăng nhập cần 3–32 ký tự (chữ, số, dấu . _ -).' });
    if (typeof password !== 'string' || password.length < 8 || password.length > 200) return send(res, 400, { error: 'Mật khẩu cần ít nhất 8 ký tự.' });
    const normalized = username.trim().toLowerCase();
    let user;
    if (action === 'register') {
      const invite = process.env.GROUP_INVITE_CODE;
      if (!invite) return send(res, 500, { error: 'Chưa cấu hình GROUP_INVITE_CODE trên Vercel.' });
      if (typeof req.body.inviteCode !== 'string' || req.body.inviteCode !== invite) return send(res, 403, { error: 'Mã nhóm chưa đúng.' });
      const salt = crypto.randomBytes(16).toString('hex');
      const hash = (await scrypt(password, salt, 64)).toString('hex');
      try {
        const rows = await sql`INSERT INTO app_users(username,password_salt,password_hash) VALUES (${normalized},${salt},${hash}) RETURNING id,username`;
        user = rows[0];
      } catch (err) {
        if (String(err.message).includes('duplicate key')) return send(res, 409, { error: 'Tên đăng nhập này đã tồn tại.' });
        throw err;
      }
    } else if (action === 'login') {
      const rows = await sql`SELECT id,username,password_salt,password_hash FROM app_users WHERE username=${normalized} LIMIT 1`;
      user = rows[0];
      if (!user) return send(res, 401, { error: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
      const candidate = await scrypt(password, user.password_salt, 64);
      const stored = Buffer.from(user.password_hash, 'hex');
      if (stored.length !== candidate.length || !crypto.timingSafeEqual(stored, candidate)) return send(res, 401, { error: 'Tên đăng nhập hoặc mật khẩu chưa đúng.' });
    } else return send(res, 400, { error: 'Yêu cầu không hợp lệ.' });
    await createSession(res, user.id);
    return send(res, action === 'register' ? 201 : 200, { user: { username: user.username } });
  } catch (err) {
    console.error('auth error', err);
    return send(res, 500, { error: 'Máy chủ chưa kết nối được database. Kiểm tra biến môi trường và schema.' });
  }
};
