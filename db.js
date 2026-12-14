const { neon } = require('@neondatabase/serverless');
let client;
function getSql() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL chưa được cấu hình trong Vercel.');
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}
module.exports = { getSql };
