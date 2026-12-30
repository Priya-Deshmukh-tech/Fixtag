# FixTag — working foundation + demo

**Every appliance has a story. FixTag remembers it.**

This repository now contains two distinct experiences:

1. **Ankita demo** (`/`) — the sample workspace, no signup required. Its appliance records and OCR text stay in that browser only; do not use it for real customer records.
2. **Real account workspace** (`/login` → `/my-home`) — Supabase email/password authentication, appliance records in Postgres, random UUID-based QR identifiers, private receipt/photo storage, and browser-side receipt image OCR.

## What is implemented in this project

- Next.js 15 / React 19 application.
- Supabase SSR browser/server clients and session-refresh middleware.
- Sign up and sign in with Supabase Auth.
- Real appliance create/list workflow scoped by Row Level Security.
- New-record flow supports appliance identity, purchase date, warranty end date, optional appliance photo, and optional purchase receipt.
- Receipt images are OCR-processed locally in the browser; OCR text can suggest possible brand/model/serial/date values but must be reviewed by the owner.
- Original receipt and optional appliance photo are uploaded to the private Supabase Storage bucket and linked to the appliance record. Signed links are short-lived.
- Database-generated random UUID QR identifiers and public QR route at `/r/[qrId]`.
- Public QR page requires no login and exposes only the appliance label/category plus a calculated warranty-remaining display. It does not expose the raw warranty end date, serial number, room, purchase bill, OCR text, receipt path, photo path, owner identity or contact details.
- Warranty remaining is calculated from an owner-entered end date and is clearly labelled as unverified; OCR or an uploaded receipt does not authenticate warranty coverage.
- SQL schema for profiles, appliances, service records, appliance members, audit events, and private documents. Migration `0002_public_warranty_and_receipts.sql` adds private receipt/photo metadata and removes the unused scratch-off claim-code flow. Migration `0003_public_qr_rpc.sql` exposes a one-record QR lookup function rather than an enumerable public table/view.
- Demo account remains separate from real user data.

## Important limitations — do not skip this section

This is a substantial implementation foundation, **not yet a fully launch-ready commercial service**.

- For a new Supabase project, run migrations `0001`, `0002`, then `0003` in order. If `0001` and `0002` were already applied, run only `0003_public_qr_rpc.sql` now.
- Add your own Supabase project URL and publishable key. Customers do not create Supabase projects or supply keys.
- The real workspace includes appliance creation/listing, private receipt/photo upload, OCR text review, service-record creation/listing, and public QR links. Technician invitations, ownership transfer, landlord multi-property UI, QR stock/batch printing, admin inventory issuance, and complete production audit-event coverage still need implementation and testing.
- There is no scratch-off claim-code workflow. A secure non-scratch retail/order activation and customer-claim workflow remains future work; do not print production QR stickers until this is implemented.
- OCR currently accepts image files (JPG/PNG/WebP), not scanned PDFs. PDF receipts can be stored privately but are not OCR-processed by this version. Tesseract language data may be fetched on first use; OCR image processing runs in the browser. OCR can misread text and does not verify an invoice or warranty.
- Warranty dates/status are user-entered. They are not manufacturer verified.
- Public QR identifiers are not passwords. Public page data must remain minimal. Do not put bills, phone numbers, addresses, serial numbers, or owner details on the public page.
- Before public launch, add rate limiting, abuse monitoring, email verification configuration, password reset, secure technician invitation flows, ownership-transfer checks, retention/deletion flows, backups, logging, security review, privacy/terms pages, and real-device tests.

## 1. Requirements

- Node.js 20+ recommended
- npm
- A Supabase project (free tier is enough for development)

## 2. Install

```bash
npm install
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Set these values in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Use the **publishable** key intended for frontend use. Never put a Supabase secret/service-role key in a `NEXT_PUBLIC_` variable, browser code, GitHub, or a printed QR.

## 3. Set up Supabase

1. Create one Supabase project owned by FixTag.
2. Open **SQL Editor** in the Supabase dashboard.
3. For a new project, run migrations `0001_fixtag_core.sql`, `0002_public_warranty_and_receipts.sql`, and `0003_public_qr_rpc.sql` in order.
4. If migrations 0001 and 0002 were already applied in an earlier setup, run only `0003_public_qr_rpc.sql` now. Do not rerun migrations that have already succeeded.
5. Copy Project URL and publishable key into `.env.local`.
6. In Supabase Authentication settings, configure your site URL as `http://localhost:3000` and add your deployed Vercel URL to allowed redirect/site URLs.
7. Decide whether email confirmation is enabled. If enabled, configure Supabase email delivery before inviting real users.

