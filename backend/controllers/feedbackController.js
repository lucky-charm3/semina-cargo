const pool = require('../config/db');

exports.getAllFeedback = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM feedback ORDER BY id DESC');
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Database error' });
    }
};

exports.createFeedback = async (req, res) => {
    const { text, by, when } = req.body;
    
    if (!text) {
        return res.status(400).json({ error: 'Feedback text is empty' });
    }

    const timestamp = when || new Date().toISOString();

    try {
        await pool.query(
            'INSERT INTO feedback (text, by_user, when_date) VALUES ($1, $2, $3)',
            [text, by, timestamp]
        );
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
};