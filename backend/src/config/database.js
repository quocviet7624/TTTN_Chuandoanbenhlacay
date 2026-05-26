// src/config/database.js
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'smart_agri_db',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
  // Connection pool settings
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test kết nối khi khởi động
pool.connect((err, client, release) => {
  if (err) {
    console.error('❌ Lỗi kết nối PostgreSQL:', err.stack);
  } else {
    console.log('✅ Kết nối PostgreSQL thành công!');
    release();
  }
});

/**
 * Helper query có log lỗi tự động
 */
const query = async (text, params) => {
  const start = Date.now();
  try {
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log(`[DB] ${duration}ms | rows: ${result.rowCount} | ${text.substring(0, 60)}...`);
    }
    return result;
  } catch (error) {
    console.error('[DB ERROR]', error.message, '\nQuery:', text);
    throw error;
  }
};

module.exports = { pool, query };
