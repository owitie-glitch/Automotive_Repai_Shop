# Apex Autoworks

A Next.js App Router site with an optional static export, React, TypeScript, Tailwind, Manrope, Framer Motion and Lucide. It supports a local demo, a public read-only preview and live operation. The default is a self-contained demonstration. The live backend uses Supabase Auth, PostgreSQL, Storage and a server-side form handler.

## Run the demo

Use Node.js 22 and npm. From this directory run

```sh
npm ci
npm run dev
```

Open http://localhost:3000/ and use sample data. Try a service page, request a quotation with a photo or reserve a slot at /book/. View the same browser’s records at /admin/. Select **Administrator** for all controls or **Service advisor** for requests, customer and vehicle histories. The demo has no password or real staff security. Clearing site data removes the IndexedDB database for this origin. Data stays on one browser profile. No request is delivered externally.

The demo uses Africa/Nairobi, kilometres, sample appointment times and Monday through Saturday availability. These are editable scheduling defaults. They do not establish the workshop’s address or opening hours. The brand and workshop text are proposed copy. All photographs are generated illustrations. See [IMAGES.md](IMAGES.md) for prompts and asset names.

## Architecture

- `app/page.tsx` composes the landing page, vehicle explorer, gallery and contact section. The header and footer link to separate /about/, /services/, /work/ and /contact/ pages that reuse the homepage sections. Each service also has its own static URL in `app/services/[slug]`.
- `components/intake.tsx` handles booking, quotation and contact requests. Confirmation appears on screen with a reference. Staff must confirm the appointment separately. Email, SMS and WhatsApp notifications are not sent. WhatsApp links start a conversation when configured.
- `lib/model.ts` defines the catalogue, schedule and record types. `lib/store.ts` selects IndexedDB or Supabase. The database reserves one active booking per date and time. Cancellation releases it.
- `app/admin` provides the staff interface. Customer records group request history by email and vehicle records by registration. Refresh to fetch new requests. Settings, gallery entries, approved reviews and services live in one public settings document. Coordinate concurrent edits as the last save wins.
- `supabase/migrations` defines the database and storage policies. The public endpoint in `supabase/functions/intake` verifies the origin, validates contact and scheduling data, applies an hourly request limit and writes private request photos. Direct anonymous access to request records is blocked. Public availability exposes occupied times only.
- The sign-in page contains no private records. Live staff operations are subject to PostgreSQL row-level security using the signed app_metadata workshop_role claim. Only administrators can update public settings or add gallery media. The private requests bucket uses short-lived signed links for staff. Refresh to renew expired links.

## Road recovery and towing

The **Road Recovery, Towing & Emergencies** page is at `/services/road-recovery-towing/`. The homepage links to it even when the full catalogue is collapsed. The service is available by default in the local demo. In live mode enable it under **Services** and save so the intake endpoint recognises it. Existing service edits and visibility settings are preserved.

Set the verified phone and WhatsApp numbers in **Business settings** for direct assistance links. WhatsApp opens a draft for the customer to complete and send. Online appointments and quotations are requests for review. They do not initiate emergency dispatch. The pickup location, vehicle condition and destination can be entered in the problem description.

## Callback requests

**Book a Call** appears on the recovery page, the Contact Us page and the homepage contact section. Customers can request the next available call or choose a preferred date and time based on the workshop schedule. The request does not reserve a repair slot or place a call. Administrators and service advisors can search for “Callback request” under **Messages**, call the customer and update the status. The demo keeps requests in the same browser. Run `node tests/callback.mjs` against the demo test server to verify this flow.

## Generate a quotation

Open **Administrator → Quotations**. Choose **New quotation** to start from scratch or **Create quotation** on an incoming request to copy the customer, vehicle and service. Service advisors can review and manage incoming requests. Only administrators can issue and read priced quotations.

Enter parts and labour, quantities, KES unit prices and optional discount, tax and terms. The validity date starts 14 days after issue and can be changed. Choose **Generate quotation** to save a numbered quotation. **Print / Save PDF** opens the browser print dialog. To revisit a saved copy, use **Saved quotations** and search by reference, customer or registration. Generating a quotation does not send email, change the request status, create an invoice or count towards billed amounts.

The demo saves records in IndexedDB on this browser profile only. For live storage apply `supabase/migrations/202612270002_quotations.sql` after the invoice migration using `supabase db push`. Run `node tests/quotations.mjs` against the demo test server to check the full flow.

## Invoices and reports

Open /admin/ as **Administrator**. Service advisors cannot see the finance tabs. In demo mode anyone using the same browser profile can choose the administrator role. Use sample data only.

