const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();

app.set('trust proxy', 1);

const PORT = process.env.PORT || 3000;
const db = new Database(path.join(__dirname, 'shish-lavash.sqlite'));
const uploadDir = path.join(__dirname, 'public', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'change-this-session-secret-before-production',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// Database setup and initial menu from the user's 2GIS menu photo.
db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    name_ru TEXT NOT NULL,
    name_kz TEXT NOT NULL,
    description_ru TEXT DEFAULT '',
    description_kz TEXT DEFAULT '',
    price INTEGER NOT NULL,
    image TEXT DEFAULT '',
    available INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    address TEXT DEFAULT '',
    comment TEXT DEFAULT '',
    items TEXT NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'new',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
  );
`);

const initialProducts = [
  ['doner','Донер куриный','Тауық донері','Куриный донер','Тауық етінен донер',1800,'🍗',1],
  ['doner','Донер деликатес','Деликатес донері','Деликатес донер','Дәмді ет қосылған донер',2000,'🌯',2],
  ['burgers','Бургер','Бургер','Сочный бургер','Шырынды бургер',1600,'🍔',3],
  ['chicken','Чикен','Чикен','Курица','Тауық еті',2000,'🍗',4],
  ['chicken','Корейский чикен','Корейский чикен','Курица в корейском стиле','Корей стиліндегі тауық',3000,'🍗',5],
  ['snacks','Фри (200 г)','Фри (200 г)','Картофель фри, 200 г','Фри картобы, 200 г',1000,'🍟',6],
  ['snacks','Соус','Тұздық','Соус к блюдам','Тағамға арналған тұздық',200,'🥫',7],
  ['pizza','Пепперони','Пепперони','Моцарелла, сыр, колбаса','Моцарелла, ірімшік, шұжық',2500,'🍕',8],
  ['pizza','Болоньезе','Болоньезе','Моцарелла, сыр, фарш, перец','Моцарелла, ірімшік, фарш, бұрыш',3000,'🍕',9],
  ['pizza','Маргарита','Маргарита','Моцарелла, сыр, помидор','Моцарелла, ірімшік, қызанақ',2500,'🍕',10],
  ['pizza','Президент','Президент','Моцарелла, грибы, курица, специи','Моцарелла, саңырауқұлақ, тауық, дәмдеуіштер',3000,'🍕',11],
  ['pizza','Монако','Монако','Сыр, ветчина, колбаса, копчёная курица','Ірімшік, ветчина, шұжық, ысталған тауық',3500,'🍕',12],
  ['pizza','Вулкан','Вулкан','Копчёная говядина, грибы, моцарелла, фирменный соус, дунайский перец','Ысталған сиыр еті, саңырауқұлақ, моцарелла, фирмалық тұздық, бұрыш',3500,'🍕',13],
  ['pizza','Полло','Полло','Моцарелла, сыр, копчёная индейка','Моцарелла, ірімшік, ысталған күркетауық',3000,'🍕',14],
  ['pizza','Орда','Орда','Телятина, сыр, барбекю соус, помидоры, моцарелла, грибы','Бұзау еті, ірімшік, барбекю тұздығы, қызанақ, моцарелла, саңырауқұлақ',3500,'🍕',15]
];
if (db.prepare('SELECT COUNT(*) AS n FROM products').get().n === 0) {
  const insert = db.prepare(`INSERT INTO products (category,name_ru,name_kz,description_ru,description_kz,price,image,sort_order) VALUES (?,?,?,?,?,?,?,?)`);
  const tx = db.transaction(rows => rows.forEach(row => insert.run(...row)));
  tx(initialProducts);
}

if (process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) {
  const existing = db.prepare('SELECT id FROM admins WHERE username = ?').get(process.env.ADMIN_USERNAME);
  if (!existing) db.prepare('INSERT INTO admins (username,password_hash) VALUES (?,?)').run(process.env.ADMIN_USERNAME, bcrypt.hashSync(process.env.ADMIN_PASSWORD, 12));
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/[^a-zA-Z0-9._-]/g, '')}`)
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (_req, file, cb) => {
  cb(null, ['image/jpeg','image/png','image/webp'].includes(file.mimetype));
}});
const requireAdmin = (req, res, next) => req.session.admin ? next() : res.status(401).json({ error: 'Требуется вход в админ-панель' });

