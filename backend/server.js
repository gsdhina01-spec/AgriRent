const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'agriadmin123';

const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'agrirent'
};

if (process.env.DB_HOST) {
  dbConfig.ssl = {
    minVersion: 'TLSv1.2',
    rejectUnauthorized: true
  };
}

const db = mysql.createPool(dbConfig);

const checkAdmin = (req, res, next) => {
  if (req.headers['x-admin-password'] !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized: Invalid admin password' });
  }
  next();
};

// 1. REGISTER NEW USER
app.post('/api/register', (req, res) => {
  const { name, phone, password, city } = req.body;
  const sql = 'INSERT INTO users (name, phone, password, city) VALUES (?, ?, ?, ?)';
  db.query(sql, [name, phone, password, city], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ error: 'Phone number already registered!' });
      }
      return res.status(500).json({ error: err.message });
    }
    res.json({ id: result.insertId, name, phone, city });
  });
});

// 2. LOGIN USER
app.post('/api/login', (req, res) => {
  const { phone, password } = req.body;
  const sql = 'SELECT id, name, phone, city FROM users WHERE phone = ? AND password = ?';
  db.query(sql, [phone, password], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    if (results.length === 0) {
      return res.status(401).json({ error: 'Invalid phone number or password' });
    }
    res.json(results[0]);
  });
});

// 3. GET ALL EQUIPMENT
app.get('/api/equipment', (req, res) => {
  db.query('SELECT * FROM equipment', (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

// 4. BOOK EQUIPMENT
app.put('/api/equipment/:id/book', (req, res) => {
  const { booked_by } = req.body;
  const sql = "UPDATE equipment SET availability = 'Booked', booked_by = ? WHERE id = ? AND availability = 'Available'";
  db.query(sql, [booked_by || 'Guest', req.params.id], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    if (result.affectedRows === 0) {
      return res.status(400).json({ error: 'Equipment is already booked' });
    }
    res.json({ message: 'Booked successfully!' });
  });
});

// 5. ADMIN: ADD EQUIPMENT
app.post('/api/equipment', checkAdmin, (req, res) => {
  const { name, category, price_per_day, location } = req.body;
  const sql = 'INSERT INTO equipment (name, category, price_per_day, location) VALUES (?, ?, ?, ?)';
  db.query(sql, [name, category, price_per_day, location], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id: result.insertId, message: 'Equipment added!' });
  });
});

// 6. ADMIN: RESET AVAILABILITY
app.put('/api/equipment/:id/reset', checkAdmin, (req, res) => {
  const sql = "UPDATE equipment SET availability = 'Available', booked_by = NULL WHERE id = ?";
  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Marked as Available!' });
  });
});

// 7. ADMIN: DELETE EQUIPMENT
app.delete('/api/equipment/:id', checkAdmin, (req, res) => {
  const sql = 'DELETE FROM equipment WHERE id = ?';
  db.query(sql, [req.params.id], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Equipment deleted!' });
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Backend running on port ${PORT}`);
});