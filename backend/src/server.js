require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { authenticate } = require('./middleware/auth');
const { errorHandler } = require('./middleware/errorHandler');

// Start scheduled jobs
require('./jobs/scheduler');

const app = express();

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// Public routes
app.use('/api/auth', require('./routes/auth'));

// Protected routes
app.use('/api/dashboard', authenticate, require('./routes/dashboard'));
app.use('/api/clients', authenticate, require('./routes/clients'));
app.use('/api/leads', authenticate, require('./routes/leads'));
app.use('/api/projects', authenticate, require('./routes/projects'));
app.use('/api/invoices', authenticate, require('./routes/invoices'));
app.use('/api/notifications', authenticate, require('./routes/notifications'));

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Vizion CRM backend running on port ${PORT}`);
});

module.exports = app;
