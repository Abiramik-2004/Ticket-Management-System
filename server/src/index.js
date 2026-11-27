const mongoose = require('mongoose');
const config = require('./config');
const app = require('./app');
const { wireEventHandlers } = require('./events/handlers');

async function main() {
  await mongoose.connect(config.mongoUri);
  console.log('mongo connected');

  wireEventHandlers();
  const server = app.listen(config.port, () => console.log(`helpdesk api on :${config.port}`));

  const shutdown = () => server.close(() => mongoose.disconnect().then(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('failed to start:', err);
  process.exit(1);
});
