const pool = require('../config/db');

exports.getDashboardStats = async (req, res) => {
    try {
        // 1. Core Counts
        const [totalLeadsResult] = await pool.query('SELECT COUNT(*) as count FROM leads');
        const [qualifiedLeadsResult] = await pool.query('SELECT COUNT(*) as count FROM leads WHERE is_qualified = true');
        const [totalCampaignsResult] = await pool.query('SELECT COUNT(*) as count FROM campaigns');
        
        // 2. Lead Funnel (Pipeline Stages)
        const [pipelineStagesResult] = await pool.query('SELECT pipeline_stage as stage, COUNT(*) as count FROM leads GROUP BY pipeline_stage');

        // 3. Client Growth (New vs Returning per month for last 6 months)
        // New: Clients created in that month
        // Returning: Visits in that month from clients created BEFORE that month
        const [clientGrowthResult] = await pool.query(`
            SELECT 
                DATE_FORMAT(c.created_at, '%b') as month,
                COUNT(DISTINCT CASE WHEN v.id IS NULL THEN c.id END) as new_clients,
                COUNT(DISTINCT CASE WHEN v.id IS NOT NULL THEN v.client_id END) as returning_clients,
                MONTH(c.created_at) as month_num
            FROM (
                SELECT id, created_at FROM clients 
                WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
            ) c
            LEFT JOIN visits v ON v.client_id = c.id AND DATE_FORMAT(v.date, '%Y-%m') = DATE_FORMAT(c.created_at, '%Y-%m')
            GROUP BY month, month_num
            ORDER BY month_num ASC
        `);

        // 4. Executive Retention Stats
        const [activeClientsResult] = await pool.query('SELECT COUNT(*) as count FROM clients WHERE last_visit >= DATE_SUB(NOW(), INTERVAL 6 MONTH)');
        const [totalClientsResult] = await pool.query('SELECT COUNT(*) as count FROM clients');
        const [churnRiskResult] = await pool.query('SELECT COUNT(*) as count FROM clients WHERE last_visit < DATE_SUB(NOW(), INTERVAL 6 MONTH) OR last_visit IS NULL');

        const totalClients = totalClientsResult[0].count || 0;
        const activeClients = activeClientsResult[0].count || 0;
        const retentionRate = totalClients > 0 ? Math.round((activeClients / totalClients) * 100) : 0;

        const stats = {
            total_leads: totalLeadsResult[0].count,
            qualified_leads: qualifiedLeadsResult[0].count,
            total_campaigns: totalCampaignsResult[0].count,
            leads_by_stage: pipelineStagesResult,
            client_growth: clientGrowthResult,
            executive: {
                active_clients: activeClients,
                retention_rate: retentionRate,
                churn_risk: churnRiskResult[0].count
            }
        };

        res.json(stats);
    } catch (error) {
        console.error('Stats Error:', error);
        res.status(500).json({ error: 'Database error', details: error.message });
    }
};
