import { Router } from 'express';
import * as geocodeController from '../controllers/geocodeController.js';
import * as routingController from '../controllers/routingController.js';
import * as safetyController from '../controllers/safetyController.js';
import * as sharingController from '../controllers/sharingController.js';
import { validateQueryParams, validateBodyParams } from '../middleware/validator.js';

const router = Router();

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'success',
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || 'development'
    }
  });
});

// Geocoding Proxy Routes
router.get('/geocode/search', validateQueryParams(['q']), geocodeController.search);
router.get('/geocode/reverse', validateQueryParams(['lat', 'lon']), geocodeController.reverse);

// Route Calculations Proxy Route
router.post('/routes', validateBodyParams(['source', 'destination']), routingController.getRoutes);

// Safety Zones Resource Query
router.post('/safety/zones', safetyController.getSafetyZones);

// Live Journey Sharing Routes
router.post('/journeys/share', validateBodyParams(['routeId', 'routes']), sharingController.share);
router.get('/journeys/:id', sharingController.getJourney);

// Customer Support Request
router.post('/support', validateBodyParams(['name', 'email', 'subject', 'description']), (req, res) => {
  const { name, email, subject, description } = req.body;
  // Basic email format guard
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ status: 'error', message: 'Invalid email address.' });
  }
  // Log the request server-side (would connect to email/ticketing service in production)
  console.log(`[SUPPORT] New request from ${name} <${email}> — Subject: ${subject}`);
  res.json({
    status: 'success',
    data: {
      ticketId: `SP-${Date.now().toString(36).toUpperCase()}`,
      message: 'Your support request has been received. We will respond within 24 hours.'
    }
  });
});

export default router;
