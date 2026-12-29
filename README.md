# InterContinental Dhaka • Independent 3D booking demo

## Open on Windows

1. Install Node.js 24 LTS with npm from https://nodejs.org/. Restart your terminal after installation.
2. Extract the entire ZIP to a writable directory such as C:\Projects\Dhaka. Do not run inside the ZIP.
3. Double-click Open-Hotel.bat. First use needs internet access for npm packages and time for the build. Leave the command window running. If your browser doesn't open, visit http://127.0.0.1:3000.
4. Use Chrome or Edge with hardware acceleration. Press Ctrl+C in the terminal to stop the server. Restart with the same batch file.
5. The launcher checks a build fingerprint and runs the Next.js file directly. If installation fails, run Repair-Hotel.bat to reinstall npm dependencies and rebuild. It preserves your local bookings.

### Terminal alternative (Windows, macOS, Linux)

Open the folder containing package.json. Run these commands separately.

    npm ci --no-audit --no-fund
    npm run build
    node start.mjs

For live development run npm run dev instead of the last two commands. Keep port 3000 free. On Windows use npm.cmd if PowerShell blocks npm.ps1. If a dependency install is interrupted, repeat npm ci manually.

## Try it

- Explore the hotel → drag to orbit → Enter hotel → Visit Classic King. Drag inside to look around, double-click visible clear floor to reposition, or choose a viewpoint. Scroll or use +/−. On phones swipe the viewpoint row horizontally. Use All areas for all 13 scenes. The brand returns home. A still render replaces interactive navigation on devices without WebGL2.
- The homepage uses three AI-generated architectural concepts. Use Explore the hotel for live WebGL. The exterior, lobby, five room categories and six facilities are original stylized models. Dining is one representative room, not five restaurant replicas. No floor numbers or measured floor plans are implied. Categories share many pieces of furniture and differ in layout, size or fabric. Use the lounge views to see the additional suite spaces. Movement is guided, with basic floor picking rather than a full collision simulation.
- Sign in before checkout if you want history. Use Account → Create account, a test email and a unique password of eight or more characters. Guest checkout provides a printable receipt only. Book this room → choose future dates → check availability. Use fictional guest details and an ordinary phone format e.g. 01700000000. Select approval or decline in the simulator. Print or save the receipt as PDF. Under My stays, expand a future stay to cancel it.
- Admin access: node start.mjs creates .env.local on first launch. Open this file in a text editor. Copy only the value after ADMIN_CODE=. Create a separate new account and expand Administrator invitation to paste it. Select Manage hotel. Keep the code secret. Rotate or remove the variable after registration and restart. No shared credentials. Administrators see all reservations. Change the inventory count to add or retire numbered demo units within a category. Renaming affects the booking catalog, not the 3D models. Use the original five categories. A reservation using a unit blocks removal of that unit.
- Daily inventory is allocated for the entire stay excluding checkout day. The default sample capacity is two adults and one child per unit, 1–30 nights. The 15% charge, prices, stock and policy are fictional. No stay is booked with IHG.

## Implementation

Next.js App Router, TypeScript, React, Three.js, React Three Fiber, Drei, GSAP, Lucide, Zod, Mongoose. Local fonts are provided by Fontsource. A single Next.js process handles the UI and same-origin API, replacing the separate Express server for easy installation. The responsive UI uses CSS, native forms and fetch. Authentication uses Node scrypt and opaque, hashed, expiring session tokens with HTTP-only cookies. These are custom demo accounts, not IHG accounts.

- app/page.tsx — screens, native dialogs, account history, admin, booking and checkout.
- app/Tour.tsx — demand-rendered WebGL, camera, picking, door animation and model lifecycle. URL hashes #0 through #12 identify scenes.
- app/data.ts — destination descriptions, names and Dhaka date helper.
- models.mjs and compress.mjs — rebuild original geometry and compress using npm run models. The public folder already contains all GLBs and stills. Regenerate view images separately if changing geometry.
- app/api/route.ts — JSON POST /api. Actions include state, register, login, logout, quote, pay, verify, release, edit and cancel. Availability is rechecked at commit. The price is recomputed on the server. Concurrent updates compare the stored revision and retry rather than overwrite a reservation.
- app/api/services.ts — optional Stripe and email. The local simulator uses immediate server-side allocation. Hosted checkout creates a temporary hold. The return page or signed webhook retrieves and checks the paid test session before recording confirmation. Hosted cancellation of a confirmed reservation only changes local status. It does not issue a Stripe refund.

