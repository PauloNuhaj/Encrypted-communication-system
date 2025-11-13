require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');
const logger = require('./utils/logger');

// ✅ Create uploads folder if not exists
const uploadsPath = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath);
  logger.info('📁 Created uploads/ directory');
}

// ✅ Initialize Express app
const app = express();

// ✅ MongoDB connection
const connectWithRetry = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    logger.info('✅ Connected to MongoDB');
  } catch (err) {
    logger.error(`❌ MongoDB connection error: ${err.message}`);
    logger.info('🔁 Retrying in 5 seconds...');
    setTimeout(connectWithRetry, 5000);
  }
};

connectWithRetry();

// ✅ Middleware
app.use((req, res, next) => {
  console.log(`>>> Incoming request: ${req.method} ${req.originalUrl}`);
  next();
});
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
    : '*',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ✅ Logging middleware
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path}`);
  next();
});

// ✅ Rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// ✅ Routes
app.get('/api/auth/me-test', (req, res) => {
  res.json({ message: 'auth me test works' });
});

try {
  app.use('/api/auth', require('./routes/auth'));
  logger.info('✅ Loaded /api/auth route');
} catch (err) {
  logger.error('❌ Failed to load /api/auth route:', err.stack || err);
}

try {
  app.use('/api/users', require('./routes/users'));
  logger.info('✅ Loaded /api/users route');
} catch (err) {
  logger.error('❌ Failed to load /api/users route:', err.message);
}

try {
  app.use('/api/files', require('./routes/fileRoutes')); // ✅ emri i ri
  logger.info('✅ Loaded /api/files route');
} catch (err) {
  logger.error('❌ Failed to load /api/files route:', err.message);
}

try {
  app.use('/api/messages', require('./routes/messages'));
  logger.info('✅ Loaded /api/messages route');
} catch (err) {
  logger.error('❌ Failed to load /api/messages route:', err.message);
}

try {
  app.use('/api/dashboard', require('./routes/dashboardRoutes'));
  logger.info('✅ Loaded /api/dashboard route');
} catch (err) {
  logger.error('❌ Failed to load /api/dashboard route:', err.message || err);
  console.error('❌ Error details:\n', err.stack);
}

// ✅ Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

// ✅ Static serving in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/dist', 'index.html'));
  });
}

// ✅ Error handler
app.use((err, req, res, next) => {
  logger.error(`❌ Error: ${err.stack}`);
  res.status(500).json({ error: 'Something went wrong!' });
});

// ✅ Start server
const PORT = process.env.PORT || 5001;
const server = app.listen(PORT,'0.0.0.0', () => {
  logger.info(`🚀 Server running on port ${PORT}`);
});

// ✅ Graceful shutdown
process.on('unhandledRejection', (err) => {
  logger.error(`💥 Unhandled Rejection: ${err.stack}`);
  server.close(() => process.exit(1));
});

process.on('uncaughtException', (err) => {
  logger.error(`💥 Uncaught Exception: ${err.stack}`);
  process.exit(1);
});