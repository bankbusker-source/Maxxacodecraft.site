require('dotenv').config(); // Load the .env variables
const express = require('express');
const paypal = require('@paypal/checkout-server-sdk');
const app = express();

app.use(express.json());

// 1. Pull credentials from the environment variables
const clientId = process.env.PAYPAL_CLIENT_ID;
const clientSecret = process.env.PAYPAL_CLIENT_SECRET;

// 2. Setup environment (LiveEnvironment for production)
const environment = new paypal.core.LiveEnvironment(clientId, clientSecret);
const client = new paypal.core.PayPalHttpClient(environment);

app.post('/api/download', async (req, res) => {
    const { orderID, songFile } = req.body;

    let request = new paypal.orders.OrdersCaptureRequest(orderID);
    request.requestBody({});

    try {
        const capture = await client.execute(request);

        if (capture.result.status === 'COMPLETED') {
            console.log(`[LIVE] Success! Captured payment for: ${songFile}`);

            res.setHeader('X-Accel-Redirect', `/music_vault/${songFile}`);
            res.setHeader('Content-Type', 'audio/mpeg'); 
            res.setHeader('Content-Disposition', `attachment; filename="${songFile}"`);
            
            return res.end();
        } else {
            return res.status(402).send('Payment Not Completed');
        }
    } catch (err) {
        console.error("[LIVE] Error:", err.message);
        res.status(500).send('Verification Error');
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Music API active on port ${PORT}`));

