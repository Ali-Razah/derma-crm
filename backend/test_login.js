const http = require('http');
const body = JSON.stringify({ email: 'admin@admin.com', password: '123' });
const options = { hostname: 'localhost', port: 3000, path: '/api/users/login', method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } };
const req = http.request(options, res => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => console.log('Status:', res.statusCode, '\nBody:', data));
});
req.on('error', e => console.error('Error:', e.message));
req.write(body);
req.end();
