const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config');
const routes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errors');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: '50kb' }));

if (config.env !== 'test') {
  app.use(morgan('tiny'));
}

// Homepage route
app.get('/', (_req, res) => {
  res.status(200).json({
    message: 'Helpdesk Ticket Management API is running!',
    status: 'success'
  });
});

// Health check route
app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    message: 'Server is healthy'
  });
});

// API routes
app.use('/api', routes);

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

module.exports = app;