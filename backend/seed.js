const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

const SEED_PASSWORD = '1234';

const seed = async () => {
    try {
        console.log('Connecting to database...');

        // --- STEP 1: CREATE TABLES (If they don't exist) ---
        console.log('Creating tables...');
        
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                username VARCHAR(50) PRIMARY KEY,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(20) NOT NULL
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS cargos (
                id VARCHAR(50) PRIMARY KEY,
                listno VARCHAR(50),
                truck VARCHAR(50),
                supervisor VARCHAR(100),
                driver VARCHAR(100),
                date DATE,
                status VARCHAR(20),
                notes TEXT
            );
        `);

        // Shipments needs edits to be JSONB for the history log
        await pool.query(`
            CREATE TABLE IF NOT EXISTS shipments (
                id VARCHAR(50) PRIMARY KEY,
                parent_id VARCHAR(50),
                waybill VARCHAR(50),
                customer VARCHAR(100),
                phone VARCHAR(20),
                cargodetails TEXT,
                qty INTEGER,
                weight VARCHAR(20),
                freight NUMERIC(10,2),
                payment NUMERIC(10,2),
                balance NUMERIC(10,2),
                payment_status VARCHAR(20),
                booking DATE,
                delivery DATE,
                status VARCHAR(20),
                notes TEXT,
                edits JSONB DEFAULT '[]'
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS feedback (
                id SERIAL PRIMARY KEY,
                text TEXT,
                by_user VARCHAR(50),
                when_date TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS kv_store (
                key_name VARCHAR(100) PRIMARY KEY,
                value_data JSONB
            );
        `);
        
        console.log('Tables verified.');

        // --- STEP 2: CLEAR OLD DATA ---
        // We delete in specific order to avoid Foreign Key issues (if you had them)
        await pool.query('DELETE FROM shipments');
        await pool.query('DELETE FROM cargos');
        await pool.query('DELETE FROM users');
        await pool.query('DELETE FROM kv_store');
        console.log('Old data cleared.');

        // --- STEP 3: INSERT USERS ---
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(SEED_PASSWORD, salt);

        const users = [
            { u: 'admin', r: 'Admin' },
            { u: 'manager', r: 'Manager' },
            { u: 'ceo', r: 'CEO' },
            { u: 'customer', r: 'Customer' },
            { u: 'accountant', r: 'Accountant' },
            { u: 'cashier', r: 'Cashier' }
        ];

        for (const user of users) {
            await pool.query(
                "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)",
                [user.u, hash, user.r]
            );
        }
        console.log(`Created ${users.length} users with password '${SEED_PASSWORD}'.`);

        // --- STEP 4: INSERT SAMPLE CARGO ---
        const cargoId = 'C' + Date.now();
        await pool.query(
            `INSERT INTO cargos (id, listno, truck, supervisor, driver, date, status, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [cargoId, 'CL-001', 'TR-101', 'John Doe', 'Ali - T123', new Date(), 'Pending', 'Initial Seed Cargo']
        );

        // --- STEP 5: INSERT SAMPLE SHIPMENT ---
        const shipId = 'S' + Date.now();
        await pool.query(
            `INSERT INTO shipments (
                id, parent_id, waybill, customer, phone, cargodetails, qty, weight, 
                freight, payment, balance, payment_status, booking, delivery, status, notes, edits
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
            [
                shipId, cargoId, 'WB-1001', 'Acme Ltd', '0712345678', 'Electronics', 10, '500kg',
                1000.00, 200.00, 800.00, 'Partially Paid', new Date(), null, 'In Transit', 'Fragile', 
                JSON.stringify([]) 
            ]
        );

        // --- STEP 6: INSERT ACCOUNTING TEMPLATES ---
        const templates = {
            cargo: ['Cargo ID','Cargo Name','Route','Estimated Cost','Actual Cost','Difference','Comment'],
            financial: ['Date','Description','Debit','Credit','Balance','Prepared By']
        };
        await pool.query(
            "INSERT INTO kv_store (key_name, value_data) VALUES ($1, $2)",
            ['sc_accountant_templates_v1', JSON.stringify(templates)]
        );
        
        console.log('---------------------------------');
        console.log('SEEDING COMPLETE. You may now start server.js');
        process.exit(0);

    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
};

seed();