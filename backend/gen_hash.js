const bcrypt = require('bcryptjs');

async function main() {
  const hash = await bcrypt.hash('123', 10);
  console.log('Hash:', hash);
  const match = await bcrypt.compare('123', hash);
  console.log('Verify:', match);
}

main();
