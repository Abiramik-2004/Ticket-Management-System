
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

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

// Health check route
app.get('/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    message: 'Server is healthy'
  });
});

// API routes
app.use('/api', routes);

// Frontend build location inside Docker image
const clientDist = path.resolve(__dirname, '../client-dist');

// Serve React frontend if the build exists
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));

  // React frontend routes
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(path.join(clientDist, 'index.html'), (err) => {
      if (err) next(err);
    });
  });
} else {
  // Local backend-only development
  app.get('/', (_req, res) => {
    res.status(200).json({
      message: 'Helpdesk Ticket Management API is running!',
      status: 'success'
    });
  });
}

// 404 handler
app.use(notFoundHandler);

// Error handler
app.use(errorHandler);

module.exports = app;
