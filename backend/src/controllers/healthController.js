const mongoose = require('mongoose');

function healthCheck(_req, res) {
  const readyStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const dbState = readyStateMap[mongoose.connection.readyState] || 'unknown';
  const isHealthy = mongoose.connection.readyState === 1;

  res.status(isHealthy ? 200 : 503).json({
    success: isHealthy,
    service: 'cloudpulse-api',
    status: isHealthy ? 'ok' : 'degraded',
    database: dbState,
    timestamp: new Date().toISOString(),
  });
}

module.exports = { healthCheck };

