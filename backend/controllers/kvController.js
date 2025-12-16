const pool = require('../config/db');

exports.saveKey = async (req, res) => {
    const { key, value } = req.body;
    try {
        await pool.query(
            "INSERT INTO kv_store (key_name, value_data) VALUES ($1, $2) ON CONFLICT (key_name) DO UPDATE SET value_data = EXCLUDED.value_data",
            [key, value]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};