## Optional configuration

No external account is required. Use .env.local at the project root. Restart after changes. Do not publish credentials.

- MONGODB_URI — a private MongoDB connection string with access limited to the intercontinental_demo database (override via HOTEL_DB_NAME). When omitted the server creates dhaka.sqlite in this folder. Switching databases does not transfer records. Both modes use a single versioned document for small demo datasets including stock, users, sessions, holds and bookings. Split collections and use transactions before scaling. Avoid ephemeral hosting for SQLite.
- STRIPE_SECRET_KEY — optional Stripe test secret starting with sk_test_. APP_URL must match your browser origin exactly, without trailing slash. Default http://127.0.0.1:3000. Enable card checkout in BDT on a compatible test account. Set STRIPE_WEBHOOK_SECRET and route checkout.session.completed to POST /api via your test webhook forwarder. No live keys. The built-in simulator remains selectable. Abandoned holds expire after approximately 32 minutes.
- SMTP_URL and SMTP_FROM — optional Nodemailer connection URI and verified sender. Use a private test mailbox or sandbox transport only. Enabling these sends demo confirmations to the entered recipient. Never use real customer data in this demo.

## Verification

With a fresh default database, no external services configured and server running on port 3000, use npm test in another terminal. This creates a test account and a cancelled booking. It checks registration, login, permissions, date and price validation, failed payment, overlapping requests for a single unit, adjacent stays, history and cancellation. The test expects default room rates. For a fresh start stop the app and move the demo SQLite file to a backup location.

## Scope and references

Independent educational prototype. No affiliation, authorized hotel inventory, survey data or official photographs included. Brand and property references identify the subject. Before public or commercial use obtain approvals, licensed assets and authorized PMS access. Add production identity controls, audit logging, privacy and retention controls, robust rate limiting, payment reconciliation, accessibility and device testing. Do not expose the demo server to the public.

Property and room reference: https://www.ihg.com/intercontinental/hotels/us/en/dhaka/dachb/hoteldetail
Design references: https://chada.com.au/intercontinental-hotel-dhaka/ and https://hotelresortdesign.com/history-in-the-making/

## Publishing the independent demonstration

Keep .env.local, all secrets and the SQLite file private. This package excludes them. Never use actual hotel or customer information.

1. If the private GitHub repository still contains only the README, use Git and GitHub CLI. Sign in with gh auth login as diprorahman01. Run .\Publish-GitHub.ps1 in PowerShell from this folder. This clones the repository in a new temporary directory, copies only the distributed file list and pushes one commit without force. Review the file list before use.
2. In Vercel import diprorahman01/intercontinental-dhaka-3d as Next.js, Node 24.x. Production needs MONGODB_URI, stored as a sensitive environment variable. Use a dedicated readWrite account restricted to the intercontinental_demo database and allowed network access. No fallback to local SQLite on Vercel. Add APP_URL for hosted test checkout, plus STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET only if using Stripe test mode. For private admin testing set ADMIN_CODE to a unique random invitation value then remove and redeploy after registration. Never expose this value as a NEXT_PUBLIC variable.
3. For public demos keep SMTP disabled unless you control delivery to test inboxes. Keep simulator-only data separate from real services. Run the test checklist in a disposable environment before inviting visitors.

This update includes textured materials, revised lighting, skyline and room details, improved transitions, reservation search, arrival and occupancy counts, separate account throttling, HTTP security headers and the Windows repair launcher. The GLBs and fallback renders are included. Desktop and mobile-sized Chromium were used for functional testing. Visuals and motion depend on WebGL support and device speed.
