const { getSql } = require('../lib/db');
const { currentUser } = require('../lib/session');
const send = (res, code, value) => res.status(code).json(value);
function peopleList(value) {
  if (!Array.isArray(value) || value.length !== 3) throw new Error('Cần nhập đủ tên của ba thành viên.');
  return value.map(name => String(name).slice(0, 32));
}
function validateEntry(body) {
  const amount = Math.round(Number(body.amount));
  const payer = Number(body.payer);
  const responsible = String(body.responsible);
  const description = String(body.description || '').trim();
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > 100000000000) throw new Error('Số tiền chưa hợp lệ.');
  if (!description || description.length > 100) throw new Error('Nội dung cần có tối đa 100 ký tự.');
  if (!Number.isInteger(payer) || payer < 0 || payer > 2) throw new Error('Người trả chưa hợp lệ.');
  if (!(responsible === 'all' || responsible === 'payer' || /^[0-2]$/.test(responsible))) throw new Error('Người chịu khoản chưa hợp lệ.');
  return { amount, payer, responsible, description };
}
module.exports = async function handler(req, res) {
  try {
    if (!['GET','PUT','POST','DELETE'].includes(req.method)) return send(res,405,{error:'Phương thức không được hỗ trợ.'});
    const user = await currentUser(req);
    if (!user) return send(res,401,{error:'Phiên đăng nhập hết hạn. Đăng nhập lại nhé.'});
    const sql = getSql();
    if (req.method === 'GET') {
      const [meta, rows] = await Promise.all([
        sql`SELECT people,revision FROM ledger_state WHERE id=1 LIMIT 1`,
        sql`SELECT id,amount,description,payer,responsible FROM expense_entries ORDER BY created_at,id`
      ]);
      if (!meta[0]) return send(res,500,{error:'Chưa khởi tạo bảng sổ trong database.'});
      return send(res,200,{state:{people:meta[0].people,entries:rows.map(r=>({...r,amount:Number(r.amount),payer:Number(r.payer)}))},revision:Number(meta[0].revision)});
    }
    if (req.method === 'PUT') {
      let people;
      try { people=peopleList(req.body && req.body.people); }
      catch (err) { return send(res,400,{error:err.message}); }
      const json=JSON.stringify(people);
      const rows=await sql`UPDATE ledger_state SET people=${json}::jsonb,revision=revision+1,updated_at=now() WHERE id=1 RETURNING revision`;
      if (!rows.length) return send(res,500,{error:'Không tìm thấy sổ nhóm trong database.'});
      return send(res,200,{ok:true,revision:Number(rows[0].revision)});
    }
    if (req.method === 'POST') {
      let entry;
      try { entry=validateEntry(req.body||{}); }
      catch (err) { return send(res,400,{error:err.message}); }
      const rows=await sql`WITH added AS (INSERT INTO expense_entries(amount,description,payer,responsible) VALUES (${entry.amount},${entry.description},${entry.payer},${entry.responsible}) RETURNING id,amount,description,payer,responsible), bumped AS (UPDATE ledger_state SET revision=revision+1,updated_at=now() WHERE id=1 RETURNING revision) SELECT added.id,added.amount,added.description,added.payer,added.responsible,bumped.revision FROM added CROSS JOIN bumped`;
      if (!rows.length) return send(res,500,{error:'Không lưu được khoản chi vào sổ.'});
      const row=rows[0];
      return send(res,201,{entry:{...row,amount:Number(row.amount),payer:Number(row.payer)},revision:Number(row.revision)});
    }
    const id=String(req.query.id||'');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return send(res,400,{error:'Mã khoản chi chưa hợp lệ.'});
    const rows=await sql`WITH removed AS (DELETE FROM expense_entries WHERE id=${id}::uuid RETURNING id), bumped AS (UPDATE ledger_state SET revision=revision+1,updated_at=now() WHERE id=1 AND EXISTS(SELECT 1 FROM removed) RETURNING revision) SELECT removed.id,bumped.revision FROM removed LEFT JOIN bumped ON true`;
    if (!rows.length) return send(res,404,{error:'Không tìm thấy khoản chi này.'});
    return send(res,200,{ok:true,revision:Number(rows[0].revision)});
  } catch (err) {
    console.error('ledger error',err);
    return send(res,500,{error:'Chưa đồng bộ được. Kiểm tra kết nối database rồi thử lại.'});
  }
};
