// 1. Android App jab FCM token bhejegi, ye function use pakdega aur save karega
window.receiveFCMToken = function(fcmToken) {
    if (!fcmToken) return;
    localStorage.setItem("user_fcm_token", fcmToken);
    uploadTokenToFirebase(fcmToken);
};

// 2. Token ko sahi Firebase path (users/+91XXXXXXXXXX) par save karein
function uploadTokenToFirebase(token) {
    var phone = localStorage.getItem("sr_ludo_phone");
    if (!phone || !token) return;

    // Phone number ko +91 format mein rakhna
    var digits = String(phone).replace(/\D/g, '');
    var finalPhone = digits.length === 10 ? '+91' + digits : '+' + digits;

    // Firebase Realtime Database REST API se direct update (Modular & Compat dono ke saath kaam karega)
    var dbUrl = "https://sr-ludo-4440b-default-rtdb.firebaseio.com/users/" + encodeURIComponent(finalPhone) + ".json";
    
    fetch(dbUrl, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fcmToken: token })
    })
    .then(function() {
        console.log("FCM Token saved for:", finalPhone);
    })
    .catch(function(err) {
        console.error("FCM Token save error:", err);
    });
}

// 3. Page load hote hi agar token aur phone dono maujood hon, toh database mein update ho jaye
window.addEventListener("load", function() {
    var token = localStorage.getItem("user_fcm_token");
    if (token) {
        uploadTokenToFirebase(token);
    }
});

// 4. Placeholder alert function (Legacy FCM server key band ho chuki hai)
function sendLudoAlert(targetToken, title, message) {
    console.warn("Legacy FCM API (/fcm/send) deprecated hai. Notification bhejne ke liye FCM v1 HTTP API (backend/Cloud Function) zaroori hai.");
}
