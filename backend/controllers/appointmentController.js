const pool = require('../config/db');

exports.getAllAppointments = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM appointments ORDER BY date DESC');
        const appointments = rows.map(a => ({
            id: a.id,
            clientId: a.client_id,
            clientName: a.client_name,
            serviceId: a.service_id,
            serviceName: a.service_name,
            date: a.date,
            status: a.status,
            doctor: a.doctor,
            doctorId: a.doctor_id ? String(a.doctor_id) : null,
            source: a.source,
            createdBy: a.created_by
        }));
        res.json(appointments);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createAppointment = async (req, res) => {
    const { id, clientId, clientName, serviceId, serviceName, date, status, doctor, doctorId, source, createdBy } = req.body;
    if (!date) return res.status(400).json({ error: 'Date is required' });

    const aptId = id || `apt-${Date.now()}`;
    try {
        await pool.query(
            `INSERT INTO appointments (id, client_id, client_name, service_id, service_name, date, status, doctor, doctor_id, source, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [aptId, clientId || null, clientName || null, serviceId || null, serviceName || null,
             new Date(date), status || 'SCHEDULED', doctor || null,
             doctorId ? parseInt(doctorId) : null, source || 'Manual', createdBy || 'System']
        );
        res.status(201).json({ message: 'Appointment created', id: aptId });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Appointment ID already exists' });
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.updateAppointmentStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    try {
        const [result] = await pool.query('UPDATE appointments SET status = ? WHERE id = ?', [status, id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Appointment not found' });
        res.json({ message: 'Status updated' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.deleteAppointment = async (req, res) => {
    try {
        const [result] = await pool.query('DELETE FROM appointments WHERE id = ?', [req.params.id]);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Appointment not found' });
        res.json({ message: 'Appointment deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
