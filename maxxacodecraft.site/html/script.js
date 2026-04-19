// Configuration: Update this if you change your song filename
const targetFile = "track1.mp3"; 

paypal.Buttons({
    // 1. Create the Order
    createOrder: function(data, actions) {
        return actions.order.create({
            purchase_units: [{
                amount: { value: '1.00' },
                description: "Digital Purchase: " + targetFile
            }]
        });
    },

    // 2. Handle Payment Approval
    onApprove: function(data, actions) {
        const statusArea = document.getElementById('status');
        statusArea.innerText = "Processing payment...";

        // Send orderID to your Node.js backend
        fetch('/api/download', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                orderID: data.orderID,
                songFile: targetFile
            })
        })
        .then(res => {
            if (res.ok) return res.blob();
            throw new Error('Verification failed. Check server logs.');
        })
        .then(blob => {
            // Trigger the download
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = targetFile;
            document.body.appendChild(a);
            a.click();
            
            statusArea.innerText = "Download successful!";
            window.URL.revokeObjectURL(url);
        })
        .catch(err => {
            statusArea.style.color = "red";
            statusArea.innerText = err.message;
            console.error(err);
        });
    },

    onError: function(err) {
        console.error("PayPal Error:", err);
        document.getElementById('status').innerText = "Payment window failed.";
    }
}).render('#paypal-button-container');

async function handleFreeDownload() {
    const email = document.getElementById('user-email').value;
    const statusArea = document.getElementById('status');
    const freeTrack = "free_track.mp3"; // The name of your free file

    if (!email || !email.includes('@')) {
        alert("Please enter a valid email address.");
        return;
    }

    statusArea.innerText = "Preparing your download...";

    try {
        const response = await fetch('/api/free-download', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email, songFile: freeTrack })
        });

        if (!response.ok) throw new Error("Download failed.");

        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = freeTrack;
        a.click();
        
        statusArea.innerText = "Thanks for joining! Check your downloads.";
    } catch (err) {
        statusArea.style.color = "red";
        statusArea.innerText = "Something went wrong.";
    }
}

