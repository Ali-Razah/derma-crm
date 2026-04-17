const pool = require('../config/db');

exports.handleOpenClawWebhook = async (req, res) => {
    try {
        const payload = req.body;
        
        // Log the raw webhook payload for debugging
        await pool.query(
            'INSERT INTO webhook_logs (event_type, payload, processed) VALUES (?, ?, ?)',
            [payload.event || 'message_received', JSON.stringify(payload), false]
        );

        // Acknowledge the webhook receipt immediately so OpenClaw doesn't retry
        res.status(200).send('Webhook received');

        // Extract necessary data from typical WhatsApp webhook
        // Example structure (will vary based on OpenClaw's actual payload):
        const phone_number = payload.from || payload.phone;
        const messageContent = payload.text || payload.message;
        const messageId = payload.message_id || payload.id;
        
        if (!phone_number) {
            console.log("Webhook payload didn't contain a phone number, skipping lead creation.");
            return;
        }

        // 1. Check if Lead exists or create a new one
        let leadId;
        const [existingLeads] = await pool.query('SELECT id FROM leads WHERE phone_number = ?', [phone_number]);
        
        if (existingLeads.length > 0) {
            leadId = existingLeads[0].id;
        } else {
            const name = payload.name || payload.pushName || 'Unknown';
            const [newLead] = await pool.query(
                'INSERT INTO leads (phone_number, name, source) VALUES (?, ?, ?)',
                [phone_number, name, 'openclaw']
            );
            leadId = newLead.insertId;
        }

        // 2. If there is a message content, save it to the messages table
        if (messageContent) {
            await pool.query(
                'INSERT INTO messages (lead_id, role, content, status, openclaw_message_id) VALUES (?, ?, ?, ?, ?)',
                [leadId, 'user', messageContent, 'delivered', messageId || null]
            );

            // 3. Qualification Engine Logic
            const lowerContent = messageContent.toLowerCase();
            const qualificationKeywords = ['price', 'buy', 'interested', 'demo', 'cost', 'quote', 'book', 'schedule'];
            
            const isQualified = qualificationKeywords.some(keyword => lowerContent.includes(keyword));
            
            if (isQualified) {
                await pool.query('UPDATE leads SET is_qualified = true, pipeline_stage = ? WHERE id = ?', ['qualified', leadId]);
                console.log(`Lead ${leadId} automatically qualified based on message content.`);
            }
        }

        // Update the webhook log to mark it as processed
        await pool.query('UPDATE webhook_logs SET processed = ? WHERE payload->>"$.message_id" = ?', [true, messageId]);

    } catch (error) {
        console.error('Error handling OpenClaw webhook:', error);
        // We already sent a 200 OK above, the error is just logged and not exposed.
    }
};
