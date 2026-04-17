require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function seed() {
  const pool = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'crm_db',
    port: process.env.DB_PORT || 3306,
  });

  const hash = await bcrypt.hash('123', 10);
  console.log('Generated hash:', hash);

  // Delete old admin if exists
  await pool.execute("DELETE FROM users WHERE email = 'admin@admin.com'");
  
  // Insert fresh admin
  await pool.execute(
    "INSERT INTO users (name, email, password_hash, role, avatar) VALUES (?, ?, ?, ?, ?)",
    ['Admin', 'admin@admin.com', hash, 'admin', '']
  );
  
  console.log('Admin user seeded successfully!');

  // Verify
  const [rows] = await pool.execute("SELECT email, password_hash FROM users WHERE email = 'admin@admin.com'");
  if (rows.length > 0) {
    const match = await bcrypt.compare('123', rows[0].password_hash);
    console.log('Hash verification:', match ? '✅ PASS' : '❌ FAIL');
  }

  await pool.end();
}

seed().catch(console.error);
