const pool = require('../config/db');

exports.getAllCampaigns = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM campaigns ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createCampaign = async (req, res) => {
    const { name, message_template, scheduled_for, status } = req.body;
    
    if (!name || !message_template) {
        return res.status(400).json({ error: 'Name and message_template are required' });
    }

    try {
        const [result] = await pool.query(
            'INSERT INTO campaigns (name, message_template, scheduled_for, status) VALUES (?, ?, ?, ?)',
            [name, message_template, scheduled_for || null, status || 'draft']
        );
        res.status(201).json({ message: 'Campaign created successfully', id: result.insertId });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.deleteCampaign = async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM campaigns WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Campaign not found' });
        res.json({ message: 'Campaign deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
