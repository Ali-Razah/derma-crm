const pool = require('../config/db');

exports.getAllClients = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM clients ORDER BY created_at DESC');
        const clients = rows.map(c => {
            let dobStr = '';
            if (c.dob) {
                const d = new Date(c.dob);
                // Extract YYYY-MM-DD reliably
                if (!isNaN(d.getTime())) {
                    dobStr = d.toISOString().split('T')[0];
                }
            }
            return {
                ...c,
                dob: dobStr,
                tags: c.tags ? JSON.parse(c.tags) : [],
                isActive: !!c.is_active,
                visits: c.visits || 0,
                lastVisit: c.last_visit || null,
                nextVisit: c.next_visit || null,
                group: c.group || 'Standard',
                rateCard: c.rate_card || 'Default',
                createdBy: c.created_by || 'System',
                updatedBy: c.updated_by || 'System',
                createdAt: c.created_at,
                updatedAt: c.updated_at,
                consent: !!c.consent
            };
        });
        res.json(clients);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.getClientById = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM clients WHERE id = ?', [req.params.id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Client not found' });
        const c = rows[0];
        let dobStr = '';
        if (c.dob) {
            const d = new Date(c.dob);
            if (!isNaN(d.getTime())) {
                dobStr = d.toISOString().split('T')[0];
            }
        }
        res.json({
            ...c,
            dob: dobStr,
            tags: c.tags ? JSON.parse(c.tags) : [],
            isActive: !!c.is_active,
            group: c.group,
            rateCard: c.rate_card,
        });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createClient = async (req, res) => {
    const { id, name, phone, email, dob, gender, group, rateCard, address, isActive, visits, lastVisit, nextVisit, tags, notes, consent, avatar, createdBy, updatedBy } = req.body;

    if (!name) return res.status(400).json({ error: 'Name is required' });

    const clientId = id || `c-${Date.now()}`;
    try {
        await pool.query(
            `INSERT INTO clients (id, name, phone, email, dob, gender, \`group\`, rate_card, address, is_active, visits, last_visit, next_visit, tags, notes, consent, avatar, created_by, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [clientId, name, phone || null, email || null, dob || null, gender || null, group || 'Standard',
             rateCard || 'Default', address || null, isActive !== false, visits || 0,
             lastVisit || null, nextVisit || null, tags ? JSON.stringify(tags) : null,
             notes || null, consent || false, avatar || null, createdBy || 'System', updatedBy || 'System']
        );
        res.status(201).json({ message: 'Client created', id: clientId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Client already exists' });
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.updateClient = async (req, res) => {
    const { id } = req.params;
    const { name, phone, email, dob, gender, group, rateCard, address, isActive, visits, lastVisit, nextVisit, tags, notes, consent, avatar, updatedBy } = req.body;

    try {
        const [result] = await pool.query(
            `UPDATE clients SET name=?, phone=?, email=?, dob=?, gender=?, \`group\`=?, rate_card=?, address=?, is_active=?, visits=?, last_visit=?, next_visit=?, tags=?, notes=?, consent=?, avatar=?, updated_by=?
             WHERE id=?`,
            [name, phone || null, email || null, dob || null, gender || null, group || 'Standard',
             rateCard || 'Default', address || null, isActive !== false, visits || 0,
             lastVisit || null, nextVisit || null, tags ? JSON.stringify(tags) : null,
             notes || null, consent || false, avatar || null, updatedBy || 'System', id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Client not found' });
        res.json({ message: 'Client updated' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.deleteClient = async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM clients WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Client not found' });
        res.json({ message: 'Client deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