The migrations create tables, RLS policies, a private document bucket and a narrow one-record public QR lookup function. Review the SQL with a security-minded engineer before production use.

## 4. Run locally

```bash
npm run dev
```

Open `http://localhost:3000`.

- `/` — Ankita demo workspace. Add-record includes receipt image selection + local OCR. Demo files/text are stored locally in that browser only; the demo is not cloud-backed.
- `/login` — sign up or sign in.
- `/my-home` — real private appliance workspace (requires Supabase setup and sign-in). Add a receipt and/or appliance photo while creating a record; OCR text and files are saved to the private account record.
- `/r/<public-uuid>` — public QR page, no login required. It shows only the appliance label, category and warranty remaining; its lookup function cannot list all QR records.
- `/demo-record?...` — public snapshot URL used by the local demo QR. It is for presentation only and is not a permanent database record.

## 5. Deploy to GitHub + Vercel

1. Keep `.env.local` out of Git. `.gitignore` already excludes it.
2. Push source code to a private/public GitHub repository as you prefer.
3. Import the repository into Vercel.
4. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_APP_URL` in Vercel Environment Variables.
5. Deploy, then add the Vercel domain to Supabase Auth site/redirect settings.
6. Test signup, email confirmation, sign-in, sign-out, appliance creation, private upload, and QR scan on a phone.

Customers only sign up for FixTag. They never need their own Supabase account, URL, or key.

## 6. Security model

- Auth identifies the account; Postgres RLS decides which records it may access.
- Public QR UUID is a locator, not authorization.
- Public QR route calls a narrow database function for one UUID; it does not expose an enumerable public view or the base appliance table.
- Bills, receipts and appliance images live in a private Storage bucket under the authenticated user's folder; the UI creates short-lived signed links for viewing.
- Warranty values stay unverified unless a trusted verification workflow is separately implemented. Receipt upload and OCR do not upgrade warranty evidence automatically.
- `/r/<public-uuid>` is the Supabase-backed customer QR route. `/demo-record` is a query-string snapshot for the local demo, not a permanent database record or ownership-claim system.

## 7. Suggested next engineering milestones

1. Design QR inventory issuance and a non-scratch-off retailer/order activation flow, with one-time ownership claiming and rate limiting.
2. Add role-limited technician invitations and technician-side service entry; owner-side service logging is already available.
3. Add ownership transfer and family/tenant/landlord access controls.
4. Add private signed document downloads, metadata rows, deletion and retention handling.
5. Add batch QR label generation/print templates and admin inventory tools.
6. Add tests (RLS tests, auth tests, QR tests, upload tests), monitoring, backups and security review.

## Classroom demo: OCR + QR

Open `http://localhost:3000/demo-lab` after starting the app. This page is deliberately available without Supabase login so you can demonstrate the workflow immediately.

- Download `public/demo-assets/sample-daikin-invoice.png` or `sample-lg-washing-machine-invoice.png` from the page. Sample illustrative appliance images are also in `public/demo-assets/sample-daikin-ac.png` and `sample-washing-machine.png`.
- Choose the downloaded image in **Read a bill with local OCR** and click **Extract text from bill**.
- OCR uses Tesseract.js in the browser. The first run may need internet access to download English language data. OCR output is editable and may contain mistakes.
- Scan the QR shown on the right to open `/r/demo-daikin-ac`, a fictional public appliance passport.
- The sample invoice images are clearly marked as demo-only and are not valid purchase documents.

### Scan the QR with a phone on the same Wi-Fi

A QR containing `localhost` only works on the computer running the server. For a phone scan:

1. Find your laptop's local IPv4 address using `ipconfig` in PowerShell.
2. Start the dev server with `npm run dev -- -H 0.0.0.0`.
3. On the laptop, open `http://YOUR-LAPTOP-IP:3000/demo-lab` (replace the placeholder with your IPv4 address).
4. Ensure the phone is on the same Wi-Fi and scan the QR rendered on that page. The QR will then use the laptop's network address.
5. If Windows Firewall asks, allow Node.js on private networks.

This is a classroom demonstration build, not a production-ready appliance service. The demo lab and demo QR work without Supabase. Real customer sign-up, appliance records and private uploads require your own Supabase project, the migration above, and configured environment variables. Do not use sample data as real customer information.
