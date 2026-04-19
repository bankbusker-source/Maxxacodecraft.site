require('dotenv').config(); 
const express = require('express');
const paypal = require('@paypal/checkout-server-sdk');
const app = express();

app.use(express.json());

// 1. Credentials pulled from your .env file
const clientId = process.env.PAYPAL_CLIENT_ID;
const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

// 2. Setup Production Environment
const environment = new paypal.core.LiveEnvironment(clientId, clientSecret);
const client = new paypal.core.PayPalHttpClient(environment);

/**
 * ROUTE 1: Secure Paid Downloads
 * Triggered after successful PayPal checkout
 */
app.post('/api/download', async (req, res) => {
    const { orderID, songFile } = req.body;

    if (!orderID || !songFile) {
        return res.status(400).json({ error: "Missing required data." });
    }

    // Tells PayPal to capture the funds
    let request = new paypal.orders.OrdersCaptureRequest(orderID);
    request.requestBody({});

    try {
        const capture = await client.execute(request);

        if (capture.result.status === 'COMPLETED') {
            console.log(`[LIVE] Payment Captured: Serving ${songFile}`);

            // Nginx X-Accel-Redirect Handshake
            res.setHeader('X-Accel-Redirect', `/music_vault/${songFile}`);
            res.setHeader('Content-Type', 'audio/mpeg'); 
            res.setHeader('Content-Disposition', `attachment; filename="${songFile}"`);
            
            return res.end();
        } else {
            console.log(`[LIVE] Status check: ${capture.result.status}`);
            return res.status(402).send('Payment Not Completed');
        }
    } catch (err) {
        console.error("[LIVE] Capture Error:", err.message);
        res.status(500).send('Internal Verification Error');
    }
});

/**
 * ROUTE 2: Free Downloads
 * Triggered by email submission
 */
app.post('/api/free-download', (req, res) => {
    const { email, songFile } = req.body;

    if (!email || !songFile) {
        return res.status(400).send("Email and song file required.");
    }

    // Log the lead for your newsletter list
    console.log(`[NEWSLETTER] New subscriber: ${email} downloaded ${songFile}`);

    // Serve the file via the same secure Nginx handshake
    res.setHeader('X-Accel-Redirect', `/music_vault/${songFile}`);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Content-Disposition', `attachment; filename="${songFile}"`);
    
    return res.end();
});

// 3. Start the Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`------------------------------------------`);
    console.log(`Maxxa Code Craft API: LIVE on Port ${PORT}`);
    console.log(`------------------------------------------`);
});

