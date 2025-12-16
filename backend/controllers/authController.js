const pool = require('../config/db');
const bcrypt = require('bcryptjs');

exports.login = async (req, res) => {
    const { username, password } = req.body;
    try {
        const result = await pool.query('SELECT * FROM users WHERE username = $1', [username.toLowerCase()]);
        if (result.rows.length === 0) return res.status(400).json({ msg: 'User not found' });

        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.password);
        
        if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

        res.json({ username: user.username, role: user.role });
    } catch (err) {
        res.status(500).send('Server error');
    }
};

exports.getUsers = async (req, res) => {
    const result = await pool.query('SELECT username, role FROM users');
    res.json(result.rows);
};

exports.createUser = async (req, res) => {
    const { username, password, role } = req.body;
    try {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(password, salt);
        await pool.query(
            "INSERT INTO users (username, password, role) VALUES ($1, $2, $3)", 
            [username.toLowerCase(), hash, role]
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.deleteUser = async (req, res) => {
    try {
        await pool.query('DELETE FROM users WHERE username = $1', [req.params.username]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};