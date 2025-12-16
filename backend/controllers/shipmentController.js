const pool = require('../config/db');

exports.getAllShipments = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM shipments');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.upsertShipment = async (req, res) => {
    const s = req.body;
    const edits = JSON.stringify(s.edits || []);
    
    const query = `
        INSERT INTO shipments (id, parent_id, waybill, customer, phone, cargodetails, qty, weight, freight, payment, balance, payment_status, booking, delivery, status, notes, edits)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        ON CONFLICT (id) DO UPDATE SET
        parent_id=EXCLUDED.parent_id, waybill=EXCLUDED.waybill, customer=EXCLUDED.customer, phone=EXCLUDED.phone, cargodetails=EXCLUDED.cargodetails,
        qty=EXCLUDED.qty, weight=EXCLUDED.weight, freight=EXCLUDED.freight, payment=EXCLUDED.payment, balance=EXCLUDED.balance,
        payment_status=EXCLUDED.payment_status, booking=EXCLUDED.booking, delivery=EXCLUDED.delivery, status=EXCLUDED.status,
        notes=EXCLUDED.notes, edits=EXCLUDED.edits
    `;
    
    const values = [
        s.id, s.parentId, s.waybill, s.customer, s.phone, s.cargodetails, s.qty, s.weight, 
        s.freight, s.payment, s.balance, s.paymentStatus, s.booking, s.delivery, s.status, s.notes, edits
    ];

    try {
        await pool.query(query, values);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteShipment = async (req, res) => {
    try {
        await pool.query('DELETE FROM shipments WHERE id = $1', [req.params.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};