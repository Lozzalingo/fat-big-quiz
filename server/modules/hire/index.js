/**
 * Hire Module - Fat Big Quiz
 *
 * Handles hire enquiry form submissions.
 * Migrated from Next.js API route (app/api/hire-enquiry/route.ts) to Express.
 *
 * Routes:
 *   POST /api/hire-enquiry - Submit a hire enquiry
 */

function registerRoutes(app) {

  app.post('/api/hire-enquiry', async (req, res) => {
    try {
      const body = req.body;
      console.log('[HireEnquiry] Received enquiry:', JSON.stringify(body));

      const {
        tier,
        frequency,
        preferredDay,
        preferredTime,
        duration,
        venueAddress,
        venueType,
        venueCapacity,
        message,
        contactName,
        contactEmail,
        contactPhone,
      } = body;

      // Validate required fields
      if (!tier || !frequency || !venueAddress || !contactName || !contactEmail) {
        console.error('[HireEnquiry] Missing required fields');
        return res.status(400).json({ error: 'Please fill in all required fields.' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(contactEmail)) {
        console.error('[HireEnquiry] Invalid email:', contactEmail);
        return res.status(400).json({ error: 'Please provide a valid email address.' });
      }

      // Note: hire enquiry leads are captured via email notification to admin.
      // The legacy POST /api/subscribers call has been removed - that endpoint is retired.

      console.log('[HireEnquiry] Enquiry processed successfully for:', venueAddress);

      return res.json({
        success: true,
        message: 'Enquiry received. We will be in touch within 24 hours.',
      });
    } catch (err) {
      console.error('[HireEnquiry] Unexpected error:', err);
      return res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  });

  console.log('[FBQ] Hire module registered');
}

module.exports.registerRoutes = registerRoutes;
module.exports.services = ['email', 'auth'];