- Choose **Invoices → New invoice** for a walk-in, or **Create invoice** on an appointment or quotation to copy its customer, vehicle and service. Review those details and enter the actual charges. The issue and due dates default to today in the workshop time zone.
- Add parts and labour as separate items with whole quantities. Prices are in KES. An optional fixed discount applies before the optional percentage tax. Both default to zero. The app stores amounts in cents and rounds tax to the nearest cent. Confirm the workshop's rates and document requirements before using real data.
- **Generate invoice** saves a numbered record and a snapshot of the workshop contact details. Search and reopen it under **Invoices**. Use **Print / Save PDF** to print or choose a PDF destination in the browser. No invoice is sent automatically.
- **Mark paid** records full payment manually. **Void invoice** cancels an unpaid invoice without deleting the record. Both actions are final. To correct an unpaid invoice, void it and issue a replacement. The dashboard does not process payments, track partial payments or transmit invoices to a tax platform.
- **Reports** generates an up-to-date view when you click **Generate report**. The optional date range includes both end dates. Invoice totals use issue dates and current statuses, excluding void invoices. Paid totals do not represent cash collected during the selected period. Appointments and service volume use scheduled dates. Quotation requests use the date received in the configured time zone. Use **Download CSV** for spreadsheet data or **Print / Save PDF** for a formatted copy. Handle exported files as private workshop records.
- Local invoices are stored in IndexedDB on this browser profile. For an existing live installation apply `supabase/migrations/202612270001_invoices.sql` with `supabase db push` before deploying the new frontend. This adds a private invoice table with administrator-only policies. Staff retain their existing request access. No new environment variables are needed. Browser demo data is separate from live records.

## Public preview and release checklist

The production Vercel project uses the Next.js handler. With `NEXT_PUBLIC_WORKSHOP_PREVIEW=true`, the site still reads public workshop settings from Supabase. Visitors can try the forms, but no data is submitted or persisted and no time is reserved. The server rejects POST requests to the intake endpoint. The dashboard is closed. This preview is public to anyone with the URL. Search indexing is discouraged, not an access control. This flag does not disable a separately hosted Edge Function.

- To verify the preview, run `TEST_URL=https://your-preview.example node tests/preview.mjs` with Chrome installed. The test aborts any browser submissions and checks the server with an empty request.
- At handover, disable **Allow new users to sign up** in Supabase Auth and set the canonical site and trusted redirect URLs. Migrations `202612270003` and `202612280002` require an invitation timestamp or a trusted staff role before account creation commits. Provision individual staff through a trusted Supabase Admin API using server-set `app_metadata.workshop_role`. Do not grant a role based on a field supplied by a registering user. Verify each identity before provisioning. The dashboard supports password sign-in only. Add MFA enrollment, challenges and database assurance-level checks before requiring MFA for staff.
- For temporary access, apply migration `202612280001` and include `app_metadata.workshop_expires_at` as an integer Unix timestamp in seconds when provisioning the user. The dashboard and database deny workshop access at that deadline. Omitting the field grants ongoing access. Remove expired accounts from Supabase Auth when no longer needed.
- Use MFA on the GitHub, Vercel and Supabase owner accounts. Confirm backup and recovery arrangements, agree on retention for records and photos, and test a restore in an isolated project.
- Verify the service list, contact details, appointment hours and monitoring arrangements. Test the live flow in an isolated staging project first. Set `NEXT_PUBLIC_WORKSHOP_PREVIEW=false` and redeploy to resume intake and staff sign-in. Keep `NEXT_PUBLIC_LIVE=true`. Re-enable preview and redeploy to pause intake again.
- Live sessions are kept in memory and the dashboard signs out after 15 minutes of inactivity. Reloading requires a fresh sign-in. The Vercel deployment uses per-response script nonces and prevents framing. The Next.js intake route decodes and re-encodes JPEGs before private storage, removes metadata and limits image dimensions. Static exports do not run Next.js Proxy or the Next.js handler. Configure equivalent controls on those hosts separately.

## Connect a live workshop

1. Create a dedicated Supabase project. Link and migrate it from this directory using an authenticated Supabase CLI. The commands below use CLI 3.7. Set the public origin to the exact browser address including scheme and any port, without a trailing slash.

```sh
supabase link --project-ref YOUR_PROJECT_REF
supabase db push --remote --dry-run
supabase db push --remote
```

Choose one form handler. Both use the same validation and storage logic in `supabase/functions/intake/handler.ts`.

- **Vercel production** uses the Supabase Marketplace integration connected only to Production. Set `NEXT_PUBLIC_INTAKE=next` and use the integration's server-only `SUPABASE_SECRET_KEY`. Deploy as a Next.js project with the default output directory. The browser submits to `/api/intake/` on the canonical domain. Previews should use demo mode or a separate database. No Edge Function deployment is required.
- **Static hosting** leaves `NEXT_PUBLIC_INTAKE` unset. Deploy the Supabase Edge Function with the linked project and set its allowed origin.

```sh
supabase secrets set SITE_ORIGIN=https://workshop.example --remote
supabase functions deploy intake --remote --no-verify-jwt
```

