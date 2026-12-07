/**
 * app.js - Express Application Factory for ApexWorkforce Platform
 */

const express = require('express');
const path = require('path');
const { JsonDatabase } = require('./db');
const { LeaveService } = require('./services/leaveService');
const { AvailabilityService } = require('./services/availabilityService');
const { createAuthRouter } = require('./routes/authRoutes');
const { createEmployeeRouter } = require('./routes/employeeRoutes');
const { createLeaveRouter } = require('./routes/leaveRoutes');
const { createOrgRouter } = require('./routes/orgRoutes');

function createApp(options = {}) {
  const app = express();
  const db = new JsonDatabase(options.dataFile);
  const leaveService = new LeaveService(db);
  const availabilityService = new AvailabilityService(db);

  // Core middleware
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true }));

  // CORS support for local development / API clients
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Session-Token');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  // Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({
      status: 'ok',
      service: 'ApexWorkforce Express API',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime())
    });
  });

  // Mount REST API routes
  app.use('/api/auth', createAuthRouter(db));
  app.use('/api/employees', createEmployeeRouter(db));
  app.use('/api/leave-requests', createLeaveRouter(db, leaveService));
  app.use('/api', createOrgRouter(db, availabilityService));

  // Serve static frontend exclusively from public/
  const publicDir = path.resolve(__dirname, '..', 'public');
  app.use(
    express.static(publicDir, {
      index: 'index.html'
    })
  );

  // 404 handler for unknown API endpoints
  app.use('/api', (req, res) => {
    res.status(404).json({
      success: false,
      message: `API endpoint not found: ${req.method} ${req.originalUrl}`
    });
  });

  // Global error handler
  app.use((err, req, res, _next) => {
    console.error('[Express Error]', err);
    res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Internal server error'
    });
  });

  return { app, db, leaveService, availabilityService };
}

module.exports = { createApp };
