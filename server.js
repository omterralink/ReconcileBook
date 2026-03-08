const express = require('express');
const cors = require('cors');
const path = require('path');
const { Pool } = require('pg');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize database tables
async function initDB() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id SERIAL PRIMARY KEY,
        date DATE DEFAULT CURRENT_DATE,
        description TEXT NOT NULL,
        bank VARCHAR(50),
        amount DECIMAL(12,2),
        status VARCHAR(20) DEFAULT 'unmatched',
        invoice VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS inventory (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE,
        stock INTEGER DEFAULT 0,
        min_stock INTEGER DEFAULT 10,
        price DECIMAL(12,2),
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS whatsapp_orders (
        id SERIAL PRIMARY KEY,
        customer VARCHAR(255),
        phone VARCHAR(20),
        message TEXT,
        amount DECIMAL(12,2),
        status VARCHAR(20) DEFAULT 'new',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS bank_accounts (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        account_number VARCHAR(20),
        balance DECIMAL(12,2) DEFAULT 0,
        status VARCHAR(20) DEFAULT 'active'
      )
    `);

    // Insert sample data if empty
    const checkData = await pool.query('SELECT COUNT(*) FROM transactions');
    if (parseInt(checkData.rows[0].count) === 0) {
      await pool.query(`
        INSERT INTO transactions (date, description, bank, amount, status, invoice) VALUES
        ('2026-03-08', 'Payment from ABC Ltd', 'GTBank', 150000, 'matched', 'INV-001'),
        ('2026-03-08', 'Transfer - XYZ Suppliers', 'First Bank', -75000, 'matched', 'EXP-002'),
        ('2026-03-07', 'POS Transaction - Retail', 'GTBank', 45000, 'unmatched', NULL),
        ('2026-03-07', 'Cash Deposit', 'UBA', 200000, 'unmatched', NULL),
        ('2026-03-06', 'Payment from Global Corp', 'First Bank', 500000, 'matched', 'INV-003')
      `);

      await pool.query(`
        INSERT INTO inventory (name, sku, stock, min_stock, price) VALUES
        ('Indomie Noodles (Carton)', 'IND-50PK', 12, 20, 2500),
        ('Mama Gold Rice (50kg)', 'RICE-MG-50', 45, 10, 45000),
        ('Golden Penny Semolina', 'SEM-GP-10', 8, 15, 8500),
        ('Power Oil (4L)', 'OIL-PW-4L', 23, 12, 12000)
      `);

      await pool.query(`
        INSERT INTO bank_accounts (name, account_number, balance, status) VALUES
        ('GTBank', '0123456789', 1450000, 'active'),
        ('First Bank', '3098765432', 680000, 'active'),
        ('UBA', '2056789012', 320000, 'active')
      `);

      await pool.query(`
        INSERT INTO whatsapp_orders (customer, phone, message, amount, status) VALUES
        ('Adebola Stores', '+2348031234567', 'I need 50 cartons of Indomie noodles', 125000, 'new'),
        ('Mama Nkechi', '+2348059876543', 'Price for 20kg rice?', NULL, 'pending'),
        ('Emeka Trading', '+2348074567890', 'Paid for last order', 75000, 'paid')
      `);
    }

    console.log('✅ Database initialized');
  } catch (err) {
    console.error('Database init error:', err);
  }
}

// API Routes

// Get all transactions
app.get('/api/transactions', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM transactions ORDER BY date DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update transaction status
app.post('/api/transactions/:id/match', async (req, res) => {
  try {
    const { id } = req.params;
    const invoice = 'MATCH-' + Math.floor(Math.random() * 10000);
    await pool.query(
      'UPDATE transactions SET status = $1, invoice = $2 WHERE id = $3',
      ['matched', invoice, id]
    );
    res.json({ success: true, invoice });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auto-reconcile
app.post('/api/reconcile', async (req, res) => {
  try {
    const unmatched = await pool.query("SELECT * FROM transactions WHERE status = 'unmatched'");
    let matched = 0;

    for (let trans of unmatched.rows) {
      if (Math.abs(trans.amount) > 30000) { // Auto-match if amount > 30k
        const invoice = 'AUTO-' + Math.floor(Math.random() * 10000);
        await pool.query(
          'UPDATE transactions SET status = $1, invoice = $2 WHERE id = $3',
          ['matched', invoice, trans.id]
        );
        matched++;
      }
    }

    res.json({ matched, message: `Auto-matched ${matched} transactions` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get inventory
app.get('/api/inventory', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM inventory ORDER BY id');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update inventory
app.post('/api/inventory/:id/update', async (req, res) => {
  try {
    const { id } = req.params;
    const { stock } = req.body;
    await pool.query(
      'UPDATE inventory SET stock = $1, last_updated = CURRENT_TIMESTAMP WHERE id = $2',
      [stock, id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get bank accounts
app.get('/api/banks', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM bank_accounts');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get WhatsApp orders
app.get('/api/orders', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM whatsapp_orders ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update order status
app.post('/api/orders/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    await pool.query('UPDATE whatsapp_orders SET status = $1 WHERE id = $2', [status, id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Dashboard stats
app.get('/api/dashboard', async (req, res) => {
  try {
    const banks = await pool.query('SELECT SUM(balance) as total FROM bank_accounts');
    const pending = await pool.query("SELECT SUM(ABS(amount)) as total FROM transactions WHERE status = 'unmatched'");
    const unmatchedCount = await pool.query("SELECT COUNT(*) FROM transactions WHERE status = 'unmatched'");
    const lowStock = await pool.query('SELECT COUNT(*) FROM inventory WHERE stock < min_stock');

    res.json({
      balance: parseInt(banks.rows[0].total) || 0,
      pending: parseInt(pending.rows[0].total) || 0,
      unmatchedCount: parseInt(unmatchedCount.rows[0].count),
      lowStock: parseInt(lowStock.rows[0].count)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
initDB().then(() => {
  app.listen(PORT, () => {
    console.log(`🚀 FlowOps server running on port ${PORT}`);
  });
});
