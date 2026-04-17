const http = require('http');

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Mywicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc1OTQyOTE1LCJleHAiOjE3NzYwMjkzMTV9.8TJ2VQ61WdbyaRumxHTXdkbgecfXFv3Zc3G7YLYPySA';

const endpoints = ['/api/clients', '/api/leads', '/api/appointments', '/api/doctors', '/api/promotions', '/api/stats'];

async function testEndpoint(path) {
  return new Promise((resolve) => {
    const options = {
      hostname: 'localhost', port: 3000, path,
      method: 'GET',
      headers: { 'x-api-key': 'my_development_api_key_123' }
    };
    const req = http.request(options, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(data);
        const count = Array.isArray(parsed) ? parsed.length : JSON.stringify(parsed).substring(0, 50);
        console.log(`✅ ${path} → ${res.statusCode} (${Array.isArray(parsed) ? count + ' records' : count})`);
        resolve();
      });
    });
    req.on('error', e => { console.log(`❌ ${path} → ERROR: ${e.message}`); resolve(); });
    req.end();
  });
}

(async () => {
  console.log('Testing all API endpoints...\n');
  for (const ep of endpoints) await testEndpoint(ep);
  console.log('\nAll done!');
})();
