const pool = require('../config/db');

exports.getMessagesForLead = async (req, res) => {
    const { lead_id } = req.params;
    try {
        const [rows] = await pool.query('SELECT * FROM messages WHERE lead_id = ? ORDER BY created_at ASC', [lead_id]);
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createMessage = async (req, res) => {
    const { lead_id } = req.params;
    const { role, content, status, openclaw_message_id } = req.body;

    if (!role || !content) {
        return res.status(400).json({ error: 'Role and content are required' });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO messages (lead_id, role, content, status, openclaw_message_id) VALUES (?, ?, ?, ?, ?)',
            [lead_id, role, content, status || 'sent', openclaw_message_id || null]
        );
        res.status(201).json({ message: 'Message recorded successfully', id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
