const pool = require('../config/db');

exports.getAllDoctors = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM doctors ORDER BY created_at ASC');
        const doctors = rows.map(d => ({
            id: String(d.id),
            name: d.name,
            specialization: d.specialization,
            qualification: d.qualification,
            licenseNumber: d.license_number,
            experienceYears: d.experience_years,
            gender: d.gender,
            phone: d.phone,
            email: d.email,
            avatar: d.avatar || '',
            color: d.color || '#cc9226',
            schedule: d.schedule ? JSON.parse(d.schedule) : []
        }));
        res.json(doctors);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createDoctor = async (req, res) => {
    const { name, specialization, qualification, licenseNumber, experienceYears, gender, phone, email, avatar, color, schedule } = req.body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    try {
        const [result] = await pool.query(
            `INSERT INTO doctors (name, specialization, qualification, license_number, experience_years, gender, phone, email, avatar, color, schedule)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, specialization || null, qualification || null, licenseNumber || null,
             experienceYears || 0, gender || null, phone || null, email || null,
             avatar || null, color || '#cc9226', schedule ? JSON.stringify(schedule) : null]
        );
        res.status(201).json({ message: 'Doctor created', id: result.insertId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Doctor email already exists' });
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.updateDoctor = async (req, res) => {
    const { id } = req.params;
    const { name, specialization, qualification, licenseNumber, experienceYears, gender, phone, email, avatar, color, schedule } = req.body;
    try {
        const [result] = await pool.query(
            `UPDATE doctors SET name=?, specialization=?, qualification=?, license_number=?, experience_years=?, gender=?, phone=?, email=?, avatar=?, color=?, schedule=?
             WHERE id=?`,
            [name, specialization || null, qualification || null, licenseNumber || null,
             experienceYears || 0, gender || null, phone || null, email || null,
             avatar || null, color || '#cc9226', schedule ? JSON.stringify(schedule) : null, id]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Doctor not found' });
        res.json({ message: 'Doctor updated' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.deleteDoctor = async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM doctors WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Doctor not found' });
        res.json({ message: 'Doctor deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
