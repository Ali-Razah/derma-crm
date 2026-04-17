const pool = require('../config/db');

exports.getAllLeads = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM leads ORDER BY created_at DESC');
        const leads = rows.map(l => ({
            id: String(l.id),
            name: l.name || 'Unknown',
            phone: l.phone,
            email: l.email || '',
            source: l.source || 'Manual',
            status: l.status || 'NEW',
            notes: l.notes || '',
            assignedTo: l.assigned_to || '',
            pipelineStage: l.pipeline_stage,
            tags: l.tags ? JSON.parse(l.tags) : [],
            isQualified: !!l.is_qualified,
            createdAt: l.created_at,
            updatedAt: l.updated_at,
            lastActivity: l.updated_at,
            history: []
        }));
        res.json(leads);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.getLeadById = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM leads WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Lead not found' });
        const l = rows[0];
        res.json({
            id: String(l.id),
            name: l.name || 'Unknown',
            phone: l.phone,
            email: l.email || '',
            source: l.source,
            status: l.status,
            notes: l.notes || '',
            assignedTo: l.assigned_to || '',
            pipelineStage: l.pipeline_stage,
            tags: l.tags ? JSON.parse(l.tags) : [],
            isQualified: !!l.is_qualified,
            createdAt: l.created_at,
        });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createLead = async (req, res) => {
    const { phone, name, email, source, status, notes, assignedTo } = req.body;

    if (!phone) return res.status(400).json({ error: 'Phone number is required' });

    try {
        const [result] = await pool.query(
            'INSERT INTO leads (phone, name, email, source, status, notes, assigned_to) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [phone, name || 'Unknown', email || null, source || 'Manual', status || 'NEW', notes || null, assignedTo || null]
        );
        res.status(201).json({ message: 'Lead created successfully', id: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Lead with this phone number already exists' });
        }
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.updateLead = async (req, res) => {
    const { id } = req.params;
    const { name, status, notes, assignedTo, pipelineStage, isQualified } = req.body;

    try {
        const updates = [];
        const values = [];

        if (name !== undefined) { updates.push('name = ?'); values.push(name); }
        if (status !== undefined) { updates.push('status = ?'); values.push(status); }
        if (notes !== undefined) { updates.push('notes = ?'); values.push(notes); }
        if (assignedTo !== undefined) { updates.push('assigned_to = ?'); values.push(assignedTo); }
        if (pipelineStage !== undefined) { updates.push('pipeline_stage = ?'); values.push(pipelineStage); }
        if (isQualified !== undefined) { updates.push('is_qualified = ?'); values.push(isQualified); }

        if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });

        values.push(id);
        const [result] = await pool.query(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`, values);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Lead not found' });
        res.json({ message: 'Lead updated successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
