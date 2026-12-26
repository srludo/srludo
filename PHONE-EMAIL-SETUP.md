# SR Ludo — Phone.email login integration

## What this changes
- Replaces the phone/password form in `app.html` with Phone.email's hosted phone-verification button.
- The browser sends only `user_json_url` to a Firebase callable function.
- The Cloud Function fetches the JSON from the exact `https://user.phone.email` host, checks the country/mobile number, then creates a Firebase custom token.
- Existing Firebase Auth users with legacy email `<10-digit-phone>@srludo.com` are reused, preserving their UID. New users are created with the same legacy email convention so existing pages can continue deriving the phone from `user.email`.

## Required deployment
1. In Phone.email Admin Dashboard, ensure the Client ID is `16038920661479813200` and the website/domain is authorized.
2. In Firebase Console, upgrade project `sr-ludo-4440b` to the Blaze plan and enable Cloud Functions. The function may fit within no-cost quotas, but Firebase requires a billing account for deployment.
3. Install Firebase CLI and sign in:
   `npm install -g firebase-tools`
   `firebase login`
4. From this folder run:
   `cd functions && npm install && cd ..`
   `firebase deploy --only functions:verifyPhoneEmailLogin`
5. Host the updated files on the same authorized domain and test with a phone number you control.

## Important notes
- Phone.email advertises up to 6,000 free OTP SMS in its integration options. This is subject to its current account terms/limits; confirm the quota in your Phone.email dashboard.
- The Cloud Function is required. Do not read `user_json_url` directly in browser code and do not trust a phone number sent by the browser.
- Configure Firebase App Check / abuse controls and monitor Cloud Functions usage before public launch.
- Existing passwords are no longer used by the new login UI. Old Firebase Auth records are reused by email identity; users authenticate with Phone.email from now on.
- This source package does not deploy itself. Complete the Firebase and Phone.email dashboard steps above before production use.
