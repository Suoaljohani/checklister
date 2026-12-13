# Smart ED MedCheck — draft preview
This branch adds a Medication tile independent of checklist counts and shift restrictions, an approved-only staff library, batch expiry alerts, manual and native camera barcode lookup, server-guarded admin CRUD and XLSX stock export. No patient or opened-package tracking. Public endpoint explicitly removes quantities and locations. No live database changes.
## Safe activation
Keep NEXT_PUBLIC_MEDCHECK_ENABLED unset/false on production. For a dedicated preview using dummy data only, review and execute docs/medcheck-test-schema.sql in an isolated Supabase project. Configure MEDCHECK_SUPABASE_URL and MEDCHECK_SUPABASE_SERVICE_KEY only on the server for that preview, with isolated checklist test credentials and admin session secret. Set NEXT_PUBLIC_MEDCHECK_ENABLED=true only in that preview. Do not paste keys into chat or commit them.
## Not ready for live use
Build, browser and database tests have not been run. Native BarcodeDetector is not supported on all devices (notably some iOS browsers); manual lookup is the fallback. Cross-browser camera decoding, OCR, PDF export, configurable alert intervals, medication images, audit history and a comprehensive GS1 parser are pending. No clinical content is seeded; pharmacy/IPC must approve exact product-specific references. Verify actual lot/expiry on package. Do not enable until role isolation, stock privacy, expiry calculations, device camera tests, duplicate handling and checklist regression tests pass. No production deployment or merge authorized by this draft.

## Read-only trial
The two NEXT_PUBLIC_MEDCHECK flags are enabled only in the smart-ed-medcheck preview branch; MEDCHECK_DEMO returns synthetic records only in VERCEL_ENV=preview and denies all admin medication writes. The trial does not connect to a medication database. Unit tests run before the build and cover Riyadh calendar rollover, GS1 subsets, invalid dates and stock redaction. This is not a clinical release.

Camera update: pinned html5-qrcode 2.3.8 with browser-independent decoding, live camera and local image scanning, synthetic QR fixture. Native iOS camera permissions and actual GS1 packaging remain to be tested on device. No image is uploaded to a server.

Image feedback update: local temporary thumbnail, explicit decoding status, stale lookup suppression on failed attempts, result scroll, synthetic image-decoding test button and normalized PNG retry. Actual device decoding still requires testing. No photos are uploaded or persisted in staff mode.

Image enhancement update: automatic contrast stretch and rotation retries; adjustable crop with preview and selected-region decoding. Real medicine DataMatrix decoding requires on-device validation.

OCR draft: Tesseract 6.0.1 pinned, same-origin packaged worker/core, language resources downloaded on demand, English/Arabic text is unverified and must be reviewed. Admin draft photo field is private; schema not applied. The demo OCR tool cannot save any data. Actual device OCR, storage permissions, and persistence remain unverified. PDF export and audit remain pending.

Device feedback iteration: automatic overlapping barcode crops, higher-resolution live camera request, explicit no-code timeout, capture-frame fallback, separate synthetic QR and ECC200 DataMatrix image fixtures, and OCR crop/language selection with unverified confidence. Neither successful builds nor unit tests certify actual medicine scans. Clinical registration remains disabled in demo.

## Integration update (13 Dec 2026)
Medication module connected to the isolated `smart-ed-medication` Supabase project (server-side service key, preview branch only). Added:
- **Access rules.** Staff read the approved library only, signed in with their own staff account (no shift check, no compliance statistics); quantities, locations and package photos are never sent to staff. All writes, photos, alerts and audit history need the admin (head nurse) session.
- **Private package photos.** JPEG only, stored with the medication, served only to the admin session (`no-store`, `nosniff`); the list never carries photo bytes.
- **Configurable expiry alerts.** Urgent/near/monitor days in Admin → Medication (1–730, urgent < near < monitor), used by staff and admin views and reports.
- **PDF expiry report.** A4 landscape, sorted by days left, urgent/near rows highlighted, Arabic names kept.
- **Audit history.** Append-only `medcheck_audit` table: create/update/delete with changed fields, never photo bytes. Run `docs/medcheck-audit.sql` once in the medication project; until then saves still work and report `audit:false`.
- **GS1 fix.** html5-qrcode returns GS1 DataMatrix with a leading FNC1 separator (`\x1d01…`); the parser now strips it (and `]d2`/`]Q3`/`]C1`), so GTIN, expiry (17) and lot (10) are read, including codes with a serial (21). Day `00` expiry is not auto-filled.

### Tests run
- Unit: `npm run test:medcheck` (12 tests).
- API integration: `tests/medcheck-api.integration.mjs` — 62 checks against a local server and the test medication project (auth, role separation, validation, create/edit/delete, persistence, photo keep/replace/remove, duplicate barcode, alerts, cleanup).
- Browser (headless Chromium, iPhone 14 and iPad Pro 11 viewports): staff sign-in and photo scan of a rotated GS1 DataMatrix, admin scan-to-draft, PDF download, no page errors.
- Synthetic GS1 DataMatrix decode: 8/8 images (clean, rotated, small in frame, low contrast).
- Checklist regression: department/checklist create, staff submission, validation, admin records and stats.

### Still required before any release
Real medicine packs on iPhone/iPad (camera and photo), OCR review on real labels, pharmacy/IPC review of clinical content, removal of synthetic records and test controls, and the head nurse's written approval. Production remains untouched.

### Preview activation (isolated, preview branch only)
1. In the `smart-ed-medication` SQL editor run the checklist schema (`supabase/setup.sql` with a **preview-only** CHK_DB_SECRET hash, never the production one) and `docs/medcheck-audit.sql`.
2. For Git branch `smart-ed-medcheck` (Preview only) set: `SUPABASE_URL`, `SUPABASE_KEY` (server-side), new `CHK_DB_SECRET`, new `SESSION_SECRET`, new `ADMIN_PASSWORD`. These override the shared Preview values, so the preview never reads production checklist records or accepts production sessions.
3. Set `NEXT_PUBLIC_MEDCHECK_DEMO=false` for the branch, redeploy, create dummy staff accounts in Admin → Staff, then run the integration test against the preview URL.

### Full preview mode (13 Dec 2026)
`NEXT_PUBLIC_MEDCHECK_DEMO=false` on the `smart-ed-medcheck` branch. Medication records, photos and batches persist in the isolated medication project. The branch has its own `ADMIN_PASSWORD` (head nurse) and `SESSION_SECRET`, so production passwords and sessions do not work here. Until the checklist schema is applied to the test project, checklist data uses the temporary per-instance file store: dummy staff logins come from `PREVIEW_STAFF_ACCOUNTS` (preview only), while staff added in Admin → Staff, alert-day changes and checklist submissions are not kept. Remove `PREVIEW_STAFF_ACCOUNTS` and the synthetic record before release.
