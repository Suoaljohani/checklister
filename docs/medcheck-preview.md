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
