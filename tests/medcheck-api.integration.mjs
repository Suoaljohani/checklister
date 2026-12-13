// Medication module API integration test. Dummy data only: creates and removes ZZ-TEST records
// and a dummy staff account (T90001). Run against a local server or the isolated preview, never production:
//   BASE=http://localhost:3000 ADMIN_PASSWORD=... node tests/medcheck-api.integration.mjs
const BASE = process.env.BASE || "http://localhost:3100";
const ADMIN_PW = process.env.ADMIN_PASSWORD;
if (!ADMIN_PW) { console.error("Set ADMIN_PASSWORD (and BASE for a deployed preview). Dummy data only; never run against production."); process.exit(2); }
// Tiny 8x8 JPEG stands in for a package photo.
const PHOTO_BYTES = Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAAIAAgDASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDv6KKKsR//2Q==", "base64");
const photo = "data:image/jpeg;base64," + PHOTO_BYTES.toString("base64");
const results = []; let failed = 0;
const ok = (name, cond, extra = "") => { results.push(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`); if (!cond) failed++; };
async function call(path, { method = "GET", body, cookie } = {}) {
  const r = await fetch(BASE + path, { method, headers: { ...(body ? { "content-type": "application/json" } : {}), ...(cookie ? { cookie } : {}), "x-forwarded-for": "10.9.9." + Math.floor(Math.random()*200) }, body: body ? JSON.stringify(body) : undefined });
  const set = r.headers.get("set-cookie"); const ct = r.headers.get("content-type") || "";
  const data = ct.includes("json") ? await r.json() : Buffer.from(await r.arrayBuffer());
  return { status: r.status, data, set, headers: r.headers };
}
const jar = (set) => set.split(/,(?=\s*\w+=)/).map((c) => c.split(";")[0].trim()).join("; ");
const GTIN_A = "09990000000012", GTIN_B = "09990000000029"; // fake test GTINs (check digit valid, unassigned 999 prefix)
const future = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const med = (over = {}) => ({ name: "ZZ-TEST Integration Drug", name_ar: "دواء اختبار", brand: "TEST", strength: "1 mg", barcode: GTIN_A, route: "IV", storage: "Room temperature", reference: "", approved: false, high_alert: false, lasa: false,
  batches: [{ lot: "IT-LOT-1", expiry: future(3), quantity: 5, location: "Test cabinet A" }, { lot: "IT-LOT-2", expiry: future(200), quantity: 9, location: "Test cabinet B" }], ...over });

// 1. Access without a session
ok("staff medication list without session -> 401", (await call("/api/medication")).status === 401);
ok("admin medication list without session -> 401", (await call("/api/admin/medication")).status === 401);
ok("photo endpoint without session -> 401", (await call("/api/admin/medication?photo=00000000-0000-0000-0000-000000000000")).status === 401);
ok("admin login with wrong password -> 401", (await call("/api/admin/login", { method: "POST", body: { password: "wrong-password" } })).status === 401);
const login = await call("/api/admin/login", { method: "POST", body: { password: ADMIN_PW } });
ok("admin (head nurse) login -> 200", login.status === 200);
const A = jar(login.set);

// 2. Dummy staff account
const emp = await call("/api/admin/employees", { method: "POST", cookie: A, body: { name: "ZZ Test Nurse", employee_no: "T90001", job_title: "RN (test)", password: "test-pass-1", active: true } });
ok("create dummy staff account", emp.status === 200, String(emp.status));
const st = await call("/api/staff/login", { method: "POST", body: { employee_no: "T90001", password: "test-pass-1" } });
ok("dummy staff login -> 200", st.status === 200);
const S = jar(st.set);
ok("staff wrong password -> 401", (await call("/api/staff/login", { method: "POST", body: { employee_no: "T90001", password: "nope" } })).status === 401);

// 3. Staff cannot reach admin operations
ok("staff -> admin list 401", (await call("/api/admin/medication", { cookie: S })).status === 401);
ok("staff -> admin create 401", (await call("/api/admin/medication", { method: "POST", cookie: S, body: med() })).status === 401);
ok("staff -> admin delete 401", (await call("/api/admin/medication?id=00000000-0000-0000-0000-000000000000", { method: "DELETE", cookie: S })).status === 401);
ok("staff -> audit history 401", (await call("/api/admin/medication?audit", { cookie: S })).status === 401);
ok("staff -> alert settings 401", (await call("/api/admin/settings", { method: "PUT", cookie: S, body: { medcheck_alerts: { urgent: 1, near: 2, monitor: 3 } } })).status === 401);

// 4. Admin list includes the existing dummy record
let list = await call("/api/admin/medication", { cookie: A });
ok("admin list -> 200 with items and alerts", list.status === 200 && Array.isArray(list.data.items) && list.data.alerts?.near === 30, `items=${list.data.items?.length}`);
ok("admin list omits photo bytes", list.data.items.every((m) => !("package_photo" in m) && typeof m.has_photo === "boolean"));

// 5. Validation
ok("reject: missing strength", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ strength: "" }) })).status === 400);
ok("reject: approve without reference", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ approved: true }) })).status === 400);
ok("reject: duplicate batch rows", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ batches: [med().batches[0], med().batches[0]] }) })).status === 400);
ok("reject: negative quantity", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ batches: [{ ...med().batches[0], quantity: -1 }] }) })).status === 400);
ok("reject: invalid expiry", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ batches: [{ ...med().batches[0], expiry: "2026-13-45" }] }) })).status === 400);
ok("reject: non-JPEG photo", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ package_photo: "data:image/svg+xml;base64,PHN2Zz4=" }) })).status === 400);
ok("reject: malformed id", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ id: "not-a-uuid" }) })).status === 400);
ok("reject: unknown id -> 404", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ id: "11111111-1111-4111-8111-111111111111" }) })).status === 404);

// 6. Create (unapproved, with photo)
const created = await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ package_photo: photo }) });
ok("create medication -> 200", created.status === 200 && created.data.id, String(created.status));
const id = created.data.id;
ok("created row reports has_photo, no photo bytes", created.data.has_photo === true && !("package_photo" in created.data));
ok("create returns audit flag", typeof created.data.audit === "boolean", "audit=" + created.data.audit);

// 7. Persistence: fresh read
list = await call("/api/admin/medication", { cookie: A });
const saved = list.data.items.find((m) => m.id === id);
ok("persisted: appears in fresh admin list", !!saved);
ok("persisted: batches, quantities and locations kept", saved?.batches.length === 2 && saved.batches[0].quantity === 5 && saved.batches[1].location === "Test cabinet B");
ok("barcode normalized", saved?.barcode === GTIN_A);

// 8. Staff cannot see unapproved
let sl = await call("/api/medication", { cookie: S });
ok("staff list -> 200", sl.status === 200 && Array.isArray(sl.data.items));
ok("staff list hides unapproved medication", !sl.data.items.some((m) => m.id === id));
ok("staff list only approved", sl.data.items.every((m) => m.approved === true));

// 9. Photo retrieval
const ph = await call(`/api/admin/medication?photo=${id}`, { cookie: A });
ok("photo retrieval -> JPEG bytes", ph.status === 200 && ph.headers.get("content-type") === "image/jpeg" && ph.data[0] === 0xff && ph.data[1] === 0xd8, `${ph.data.length} bytes`);
ok("photo retrieval headers no-store + nosniff", /no-store/.test(ph.headers.get("cache-control") || "") && ph.headers.get("x-content-type-options") === "nosniff");
ok("photo bytes match upload", Buffer.compare(ph.data, PHOTO_BYTES) === 0);
ok("photo invalid id -> 400", (await call(`/api/admin/medication?photo=abc`, { cookie: A })).status === 400);

// 10. Edit: approve with reference, keep photo
const edit = await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ id, approved: true, reference: "TEST reference only", precautions: "Test precaution" }) });
ok("edit (approve) -> 200", edit.status === 200);
ok("edit without photo field keeps photo", edit.data.has_photo === true && (await call(`/api/admin/medication?photo=${id}`, { cookie: A })).status === 200);
sl = await call("/api/medication", { cookie: S });
const pub = sl.data.items.find((m) => m.id === id);
ok("staff sees approved medication", !!pub);
ok("staff view: no quantity / location", pub && pub.batches.every((b) => !("quantity" in b) && !("location" in b)) && pub.batches.length === 2);
ok("staff view: no photo or photo flag", pub && !("package_photo" in pub) && !("has_photo" in pub));
ok("staff view: clinical text present", pub?.precautions === "Test precaution" && pub?.reference === "TEST reference only");
ok("staff cannot fetch the private photo", (await call(`/api/admin/medication?photo=${id}`, { cookie: S })).status === 401);

// 11. Remove photo
const rm = await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ id, approved: true, reference: "TEST reference only", package_photo: "" }) });
ok("remove photo -> has_photo false", rm.status === 200 && rm.data.has_photo === false);
ok("removed photo -> 404", (await call(`/api/admin/medication?photo=${id}`, { cookie: A })).status === 404);

// 12. Duplicate barcode
const dup = await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ name: "ZZ-TEST Duplicate" }) });
ok("duplicate barcode -> 409", dup.status === 409, String(dup.status));
const second = await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ name: "ZZ-TEST Second", barcode: GTIN_B, batches: [] }) });
ok("second medication with own barcode -> 200", second.status === 200);
ok("edit to taken barcode -> 409", (await call("/api/admin/medication", { method: "POST", cookie: A, body: med({ id: second.data.id, name: "ZZ-TEST Second", barcode: GTIN_A, batches: [] }) })).status === 409);

// 13. Alert thresholds
ok("alerts: invalid order rejected", (await call("/api/admin/settings", { method: "PUT", cookie: A, body: { medcheck_alerts: { urgent: 30, near: 7, monitor: 90 } } })).status === 400);
ok("alerts: non-integer rejected", (await call("/api/admin/settings", { method: "PUT", cookie: A, body: { medcheck_alerts: { urgent: 1.5, near: 7, monitor: 90 } } })).status === 400);
ok("alerts: custom saved", (await call("/api/admin/settings", { method: "PUT", cookie: A, body: { medcheck_alerts: { urgent: 2, near: 14, monitor: 60 } } })).status === 200);
ok("alerts: admin list returns custom", (await call("/api/admin/medication", { cookie: A })).data.alerts?.near === 14);
ok("alerts: staff list returns custom", (await call("/api/medication", { cookie: S })).data.alerts?.urgent === 2);
ok("alerts: reset to defaults", (await call("/api/admin/settings", { method: "PUT", cookie: A, body: { medcheck_alerts: { urgent: 7, near: 30, monitor: 90 } } })).status === 200);

// 14. Audit history
const au = await call("/api/admin/medication?audit", { cookie: A });
ok("audit history endpoint answers (200 when table exists, 503 before SQL)", au.status === 200 || au.status === 503, `status=${au.status}${au.status === 200 ? ", entries=" + au.data.length : ""}`);
if (au.status === 200) {
  const mine = au.data.filter((e) => e.medication_id === id);
  ok("audit: create/update recorded for test medication", mine.some((e) => e.action === "create") && mine.some((e) => e.action === "update"));
  ok("audit: no photo bytes stored", !JSON.stringify(mine).includes("base64"));
}

// 15. Delete
ok("delete invalid id -> 400", (await call(`/api/admin/medication?id=xyz`, { method: "DELETE", cookie: A })).status === 400);
ok("delete test medication -> 200", (await call(`/api/admin/medication?id=${id}`, { method: "DELETE", cookie: A })).status === 200);
ok("delete second test medication -> 200", (await call(`/api/admin/medication?id=${second.data.id}`, { method: "DELETE", cookie: A })).status === 200);
ok("delete again -> 404", (await call(`/api/admin/medication?id=${id}`, { method: "DELETE", cookie: A })).status === 404);
list = await call("/api/admin/medication", { cookie: A });
ok("deleted rows gone after fresh read", !list.data.items.some((m) => m.id === id || m.id === second.data.id));
ok("pre-existing dummy record untouched", list.data.items.some((m) => m.barcode === "00000000000000" && m.batches.length === 3));

// 16. Remove the dummy staff account and end the admin session
const staffRow = (await call("/api/admin/employees", { cookie: A })).data.find?.((e) => e.employee_no === "T90001");
if (staffRow) ok("cleanup: dummy staff account removed", (await call("/api/admin/employees/" + staffRow.id, { method: "DELETE", cookie: A })).status < 300);
const lo = await call("/api/admin/logout", { method: "POST", cookie: A });
ok("admin logout", lo.status === 200 || lo.status === 204, String(lo.status));

console.log(results.join("\n"));
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
