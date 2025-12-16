const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
require('dotenv').config();

const pool = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({
    contentSecurityPolicy: false,
})); 
app.use(cors());
app.use(express.json({ limit: '50mb' })); 
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use(express.static(path.join(__dirname, '../frontend/public')));

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/cargos', require('./routes/cargoRoutes'));
app.use('/api/shipments', require('./routes/shipmentRoutes'));
app.use('/api/kv', require('./routes/kvRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));


app.get('/api/sync', async (req, res) => {
    try {
        const resCargos = await pool.query('SELECT * FROM cargos ORDER BY date DESC');
        const resShipments = await pool.query('SELECT * FROM shipments ORDER BY booking DESC');
        const resKV = await pool.query('SELECT * FROM kv_store');
        
        const kvObj = {};
        resKV.rows.forEach(row => {
            kvObj[row.key_name] = row.value_data;
        });

        const formattedShipments = resShipments.rows.map(s => ({
            id: s.id,
            parentId: s.parent_id,
            waybill: s.waybill,
            customer: s.customer,
            phone: s.phone,
            cargodetails: s.cargodetails,
            qty: s.qty,
            weight: s.weight,
            freight: parseFloat(s.freight),
            payment: parseFloat(s.payment),
            balance: parseFloat(s.balance),
            paymentStatus: s.payment_status,
            booking: s.booking,
            delivery: s.delivery,
            status: s.status,
            notes: s.notes,
            edits: s.edits 
        }));

        res.json({
            cargos: resCargos.rows,
            shipments: formattedShipments,
            kv: kvObj
        });

    } catch (err) {
        console.error("Sync Error:", err);
        res.status(500).json({ error: 'Database connection unstable. Please refresh.' });
    }
});


app.listen(PORT, () => {
    console.log(`Semina Cargo Server running on http://localhost:${PORT}`);
    console.log(`Database Host: ${process.env.DB_HOST}`);
});