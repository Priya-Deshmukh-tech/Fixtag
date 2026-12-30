# Prompt for another AI / developer

You are reviewing and extending FixTag, an early-stage appliance service-passport product.

Read `README.md`, `docs/PRODUCT_NOTES.md`, and `docs/FixTag_PWA_Technical_Handoff.pdf` first.
The current Next.js application is a front-end demo using browser localStorage and sample data.
Do not describe mock behavior as a working backend. Do not add real customer data.

Before coding:
1. Audit the current architecture and list security/privacy gaps.
2. Propose a minimal, testable Supabase schema and explicit RLS policies.
3. Explain the public QR scan vs authenticated owner flow.
4. Design hashed, expiring, revocable technician share tokens.
5. Identify risky assumptions and the smallest pilot that can validate them.

Then implement one milestone at a time, keep the app runnable, and explain exact local run/deploy steps.
Never put Supabase service-role secrets in client-side code.