app.get('/api/config', (_req, res) => res.json({ whatsappNumber: process.env.WHATSAPP_NUMBER || '', restaurantName: 'Shish Lavash' }));
app.get('/api/products', (_req, res) => res.json(db.prepare('SELECT * FROM products WHERE available = 1 ORDER BY sort_order, id').all()));
app.post('/api/orders', (req, res) => {
  const { customerName, phone, address = '', comment = '', items } = req.body || {};
  if (!customerName || !phone || !Array.isArray(items) || !items.length) return res.status(400).json({ error: 'Заполните имя, телефон и корзину' });
  const ids = items.map(x => Number(x.id)).filter(Number.isInteger);
  if (!ids.length) return res.status(400).json({ error: 'Корзина пуста' });
  const products = db.prepare(`SELECT id,name_ru,price FROM products WHERE available=1 AND id IN (${ids.map(() => '?').join(',')})`).all(...ids);
  const byId = new Map(products.map(p => [p.id,p]));
  let total = 0;
  const safeItems = [];
  for (const item of items) {
    const p = byId.get(Number(item.id)); const qty = Math.max(1, Math.min(30, Number(item.quantity) || 1));
    if (!p) continue; total += p.price * qty; safeItems.push({ id:p.id, name:p.name_ru, price:p.price, quantity:qty });
  }
  if (!safeItems.length) return res.status(400).json({ error: 'Товары не найдены' });
  const info = db.prepare('INSERT INTO orders (customer_name,phone,address,comment,items,total) VALUES (?,?,?,?,?,?)').run(String(customerName).slice(0,100),String(phone).slice(0,40),String(address).slice(0,250),String(comment).slice(0,500),JSON.stringify(safeItems),total);
  res.json({ ok:true, orderId:info.lastInsertRowid, total, items:safeItems, whatsappNumber:process.env.WHATSAPP_NUMBER || '' });
});

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body || {};
  const admin = db.prepare('SELECT * FROM admins WHERE username=?').get(String(username || ''));
  if (!admin || !bcrypt.compareSync(String(password || ''), admin.password_hash)) return res.status(401).json({ error:'Неверный логин или пароль' });
  req.session.admin = { id:admin.id, username:admin.username }; res.json({ ok:true });
});
app.post('/api/admin/logout', requireAdmin, (req,res) => req.session.destroy(() => res.json({ok:true})));
app.get('/api/admin/me', (req,res) => res.json({ authenticated:!!req.session.admin, username:req.session.admin?.username || '' }));
app.get('/api/admin/products', requireAdmin, (_req,res) => res.json(db.prepare('SELECT * FROM products ORDER BY sort_order,id').all()));
app.post('/api/admin/products', requireAdmin, upload.single('image'), (req,res) => {
  const b=req.body; const image=req.file ? `/uploads/${req.file.filename}` : (b.image || '');
  const result=db.prepare(`INSERT INTO products (category,name_ru,name_kz,description_ru,description_kz,price,image,available,sort_order) VALUES (?,?,?,?,?,?,?,?,?)`).run(b.category,b.name_ru,b.name_kz,b.description_ru||'',b.description_kz||'',Math.max(0,Number(b.price)||0),image,b.available==='0'?0:1,Number(b.sort_order)||0);
  res.json({ok:true,id:result.lastInsertRowid});
});
app.put('/api/admin/products/:id', requireAdmin, upload.single('image'), (req,res) => {
  const b=req.body; const old=db.prepare('SELECT image FROM products WHERE id=?').get(req.params.id); if(!old) return res.status(404).json({error:'Товар не найден'});
  const image=req.file ? `/uploads/${req.file.filename}` : (b.image !== undefined ? b.image : old.image);
  db.prepare(`UPDATE products SET category=?,name_ru=?,name_kz=?,description_ru=?,description_kz=?,price=?,image=?,available=?,sort_order=? WHERE id=?`).run(b.category,b.name_ru,b.name_kz,b.description_ru||'',b.description_kz||'',Math.max(0,Number(b.price)||0),image,b.available==='0'?0:1,Number(b.sort_order)||0,req.params.id);
  res.json({ok:true});
});
app.delete('/api/admin/products/:id', requireAdmin, (req,res) => { db.prepare('DELETE FROM products WHERE id=?').run(req.params.id); res.json({ok:true}); });
app.get('/api/admin/orders', requireAdmin, (_req,res) => res.json(db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 200').all()));
app.patch('/api/admin/orders/:id', requireAdmin, (req,res) => { db.prepare('UPDATE orders SET status=? WHERE id=?').run(String(req.body.status||'new'),req.params.id); res.json({ok:true}); });

app.get('/admin', (_req,res) => res.sendFile(path.join(__dirname,'public','admin.html')));
app.get('*', (_req,res) => res.sendFile(path.join(__dirname,'public','index.html')));
app.listen(PORT, () => console.log(`Shish Lavash demo listening on ${PORT}`));
