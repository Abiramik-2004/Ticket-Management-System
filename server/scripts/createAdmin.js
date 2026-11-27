// usage: ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run seed:admin
require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../src/models/User');

(async () => {
  const { MONGO_URI, ADMIN_NAME = 'Desk Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!MONGO_URI || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD first');
    process.exit(1);
  }
  await mongoose.connect(MONGO_URI);
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.toLowerCase() },
    { name: ADMIN_NAME, passwordHash, role: 'admin' },
    { upsert: true, setDefaultsOnInsert: true }
  );
  console.log(`admin ready: ${ADMIN_EMAIL}`);
  await mongoose.disconnect();
})();
