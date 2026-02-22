import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database('recycling_v3.db');

// Initialize database with new schema
db.exec(`
  CREATE TABLE IF NOT EXISTS suppliers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    tax_id TEXT,
    phone TEXT,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT CHECK(type IN ('inbound', 'outbound')),
    entity_id INTEGER, -- supplier_id if inbound, destination_id if outbound
    destination_name TEXT, -- 'נקודה ירוקה', 'סייקל', etc.
    material_type TEXT NOT NULL,
    weight REAL DEFAULT 0,
    quantity INTEGER DEFAULT 0,
    unit_price_kg REAL DEFAULT 0,
    unit_price_container REAL DEFAULT 0,
    total_amount REAL DEFAULT 0,
    date TEXT NOT NULL,
    doc_number TEXT,
    notes TEXT,
    status TEXT DEFAULT 'נקלט',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS purchases (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transaction_id INTEGER UNIQUE,
    unit_price REAL DEFAULT 0,
    total_amount REAL DEFAULT 0,
    FOREIGN KEY(transaction_id) REFERENCES transactions(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    supplier_id INTEGER,
    amount REAL NOT NULL,
    date TEXT NOT NULL,
    method TEXT, -- מזומן, העברה, צ'ק
    reference TEXT,
    notes TEXT,
    FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
  );

  CREATE TABLE IF NOT EXISTS container_costs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination_name TEXT NOT NULL,
    material_type TEXT,
    cost_per_unit REAL NOT NULL,
    quantity INTEGER DEFAULT 0,
    date TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS logistics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    transporter_name TEXT NOT NULL,
    type TEXT CHECK(type IN ('inbound', 'outbound')),
    price REAL NOT NULL,
    date TEXT NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  app.use(express.json());

  // Container Costs API
  try {
    db.prepare('ALTER TABLE container_costs ADD COLUMN quantity INTEGER DEFAULT 0').run();
  } catch (e) {}
  try {
    db.prepare('ALTER TABLE container_costs ADD COLUMN material_type TEXT').run();
  } catch (e) {}

  app.get('/api/container-costs', (req, res) => {
    const rows = db.prepare('SELECT * FROM container_costs ORDER BY date DESC').all();
    res.json(rows);
  });

  app.post('/api/container-costs', (req, res) => {
    const { destination_name, material_type, cost_per_unit, quantity, date } = req.body;
    const info = db.prepare('INSERT INTO container_costs (destination_name, material_type, cost_per_unit, quantity, date) VALUES (?, ?, ?, ?, ?)').run(destination_name, material_type, cost_per_unit, quantity || 0, date);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete('/api/container-costs/:id', (req, res) => {
    db.prepare('DELETE FROM container_costs WHERE id = ?').run(req.params.id);
    res.status(204).send();
  });

  // Logistics API
  app.get('/api/logistics', (req, res) => {
    const rows = db.prepare('SELECT * FROM logistics ORDER BY date DESC').all();
    res.json(rows);
  });

  app.post('/api/logistics', (req, res) => {
    const { transporter_name, type, price, date, notes } = req.body;
    const info = db.prepare('INSERT INTO logistics (transporter_name, type, price, date, notes) VALUES (?, ?, ?, ?, ?)').run(transporter_name, type, price, date, notes);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete('/api/logistics/:id', (req, res) => {
    db.prepare('DELETE FROM logistics WHERE id = ?').run(req.params.id);
    res.status(204).send();
  });

  // Suppliers API
  app.get('/api/suppliers', (req, res) => {
    const rows = db.prepare('SELECT * FROM suppliers ORDER BY name').all();
    res.json(rows);
  });

  app.post('/api/suppliers', (req, res) => {
    const { name, tax_id, phone, notes } = req.body;
    console.log('Adding supplier:', name);
    const info = db.prepare('INSERT INTO suppliers (name, tax_id, phone, notes) VALUES (?, ?, ?, ?)').run(name, tax_id, phone, notes);
    res.json({ id: info.lastInsertRowid });
  });

  // Transactions API
  app.get('/api/transactions', (req, res) => {
    const { type } = req.query;
    let query = `
      SELECT t.*, s.name as supplier_name
      FROM transactions t
      LEFT JOIN suppliers s ON t.entity_id = s.id AND t.type = 'inbound'
    `;
    if (type) {
      query += ` WHERE t.type = ?`;
      const rows = db.prepare(query + ` ORDER BY t.date DESC`).all(type);
      return res.json(rows);
    }
    const rows = db.prepare(query + ` ORDER BY t.date DESC`).all();
    res.json(rows);
  });

  app.post('/api/transactions', (req, res) => {
    const { 
      type, entity_id, destination_name, material_type, 
      weight, quantity, unit_price_kg, unit_price_container,
      date, doc_number, notes 
    } = req.body;
    
    console.log('New transaction request:', { type, entity_id, material_type, weight, quantity });

    const w = Number(weight) || 0;
    const q = Number(quantity) || 0;
    const upk = Number(unit_price_kg) || 0;
    const upc = Number(unit_price_container) || 0;
    const total = (w * upk) + (q * upc);

    const insertTx = db.transaction(() => {
      const info = db.prepare(`
        INSERT INTO transactions (
          type, entity_id, destination_name, material_type, 
          weight, quantity, unit_price_kg, unit_price_container, total_amount,
          date, doc_number, notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        type, entity_id, destination_name, material_type, 
        w, q, upk, upc, total,
        date, doc_number, notes
      );
      
      const txId = info.lastInsertRowid;

      if (type === 'inbound') {
        db.prepare('INSERT INTO purchases (transaction_id, unit_price, total_amount) VALUES (?, ?, ?)').run(txId, upk, total);
      }
      return txId;
    });

    try {
      const id = insertTx();
      console.log('Transaction saved with ID:', id);
      res.json({ id });
    } catch (err) {
      console.error('Error saving transaction:', err);
      res.status(500).json({ error: err.message });
    }
  });

  app.delete('/api/transactions/:id', (req, res) => {
    db.prepare('DELETE FROM transactions WHERE id = ?').run(req.params.id);
    res.status(204).send();
  });

  // Payments API
  app.get('/api/payments', (req, res) => {
    const rows = db.prepare(`
      SELECT p.*, s.name as supplier_name 
      FROM payments p 
      JOIN suppliers s ON p.supplier_id = s.id 
      ORDER BY p.date DESC
    `).all();
    res.json(rows);
  });

  app.post('/api/payments', (req, res) => {
    const { supplier_id, amount, date, method, reference, notes } = req.body;
    const info = db.prepare('INSERT INTO payments (supplier_id, amount, date, method, reference, notes) VALUES (?, ?, ?, ?, ?, ?)').run(supplier_id, amount, date, method, reference, notes);
    res.json({ id: info.lastInsertRowid });
  });

  // Financial Summary API
  app.get('/api/finance/summary', (req, res) => {
    const supplierBalances = db.prepare(`
      SELECT 
        s.id, 
        s.name,
        COALESCE((SELECT SUM(pur.total_amount) 
                  FROM transactions t 
                  JOIN purchases pur ON t.id = pur.transaction_id 
                  WHERE t.entity_id = s.id AND t.type = 'inbound'), 0) as total_purchases,
        COALESCE((SELECT SUM(amount) FROM payments WHERE supplier_id = s.id), 0) as total_paid
      FROM suppliers s
      GROUP BY s.id
    `).all();
    res.json(supplierBalances);
  });

  app.get('/api/stats/dashboard', (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const stats = {
      todayIn: db.prepare("SELECT SUM(weight) as total FROM transactions WHERE type='inbound' AND date=?").get(today).total || 0,
      todayInQty: db.prepare("SELECT SUM(quantity) as total FROM transactions WHERE type='inbound' AND date=?").get(today).total || 0,
      todayOut: db.prepare("SELECT SUM(weight) as total FROM transactions WHERE type='outbound' AND date=?").get(today).total || 0,
      todayOutQty: db.prepare("SELECT SUM(quantity) as total FROM transactions WHERE type='outbound' AND date=?").get(today).total || 0,
      totalDebt: db.prepare(`
        SELECT 
          COALESCE((SELECT SUM(total_amount) FROM purchases), 0) - 
          COALESCE((SELECT SUM(amount) FROM payments), 0) as debt
      `).get().debt || 0,
      byDestination: db.prepare(`
        SELECT destination_name, SUM(weight) as total, SUM(quantity) as total_qty
        FROM transactions 
        WHERE type='outbound' 
        GROUP BY destination_name
      `).all(),
      bySupplier: db.prepare(`
        SELECT 
          s.name, 
          SUM(t.weight) as total_weight, 
          SUM(t.quantity) as total_qty,
          COALESCE((SELECT SUM(pur.total_amount) 
                    FROM transactions t2 
                    JOIN purchases pur ON t2.id = pur.transaction_id 
                    WHERE t2.entity_id = s.id AND t2.type = 'inbound'), 0) -
          COALESCE((SELECT SUM(amount) FROM payments WHERE supplier_id = s.id), 0) as balance
        FROM transactions t
        JOIN suppliers s ON t.entity_id = s.id
        WHERE t.type = 'inbound'
        GROUP BY s.id
      `).all(),
      logisticsSummary: db.prepare(`
        SELECT transporter_name, SUM(price) as total_cost, COUNT(*) as trip_count
        FROM logistics
        GROUP BY transporter_name
      `).all(),
      profitAnalysis: db.prepare(`
        SELECT 
          t.date,
          t.destination_name,
          SUM(t.total_amount) as revenue,
          SUM(t.quantity * COALESCE((SELECT cost_per_unit FROM container_costs cc WHERE cc.destination_name = t.destination_name AND cc.date <= t.date ORDER BY cc.date DESC LIMIT 1), 0)) as cost
        FROM transactions t
        WHERE t.type = 'outbound'
        GROUP BY t.date, t.destination_name
      `).all()
    };
    res.json(stats);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
