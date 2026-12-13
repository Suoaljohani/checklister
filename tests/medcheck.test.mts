import test from "node:test";
import assert from "node:assert/strict";
import {daysLeft,parseScan,normalizeBarcode,publicMedication,isGtin14} from "../src/lib/medcheck.ts";
import {demoMedication} from "../src/lib/medcheck-demo.ts";
const now=new Date("2026-12-13T21:30:00Z");
test("Riyadh date rollover and expiry boundaries",()=>{assert.equal(daysLeft("2026-12-14",now),0);assert.equal(daysLeft("2026-12-13",now),-1);assert.equal(daysLeft("2026-12-17",now),3);});
test("invalid calendar dates are rejected",()=>{assert.equal(daysLeft("2027-02-29",now),null);assert.equal((daysLeft("2028-02-29",now)??0)>0,true);assert.equal(daysLeft("2026-13-01",now),null);});
test("product-only barcode never implies a batch",()=>{assert.deepEqual(parseScan("12345678"),{barcode:"12345678"});assert.equal(normalizeBarcode("12345678"),"00000012345678");});
test("GS1 parenthesized and raw separators",()=>{assert.equal(isGtin14("00000000000000"),true);assert.deepEqual(parseScan("(01)00000000000000(17)270630(10)TEST"),{barcode:"00000000000000",expiry:"2027-06-30",lot:"TEST"});assert.deepEqual(parseScan("01000000000000001727063010TEST\x1d21ABC"),{barcode:"00000000000000",expiry:"2027-06-30",lot:"TEST"});});
test("invalid GS1 expiry and duplicate data do not imply expiry",()=>{assert.equal(parseScan("(01)00000000000000(17)270200").expiry,undefined);assert.equal(parseScan("(01)00000000000000(17)270230").expiry,undefined);assert.equal(parseScan("(01)00000000000000(17)270101(17)270201").expiry,undefined);});
test("staff projection excludes stock and locations for every batch",()=>{const m=demoMedication(now);const view=publicMedication(m);assert.equal(view.batches.length,3);for(const b of view.batches){assert.equal(Object.hasOwn(b,"quantity"),false);assert.equal(Object.hasOwn(b,"location"),false);}assert.equal(JSON.stringify(view).includes('"quantity"'),false);assert.equal(m.approved,false);assert.deepEqual(m.batches.map(b=>daysLeft(b.expiry,now)),[-1,3,120]);});

import {cropPixels,enhancePixels} from "../src/lib/medcheck-image.ts";
test("crop stays within image",()=>{assert.deepEqual(cropPixels(100,200,{x:.8,y:.9,w:.5,h:.5}),{x:80,y:180,w:20,h:20})});
test("contrast preserves alpha and orders dark and light pixels",()=>{const a=new Uint8ClampedArray([40,40,40,255,100,100,100,128,180,180,180,255]);enhancePixels(a);assert.equal(a[0],0);assert.equal(a[8],255);assert.equal(a[7],128)});

import {scanRegions} from "../src/lib/medcheck-image.ts";
test("automatic scan crops cover all corners and stay in bounds",()=>{const crops=scanRegions();for(const c of crops){assert.ok(c.x>=0&&c.y>=0&&c.x+c.w<=1.000001&&c.y+c.h<=1.000001)}for(const [x,y] of [[0,0],[1,0],[0,1],[1,1]])assert.ok(crops.slice(1).some(c=>x>=c.x&&x<=c.x+c.w&&y>=c.y&&y<=c.y+c.h))});

import {normalizeAlerts,expiryLevel,expiryStatus,needsAttention,medicationChanges,DEFAULT_ALERTS} from "../src/lib/medcheck.ts";
test("alert thresholds: defaults, custom levels and rejected settings",()=>{
 assert.deepEqual(normalizeAlerts(undefined),DEFAULT_ALERTS);
 assert.deepEqual(normalizeAlerts({urgent:30,near:10,monitor:90}),DEFAULT_ALERTS);
 assert.deepEqual(normalizeAlerts({urgent:0,near:10,monitor:90}),DEFAULT_ALERTS);
 assert.deepEqual(normalizeAlerts({urgent:2.5,near:10,monitor:90}),DEFAULT_ALERTS);
 const a=normalizeAlerts({urgent:14,near:60,monitor:180});assert.deepEqual(a,{urgent:14,near:60,monitor:180});
 assert.equal(expiryLevel("2026-12-24",DEFAULT_ALERTS,now),"near");
 assert.equal(expiryLevel("2026-12-24",a,now),"urgent");
 assert.equal(expiryLevel("2027-03-01",a,now),"monitor");
 assert.equal(expiryLevel("2026-12-13",a,now),"expired");
 assert.equal(expiryLevel("2026-12-14",a,now),"today");
 assert.equal(expiryStatus("2027-12-31",a,now),"Valid / ساري");
 assert.equal(needsAttention("2027-02-01",a,now),true);
 assert.equal(needsAttention("2027-02-01",DEFAULT_ALERTS,now),false);
});
test("audit summary lists changed fields and never copies the photo",()=>{
 const m=demoMedication(now);
 const created=medicationChanges(null,{...m,package_photo:"data:image/jpeg;base64,AAAA"});
 assert.equal(created.package_photo,"attached");assert.equal(JSON.stringify(created).includes("base64"),false);
 const edited=medicationChanges(m,{...m,approved:true,batches:m.batches.slice(1)});
 assert.deepEqual(Object.keys(edited).sort(),["approved","batches"]);
 assert.deepEqual(edited.approved,{from:false,to:true});
 assert.deepEqual(medicationChanges(m,{...m,package_photo:undefined}),{});
 assert.deepEqual(medicationChanges({...m,package_photo:"data:image/jpeg;base64,AAAA"},{...m,package_photo:""}),{package_photo:"removed"});
});
test("GS1 DataMatrix as decoded by html5-qrcode: leading FNC1 separator and serial number",()=>{
 assert.deepEqual(parseScan("\x1d01099900000000121727123110ABC123"),{barcode:"09990000000012",expiry:"2027-12-31",lot:"ABC123"});
 assert.deepEqual(parseScan("\x1d010999000000001210LOT-9X\x1d17280630"),{barcode:"09990000000012",expiry:"2028-06-30",lot:"LOT-9X"});
 assert.deepEqual(parseScan("\x1d010999000000002921SN0000123456\x1d1727091510B2024"),{barcode:"09990000000029",expiry:"2027-09-15",lot:"B2024"});
 assert.deepEqual(parseScan("]d2\x1d0109990000000012"),{barcode:"09990000000012"});
 assert.deepEqual(parseScan("\x1d01099900000000121727010010D00"),{barcode:"09990000000012",lot:"D00"});
});
