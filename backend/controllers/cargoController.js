const pool = require('../config/db');

exports.getAllCargos = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM cargos ORDER BY date DESC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error while fetching cargos' });
    }
};

exports.upsertCargo = async (req, res) => {
    const c = req.body;


    if (!c.id || !c.listno) {
        return res.status(400).json({ error: 'Cargo ID and List Number are required' });
    }

    const query = `
        INSERT INTO cargos (id, listno, truck, supervisor, driver, date, status, notes)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        ON CONFLICT (id) DO UPDATE SET
        listno = EXCLUDED.listno,
        truck = EXCLUDED.truck,
        supervisor = EXCLUDED.supervisor,
        driver = EXCLUDED.driver,
        date = EXCLUDED.date,
        status = EXCLUDED.status,
        notes = EXCLUDED.notes
    `;

    const values = [
        c.id, 
        c.listno, 
        c.truck, 
        c.supervisor, 
        c.driver, 
        c.date, 
        c.status, 
        c.notes
    ];

    try {
        await pool.query(query, values);
        res.json({ success: true, message: 'Cargo saved successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};


exports.deleteCargo = async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM cargos WHERE id = $1', [id]);
        res.json({ success: true, message: 'Cargo deleted' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};