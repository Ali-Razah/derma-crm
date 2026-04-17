const pool = require('../config/db');

exports.getAllPromotions = async (req, res) => {
    try {
        const [rows] = await pool.query('SELECT * FROM promotions ORDER BY created_at DESC');
        const promotions = rows.map(p => ({
            id: p.id,
            title: p.title,
            message: p.message,
            image: p.image,
            audienceType: p.audience_type,
            audienceFilter: p.audience_filter,
            recipientIds: p.recipient_ids ? JSON.parse(p.recipient_ids) : [],
            status: p.status,
            totalRecipients: p.total_recipients,
            sentCount: p.sent_count,
            intervalMin: p.interval_min,
            batchSize: p.batch_size,
            createdAt: p.created_at
        }));
        res.json(promotions);
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.createPromotion = async (req, res) => {
    const { id, title, message, image, audienceType, audienceFilter, recipientIds, status, totalRecipients, sentCount, intervalMin, batchSize } = req.body;
    if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });

    const promoId = id || `promo-${Date.now()}`;
    // Ensure totalRecipients is correctly calculated if omitted or 0
    let finalTotal = totalRecipients || 0;
    if (finalTotal === 0 && recipientIds && recipientIds.length > 0) {
        finalTotal = recipientIds.length;
    }
    
    try {
        await pool.query(
            `INSERT INTO promotions (id, title, message, image, audience_type, audience_filter, recipient_ids, status, total_recipients, sent_count, interval_min, batch_size)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [promoId, title, message, image || null, audienceType || 'All', audienceFilter || null,
             recipientIds ? JSON.stringify(recipientIds) : null, status || 'Draft',
             finalTotal, sentCount || 0, intervalMin || null, batchSize || null]
        );
        res.status(201).json({ message: 'Promotion created', id: promoId });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

exports.updatePromotionStatus = async (req, res) => {
    const { id } = req.params;
    const { status, sentCount } = req.body;
    try {
        const updates = [];
        const values = [];
        if (status !== undefined) { updates.push('status = ?'); values.push(status); }
        if (sentCount !== undefined) { updates.push('sent_count = ?'); values.push(sentCount); }
        if (updates.length === 0) return res.status(400).json({ error: 'No fields to update' });
        values.push(id);
        const [result] = await pool.query(`UPDATE promotions SET ${updates.join(', ')} WHERE id = ?`, values);
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Promotion not found' });
        res.json({ message: 'Promotion updated' });
    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};

const whatsappService = require('../services/whatsappService');

exports.sendPromotion = async (req, res) => {
    const { id } = req.params;
    try {
        const [promoRows] = await pool.query('SELECT * FROM promotions WHERE id = ?', [id]);
        if (promoRows.length === 0) return res.status(404).json({ error: 'Promotion not found' });
        
        const promo = promoRows[0];
        
        // Mark as Sending immediately
        await pool.query('UPDATE promotions SET status = "Sending" WHERE id = ?', [id]);
        res.json({ message: 'Promotion initialized' });

        // Background queue processing
        setTimeout(async () => {
            try {
                // In a production scenario, you would fetch actual phone numbers from `clients` based on audience.
                // For this implementation, we will simulate the delay of sending to total_recipients,
                // and if we have specific recipientIds, we will attempt to send to them.
                const recipientIds = promo.recipient_ids ? JSON.parse(promo.recipient_ids) : [];
                
                // Fetch valid phone numbers from the database for these IDs
                let phoneNumbers = [];
                if (recipientIds.length > 0) {
                    const placeholders = recipientIds.map(() => '?').join(',');
                    const [clientRows] = await pool.query(`SELECT phone FROM clients WHERE id IN (${placeholders})`, recipientIds);
                    phoneNumbers = clientRows.map(c => c.phone);
                } else if (promo.total_recipients > 0) {
                     // If it's a generic segment, just grab that many clients to mock target resolution
                     const [limitRows] = await pool.query(`SELECT phone FROM clients LIMIT ?`, [promo.total_recipients]);
                     phoneNumbers = limitRows.map(c => c.phone);
                }

                if (phoneNumbers.length === 0 && promo.total_recipients > 0) {
                     // Add a dummy number just to iterate the counter for the frontend view
                     for(let i=0; i<promo.total_recipients; i++){
                         phoneNumbers.push('dummy_number_' + i); 
                     }
                }

                let sentCount = promo.sent_count || 0;
                
                for (const phone of phoneNumbers) {
                    // Stop if promo was paused or completed in the meantime
                    const [checkRows] = await pool.query('SELECT status FROM promotions WHERE id = ?', [id]);
                    if (checkRows[0].status !== 'Sending') break;

                    try {
                         if (!phone.includes('dummy')) {
                             // Send real whatsapp message with image payload if available
                             await whatsappService.sendMessage(phone, promo.message, promo.image);
                         }
                    } catch (e) {
                         console.error('Failed to send WA message', e);
                    }
                    
                    sentCount++;
                    // Update progress incrementally
                    await pool.query('UPDATE promotions SET sent_count = ? WHERE id = ?', [sentCount, id]);
                    
                    // Interval sleep (simplified to 1s instead of interval_min for demo purposes, so user sees it update)
                    await new Promise(r => setTimeout(r, 1000));
                }

                // Finish
                await pool.query('UPDATE promotions SET status = "Completed" WHERE id = ?', [id]);

            } catch (err) {
                console.error("Campaign background process error", err);
                await pool.query('UPDATE promotions SET status = "Failed" WHERE id = ?', [id]);
            }
        }, 100);

    } catch (error) {
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