The intake endpoint accepts unauthenticated customers. The Edge Function uses the platform-provided SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Never add the service key to the client. Set traffic protections at the gateway before inviting public traffic. Verify forwarding headers for the rate limiter. The limiter allows 20 attempts per client per UTC hour. For staging, use a separate project and its own SITE_ORIGIN.

2. In Supabase Auth disable open registration. For an existing verified invitation, assign a role using the SQL editor. Replace the email with an existing account, and set the value to admin or staff. Users must sign in again after a role change. Revoke sessions when removing access and account for the JWT expiry interval.

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('workshop_role', 'admin')
where email = 'owner@example.com';
```

3. Copy .env.example to .env.local and set the following build-time variables. Redeploy after changes.

| Variable | Value |
| --- | --- |
| NEXT_PUBLIC_LIVE | true to prevent accidental demo fallback |
| NEXT_PUBLIC_SUPABASE_URL | Supabase project HTTPS URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Browser-safe publishable key |
| NEXT_PUBLIC_SITE_URL | Canonical public workshop URL for local business structured data |

4. Run `npm run build`. For static hosting only, serve the entire `out/` directory over HTTPS with index.html support for nested paths. The demo’s private Sites deployment is a static export. Environment files are excluded from source control.
5. Sign in at /admin/. Save **Business settings** first, including verified address, opening hours, time zone and available slots. Days use 0 for Sunday through 6 for Saturday. Add a phone number, email, international WhatsApp digits, Google Business profile, Instagram and Facebook URLs only after verification. An address enables Google Maps, directions and AutoRepair structured data. Blank fields hide those integrations. Empty highlights show online features.
6. Live mode starts with all services disabled and no demonstration projects. Enable only confirmed services. Check the workshop copy, pricing statements, brand, metadata, favicon, legal pages and operating procedures before launch. Update the default brand in app/layout.tsx, lib/model.ts and components/shell.tsx as needed. Upload approved photographs in **Gallery**. Publish customer reviews only with verification and permission. No ratings or reviews are seeded. Removing a gallery entry unlists it. Delete unused files separately in Supabase Storage.
7. Test both live roles, availability and a complete request with a photo. Check private access and failed submissions. Plan data retention, backups, deletion and a process for staff to contact customers. Use the reference in customer correspondence. No automated repair prices are calculated.

## Verification

```sh
npm run check
npm run test:policies
npm run build
```

`npm run check` checks Next.js and the Edge Functions as separate TypeScript projects. The function uses Deno runtime types and resolves the Supabase client through its own `deno.json`. Keep the SDK in that file aligned with the npm lockfile when upgrading. VS Code uses `supabase/functions/tsconfig.json` after `npm ci`.

The policy test runs the migrations in disposable PGlite with mock Supabase roles, storage tables and JWT claims. To check the intake function with Deno installed, run the following from the project root.

```sh
cd supabase/functions/intake
deno check --frozen index.ts
deno lint index.ts
```

The browser test requires a clean demonstration build and Google Chrome. Start `npm run dev -- -p 3100`, then run `npm run test:browser` in a second terminal. TEST_URL overrides the local URL. The test uses an isolated browser profile, sample contact details and generated images. It exercises multiple viewport widths, forms, dashboard roles, scheduling, gallery and service changes. Live Supabase and real third-party integrations require separate acceptance testing.

For additional browser coverage, install the Playwright Firefox and WebKit binaries and run the same test with BROWSER=firefox or BROWSER=webkit.

## Booking vehicle previews

The first booking step shows an example Golf Mk7 until a customer enters a vehicle. Booking shortcuts change with the selected make. Both the booking and quotation forms accept free text and offer searchable make and model lists. Selecting a model first fills its make. Customers can search by a common name such as Fielder, Axio or Prado. Use the arrow keys and Enter to select a result or Escape to dismiss the list. For the Golf, the matcher recognises VW or Volkswagen, common Mark and Mk spellings, numbers and Roman numerals. When only Golf and a year are entered, non-transition years may suggest a generation using the [Volkswagen generation archive](https://www.volkswagen-newsroom.com/en/golf-19466). An explicit generation takes priority. Year and trim variations by market are possible. These generated illustrations are for visual recognition only.

The catalogue covers 123 models from 11 makes, including 35 Toyotas from Starlet and Probox to Hilux and Land Cruiser. Every model has a WebP still under public/images/vehicles/. The original entries and matching rules live in lib/vehicles.ts. Additional entries live in lib/fleet.json. See IMAGES.md for the image prompts.

The preview simulates paint in the browser. Selected colour is optional and is saved as a name or six-digit hex value in the booking details JSON. Deploy the updated form handler for live colour capture. No database migration is needed. When a vehicle is missing from the catalogue, customers can preview their own photo in its original colours. That photo stays in memory and is discarded when leaving the page. Only attachments explicitly added at the service requirements step are submitted.

To add a vehicle, append its make, model and unique ID to lib/fleet.json and place a matching blue studio WebP in public/images/vehicles/ named after the ID.
