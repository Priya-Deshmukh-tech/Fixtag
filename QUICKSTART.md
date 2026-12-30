# FixTag — quick start (Windows)

## A. Show the demo without Supabase

1. Extract this ZIP.
2. Open the `FixTag_Startup_Demo` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:

   ```powershell
   npm install
   npm run dev
   ```

5. Open `http://localhost:3000`.
6. Click **Add appliance**. The new-record form includes receipt selection and local image OCR. Download the sample receipt links shown in the form and upload one.
7. Add a warranty end date, create the record, then open **View QR**. The demo QR opens a public snapshot page without sign-in.

The Ankita demo stores appliance information, receipt filename and OCR text in the current browser only. It does not upload the original file to the cloud.

## B. Connect real FixTag accounts to Supabase

1. Create one Supabase project for FixTag. Customers do not need their own project.
2. In Supabase → SQL Editor:
   - For a brand-new database, run `supabase/migrations/0001_fixtag_core.sql` first.
   - Then run `supabase/migrations/0002_public_warranty_and_receipts.sql`.
   - Finally run `supabase/migrations/0003_public_qr_rpc.sql` to expose a single-record QR lookup, not a public list of appliance records.
   - If you already ran migrations 0001 and 0002 earlier, run only migration 0003 now. Do not rerun migrations that have already succeeded.
3. In Supabase → Project Settings → API Keys, copy the Project URL from Data API / Connect and the **Publishable key** (`sb_publishable_...`). Never use the Secret key in the browser.
4. Copy `.env.example` to `.env.local` and paste the credentials:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

5. In Supabase → Authentication → URL Configuration, set Site URL to `http://localhost:3000`. Configure email confirmation and email delivery before real customer use.
6. Restart the app (`Ctrl+C`, then `npm run dev`).
7. Open `http://localhost:3000/login`, create a FixTag account and sign in.
8. Open `/my-home` and create a record. Attach an optional receipt and/or appliance photo. Image receipts can be OCR-processed; PDFs can be stored but are not OCR-read in this version.
9. The app stores original files in the private `appliance-documents` bucket. Use **View private receipt** or **View private appliance photo** to create a 10-minute signed link.
10. Scan the QR on an appliance card. `/r/<uuid>` opens without login and shows appliance identity plus warranty remaining (calculated days only; the original end date is not exposed). It does not show the receipt, OCR text, serial number, room, photo path, owner name or contact details.

## Sample files included

- `public/demo-assets/sample-daikin-invoice.png` — fictional OCR receipt.
- `public/demo-assets/sample-lg-washing-machine-invoice.png` — fictional OCR receipt.
- `public/demo-assets/sample-daikin-ac.png` — illustrative AC image.
- `public/demo-assets/sample-washing-machine.png` — illustrative washing-machine image.

All sample invoices are marked as demo-only and are not valid purchase or warranty documents.

## Important boundaries

- The public QR countdown is calculated from the warranty end date entered by the owner. FixTag does not verify the manufacturer's warranty.
- OCR is an assistive text extraction feature. Review its suggestions; it can misread dates and model/serial numbers.
- The demo QR route is a presentation snapshot. Real customer QR URLs are UUID-backed Supabase records.
- Do not print customer QR stickers until a secure non-scratch QR inventory / order activation and ownership-claim process is implemented.
- Technician invitations, ownership transfer, landlord/PG management, rate limiting, production monitoring, backup/restore tests, privacy/legal review and full security testing are not complete.
