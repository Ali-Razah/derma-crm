const pool = require('./config/db');

async function patch() {
    try {
        await pool.query('ALTER TABLE promotions MODIFY image LONGTEXT;');
        console.log("Patched successfully");
    } catch (e) {
        console.error(e);
    } finally {
        pool.end();
    }
}
patch();
