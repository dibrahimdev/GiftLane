# Giftlane

Giftlane is an unofficial educational e-commerce demo built with React, React Router, vanilla CSS, Firebase Authentication, Cloud Firestore and a Node function on Vercel. Orders are simulations. No payment, shipping address or financial details are requested.

## Architecture

- `src/AuthContext.js` waits for Firebase's initial auth event and tracks sign-in, email verification and sign-out. The browser SDK restores sessions when local persistence is available.
- `src/ProtectedRoute.js` guards account and order pages. The storefront, product details, wishlist and basket are public. The browser guard is only a navigation aid. Firestore rules and server token checks enforce permissions.
- `src/products.js` subscribes to the catalog. Search, categories, price, minimum rating and sorting use the URL. Product IDs remain strings with leading zeroes.
- `src/ShopContext.js` keeps guests in localStorage. A signed-in shopper uses real-time Firestore subscriptions scoped to their UID. The provider remounts on identity change and unsubscribes old listeners. Guest items stay on the device. Previous per-user browser lists are not imported into the database.
- `api/orders.js` verifies the ID token and email status. A transaction checks the current basket, reads trusted catalog prices, calculates integer cents, creates one immutable order and removes the purchased basket documents. A request ID makes retries safe. The client can reject a stale price but cannot choose the authoritative total.
- `server/admin.js` runs only on the server. Admin access bypasses Firestore Security Rules, so the endpoint derives the UID from the verified token and limits operations to that UID.

| Firestore path | Documents | Client permissions |
| --- | --- | --- |
| `products/{productId}` | id, title, description, category, image, rating, price in USD | Public read, no writes |
| `users/{uid}/basket/{productId}` | productId, integer quantity 1–99 | Owner only |
| `users/{uid}/wishlist/{productId}` | productId | Owner only |
| `users/{uid}/orders/{orderId}` | createdAt, status, currency, totalCents, items with id, title, image, unitCents, quantity | Verified owner read, server writes only |

The six seed IDs are 001 through 006. Item rules require three-digit IDs and existing catalog documents. Parent user documents are optional. No composite indexes are required for the current queries.

## Local setup and tests

Use Node 24.12+ in the 24.x line, npm, a recent Firebase CLI and Java 21+. Run commands from the folder containing package.json. The examples use PowerShell.

```powershell
npm ci
npm test -- --watchAll=false --runInBand
```

For a full local preview with no real emails, credentials or live database writes, start the emulators in terminal one.

```powershell
firebase emulators:start --project demo-giftlane --only "auth,firestore"
```

In terminal two, use the following commands. All three server settings are intentional safety checks. The preview server binds only to loopback.

```powershell
$env:FIREBASE_PROJECT_ID = 'demo-giftlane'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
node scripts/seed.cjs
node scripts/check.cjs
$env:REACT_APP_USE_EMULATORS = 'true'
$env:BUILD_PATH = 'build-local'
npm run build
node scripts/preview.cjs
```

Open http://127.0.0.1:4173. Use fictitious account details and the action links printed by the Auth emulator. The integration check creates disposable emulator data, tests both allowed and denied operations, checks multi-device updates and submits concurrent demo orders. No emulator data is exported. Stop both terminals with Ctrl+C. **Open a fresh terminal before any production build or cloud command.** Plain `npm start` serves CRA only and does not serve the order function.

## Connect the existing Firebase project

1. In Firebase Console select the intended project. Under Project settings → General → Your apps, copy the existing web app configuration into the six browser environment variables below. Check that projectId matches the project you intend to use.
2. Under Authentication → Sign-in method, enable Email/Password. Review verification and password reset templates. Under Authentication → Settings → Authorized domains add the exact production hostname when assigned. Add localhost only if needed for local live authentication.
3. Under Firestore Database, use the existing default database. If missing, create a Native mode database using production/locked rules. Do not enable test mode. Review the location before creating the database.
4. Review existing Rules and keep a copy. Publishing this repository's file replaces the active ruleset, including permissions for other collections. Merge unrelated rules intentionally and remove any overlapping broad grants. Test changes locally before publishing.
5. After reviewing and approving the target, run the following in a fresh PowerShell terminal. These commands change live resources. Alternatively paste the reviewed rules into Firestore Database → Rules and publish.

```powershell
firebase login
firebase projects:list
$env:FIREBASE_PROJECT_ID = 'YOUR_ACTUAL_PROJECT_ID'
firebase deploy --only firestore:rules --project $env:FIREBASE_PROJECT_ID
```

6. Seed the catalog with trusted Application Default Credentials permitted to read and create products. Firebase CLI login alone does not provide ADC. For example, use the Google Cloud CLI with your authorized developer identity.

```powershell
gcloud auth application-default login
node scripts/seed.cjs "--confirm=$env:FIREBASE_PROJECT_ID"
```

The seed runs a single transaction. It creates missing products, skips identical documents and stops on conflicting data without overwriting it. Verify the six documents in Console. A repeat run should report zero created. No automatic migration or overwrite happens at application startup.

## Environment variables

These six client values belong in an ignored local `.env.local` and Vercel's production environment. They are embedded in the browser bundle by design. Protect data with rules.

```dotenv
REACT_APP_FIREBASE_API_KEY=
REACT_APP_FIREBASE_AUTH_DOMAIN=
REACT_APP_FIREBASE_PROJECT_ID=
REACT_APP_FIREBASE_STORAGE_BUCKET=
REACT_APP_FIREBASE_MESSAGING_SENDER_ID=
REACT_APP_FIREBASE_APP_ID=
```

Server-only variables for the Vercel function:

- `FIREBASE_PROJECT_ID` must equal the web project's ID.
- `FIREBASE_ADMIN_JSON` is the complete JSON for a dedicated server identity stored as a sensitive Vercel variable. Use a least-privileged service account with Firestore read/write and Firebase Auth user-read access for revocation checks. Use Google Cloud IAM → Service Accounts to manage the identity. If using a JSON key, keep it outside the repository, restrict access, rotate it and never prefix it with REACT_APP_. Avoid credentials in untrusted previews. Local development may use ADC instead.

Never put Admin credentials in the React source or the public directory. Do not set emulator host variables, REACT_APP_USE_EMULATORS or BUILD_PATH on Vercel.

## Vercel deployment checklist

1. Use a fresh terminal, install dependencies and run the tests and `npm run build`. Check that `.env.local` and any credential files are absent from Git.
2. Import the repository in Vercel. Select the directory containing this README, package.json, api/ and vercel.json as the project root. Choose Create React App, Node 24.x, install command `npm ci`, build command `npm run build`, output directory `build`.
3. Configure all eight production variables before deploying. Set up a separate Firebase project for external preview environments or disable those previews.
4. After reviewing the Firestore rules and seeding the catalog, deploy the full project including the Node function. Uploading only build/ would omit the API. The explicit SPA rewrites in vercel.json leave /api/orders available.
5. Authorize the assigned hostname in Firebase Authentication and test direct links to /product/001, /account and /orders, email delivery, reset, two-account isolation, verified-only demo checkout and order totals. Review Firebase usage and configure budget alerts before sharing.

## References

See the [Firebase emulator setup](https://firebase.google.com/docs/emulator-suite/connect_firestore), [Admin SDK setup](https://firebase.google.com/docs/admin/setup), [Firestore rules guide](https://firebase.google.com/docs/firestore/security/get-started), [transactions guide](https://firebase.google.com/docs/firestore/manage-data/transactions) and [Vercel rewrites](https://vercel.com/docs/rewrites).
