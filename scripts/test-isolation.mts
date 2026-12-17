// Tenant isolation + menu tests. Runs against a LOCAL MongoDB and drops its temp database after.
// pnpm dlx tsx scripts/test-isolation.mts   (npm: npx tsx scripts/test-isolation.mts)
import assert from "node:assert/strict";
const ROOT = new URL("../src/server", import.meta.url).href;
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017";
process.env.SINOP_DB_NAME = `sinop_test_${Date.now()}`;

const { db, oid } = await import(`${ROOT}/models.ts`);
const { weakPin, pin, slugify, email, pesos } = await import(`${ROOT}/validate.ts`);
const { isLocked, fail, clear } = await import(`${ROOT}/rate-limit.ts`);
const { limitsFor } = await import(`${ROOT}/plans.ts`);
const { hashToken, randomToken } = await import(`${ROOT}/crypto.ts`);
const { sinopConnection } = await import(`${ROOT}/db.ts`);
const { parseOrderInput, priceOrder, receiptNo } = await import(`${ROOT}/pricing.ts`);

let passed = 0;
const t = async (name: string, fn: () => Promise<void> | void) => {
  await fn();
  passed++;
  console.log("  ok", name);
};

const m = await db();
await Promise.all(Object.values(m).map((x: any) => x.init()));
const A = await m.Business.create({ name: "Kape A", slug: "kape-a" });
const B = await m.Business.create({ name: "Kape B", slug: "kape-b" });
await m.Staff.create({ businessId: A._id, name: "Ana", pinHash: "x" });
await m.Staff.create({ businessId: B._id, name: "Ben", pinHash: "x" });
const brA = await m.Branch.create({ businessId: A._id, name: "Main" });
const regA = await m.Register.create({ businessId: A._id, branchId: brA._id, name: "R1" });

console.log("Tenant guard");
await t("find without businessId throws", () => assert.rejects(m.Staff.find({}).exec(), /Tenant guard/));
await t("findOne by _id only throws", () => assert.rejects(m.Staff.findOne({ name: "Ben" }).exec(), /Tenant guard/));
await t("countDocuments without businessId throws", () => assert.rejects(m.Staff.countDocuments({}).exec(), /Tenant guard/));
await t("updateMany without businessId throws", () => assert.rejects(m.Staff.updateMany({}, { active: false }).exec(), /Tenant guard/));
await t("deleteMany without businessId throws", () => assert.rejects(m.Register.deleteMany({}).exec(), /Tenant guard/));
await t("aggregate without $match businessId throws", () => assert.rejects(m.Staff.aggregate([{ $match: {} }]).exec(), /Tenant guard/));
await t("findById (no businessId) throws", () => assert.rejects(m.Staff.findById(regA._id).exec(), /Tenant guard/));

console.log("Isolation");
await t("A sees only A's staff", async () => {
  const rows = await m.Staff.find({ businessId: A._id }).lean();
  assert.deepEqual(rows.map((r: any) => r.name), ["Ana"]);
});
await t("A cannot update B's staff by id", async () => {
  const ben = await m.Staff.findOne({ businessId: B._id, name: "Ben" }).lean();
  const r = await m.Staff.updateOne({ businessId: A._id, _id: ben!._id }, { $set: { name: "hacked" } });
  assert.equal(r.matchedCount, 0);
});
await t("A cannot unpair B's register", async () => {
  const r = await m.Register.updateOne({ businessId: B._id, _id: regA._id }, { $set: { pairedAt: null } });
  assert.equal(r.matchedCount, 0);
});
await t("staff name unique per business, not globally", async () => {
  await m.Staff.create({ businessId: B._id, name: "Ana", pinHash: "x" });
  await assert.rejects(m.Staff.create({ businessId: A._id, name: "Ana", pinHash: "x" }), /duplicate key/);
});
await t("pinHash and deviceTokenHash not selected by default", async () => {
  const s: any = await m.Staff.findOne({ businessId: A._id }).lean();
  assert.equal(s.pinHash, undefined);
  await m.Register.updateOne({ businessId: A._id, _id: regA._id }, { $set: { deviceTokenHash: hashToken("t") } });
  const r: any = await m.Register.findOne({ businessId: A._id }).lean();
  assert.equal(r.deviceTokenHash, undefined);
});
await t("email unique across Sinop", async () => {
  await m.User.create({ email: "o@x.ph", passwordHash: "h", name: "O", businessId: A._id });
  await assert.rejects(m.User.create({ email: "O@x.ph", passwordHash: "h", name: "O2", businessId: B._id }), /duplicate key/);
});

console.log("Menu");
await t("menu collections are guarded", async () => {
  await assert.rejects(m.Item.find({ active: true }).exec(), /Tenant guard/);
  await assert.rejects(m.Category.find({}).exec(), /Tenant guard/);
  await assert.rejects(m.OptionGroup.updateMany({}, { name: "x" }).exec(), /Tenant guard/);
});
await t("A cannot edit or sell-out B's item", async () => {
  const it = await m.Item.create({ businessId: B._id, name: "Latte", price: 12000 });
  const res = await m.Item.updateOne({ businessId: A._id, _id: it._id }, { $set: { available: false, price: 1 } });
  assert.equal(res.matchedCount, 0);
  const still: any = await m.Item.findOne({ businessId: B._id, _id: it._id }).lean();
  assert.equal(still.price, 12000);
  assert.equal(still.available, true);
});
await t("category names unique per business only", async () => {
  await m.Category.create({ businessId: A._id, name: "Coffee" });
  await m.Category.create({ businessId: B._id, name: "Coffee" });
  await assert.rejects(m.Category.create({ businessId: A._id, name: "Coffee" }), /duplicate key/);
});
await t("item price cannot be negative", async () => {
  await assert.rejects(m.Item.create({ businessId: A._id, name: "Bad", price: -1 }), /price/);
});

console.log("Rate limit");
await t("locks after 5 fails, clears on success", async () => {
  for (let i = 0; i < 5; i++) await fail("k", 60_000);
  assert.equal(await isLocked("k", 5), true);
  await clear("k");
  assert.equal(await isLocked("k", 5), false);
});

console.log("Validation");
await t("weak PINs rejected", () => {
  for (const p of ["0000", "1111", "1234", "4321", "123456", "9876"]) assert.equal(weakPin(p), true, p);
  for (const p of ["2580", "7391", "408213"]) assert.equal(weakPin(p), false, p);
});
await t("PIN shape", () => {
  assert.equal(pin("12a4"), null);
  assert.equal(pin("123"), null);
  assert.equal(pin("1234567"), null);
  assert.equal(pin(" 2580 "), "2580");
});
await t("peso parsing to centavos", () => {
  assert.equal(pesos("120"), 12000);
  assert.equal(pesos("89.5"), 8950);
  assert.equal(pesos("₱1,250.00"), 125000);
  assert.equal(pesos("0.05"), 5);
  assert.equal(pesos("12.345"), null);
  assert.equal(pesos("-5"), null);
  assert.equal(pesos("abc"), null);
  assert.equal(pesos("200000"), null);
});
await t("slug + email", () => {
  assert.equal(slugify("Kapé ni Ate!!"), "kape-ni-ate");
  assert.equal(email("A@B.PH"), "a@b.ph");
  assert.equal(email("nope"), null);
});
await t("plan limits", () => {
  assert.equal(limitsFor("starter").staff, 2);
  assert.equal(limitsFor("unknown").label, "Starter");
  assert.equal(limitsFor("pro").registers, 5);
});
await t("tokens are random and hashed", () => {
  const a = randomToken(), b = randomToken();
  assert.notEqual(a, b);
  assert.equal(hashToken(a).length, 64);
});


console.log("Register (Phase 3)");
const mongooseMod = (await import("mongoose")).default;
const oidS = () => String(new mongooseMod.Types.ObjectId());
const [sizeS, sizeM, oatId, itemId, itemId2, sizeGid, extraGid] = [oidS(), oidS(), oidS(), oidS(), oidS(), oidS(), oidS()];
const menu: any = {
  categories: [],
  groups: [
    { id: sizeGid, name: "Size", type: "single", required: true, max: null, choices: [{ id: sizeS, label: "S", price: 0 }, { id: sizeM, label: "M", price: 2000 }] },
    { id: extraGid, name: "Extras", type: "multi", required: false, max: 1, choices: [{ id: oatId, label: "Oat", price: 3000 }] },
  ],
  items: [
    { id: itemId, categoryId: null, name: "Latte", description: "", price: 12000, optionGroupIds: [sizeGid, extraGid], imageUrl: "", swatch: "#fff", available: true },
    { id: itemId2, categoryId: null, name: "Cake", description: "", price: 9000, optionGroupIds: [], imageUrl: "", swatch: "#fff", available: false },
  ],
};
const mk = (over: any = {}) => ({
  clientId: "abcdefgh12345",
  orderType: "takeout",
  table: "",
  discount: { kind: "none", idNo: "", holder: "" },
  lines: [{ itemId, qty: 2, choiceIds: [sizeM] }],
  payment: { method: "cash", tendered: 50000, ref: "" },
  ...over,
});
await t("server prices from its own menu (client sends no prices)", () => {
  const r = priceOrder(parseOrderInput(mk()), menu, { canPromo: false });
  assert.equal(r.lines[0].unitPrice, 14000);
  assert.equal(r.total, 28000);
  assert.equal(r.payment.change, 22000);
});
await t("offline soldAt: kept if recent, ignored if future or older than 3 days", () => {
  const now = Date.now();
  const ok = new Date(now - 3600_000).toISOString();
  assert.equal(parseOrderInput(mk({ soldAt: ok })).soldAt, ok);
  assert.equal(parseOrderInput(mk({ soldAt: new Date(now + 3600_000).toISOString() })).soldAt, undefined);
  assert.equal(parseOrderInput(mk({ soldAt: new Date(now - 4 * 86400_000).toISOString() })).soldAt, undefined);
  assert.equal(parseOrderInput(mk({ soldAt: "not a date" })).soldAt, undefined);
  assert.equal(parseOrderInput(mk({ soldAt: 12345 })).soldAt, undefined);
});
await t("offline pricing equals server pricing for the same menu (same function)", () => {
  const a = priceOrder(parseOrderInput(mk()), menu, { canPromo: false });
  const b = priceOrder(parseOrderInput(mk({ soldAt: new Date().toISOString() })), menu, { canPromo: false });
  assert.deepEqual(a, b);
});
await t("a price field sent by the browser is ignored", () => {
  const raw: any = mk();
  raw.lines[0].price = 1;
  raw.total = 1;
  assert.equal(priceOrder(parseOrderInput(raw), menu, { canPromo: false }).total, 28000);
});
await t("required option missing, sold-out item, unknown choice all rejected", () => {
  assert.throws(() => priceOrder(parseOrderInput(mk({ lines: [{ itemId, qty: 1, choiceIds: [] }] })), menu, { canPromo: false }), /choose Size/);
  assert.throws(() => priceOrder(parseOrderInput(mk({ lines: [{ itemId: itemId2, qty: 1, choiceIds: [] }] })), menu, { canPromo: false }), /sold out/);
  assert.throws(() => priceOrder(parseOrderInput(mk({ lines: [{ itemId, qty: 1, choiceIds: [sizeS, oidS()] }] })), menu, { canPromo: false }), /no longer available/);
  assert.throws(() => priceOrder(parseOrderInput(mk({ lines: [{ itemId, qty: 1, choiceIds: [sizeS, sizeM] }] })), menu, { canPromo: false }), /only one Size/);
});
await t("bad shapes rejected (qty 0, qty 1.5, qty 100, empty cart, bad method)", () => {
  for (const bad of [{ lines: [{ itemId, qty: 0, choiceIds: [sizeS] }] }, { lines: [{ itemId, qty: 1.5, choiceIds: [sizeS] }] }, { lines: [{ itemId, qty: 100, choiceIds: [sizeS] }] }, { lines: [] }, { payment: { method: "bitcoin", tendered: 1, ref: "" } }, { clientId: "x" }]) {
    assert.throws(() => parseOrderInput(mk(bad)));
  }
  assert.throws(() => parseOrderInput(null));
});
await t("SC/PWD 20% needs an ID; promo needs manager; cash must cover total", () => {
  assert.throws(() => priceOrder(parseOrderInput(mk({ discount: { kind: "sc", idNo: "", holder: "" } })), menu, { canPromo: false }), /ID number/);
  const sc = priceOrder(parseOrderInput(mk({ discount: { kind: "sc", idNo: "SC-1234", holder: "Lola" } })), menu, { canPromo: false });
  assert.equal(sc.discount.amount, 5600);
  assert.equal(sc.total, 22400);
  assert.throws(() => priceOrder(parseOrderInput(mk({ discount: { kind: "promo10", idNo: "", holder: "" } })), menu, { canPromo: false }), /manager/);
  assert.equal(priceOrder(parseOrderInput(mk({ discount: { kind: "promo10", idNo: "", holder: "" } })), menu, { canPromo: true }).discount.amount, 2800);
  assert.throws(() => priceOrder(parseOrderInput(mk({ payment: { method: "cash", tendered: 100, ref: "" } })), menu, { canPromo: false }), /less than the total/);
});
await t("GCash needs a 6-13 digit ref and is charged exactly the total", () => {
  assert.throws(() => priceOrder(parseOrderInput(mk({ payment: { method: "gcash", tendered: 0, ref: "12ab" } })), menu, { canPromo: false }), /reference/);
  const g = priceOrder(parseOrderInput(mk({ payment: { method: "gcash", tendered: 0, ref: "1234 5678 9012" } })), menu, { canPromo: false });
  assert.equal(g.payment.ref, "123456789012");
  assert.equal(g.payment.tendered, g.total);
  assert.equal(g.payment.change, 0);
});
await t("receipt numbers are padded", () => assert.equal(receiptNo(142), "00000142"));

await t("orders and shifts are tenant-guarded", async () => {
  await assert.rejects(m.Order.find({}).exec(), /Tenant guard/);
  await assert.rejects(m.Shift.updateMany({}, { status: "closed" }).exec(), /Tenant guard/);
});
const actor = { kind: "staff", id: "s1", name: "Ana" };
const sh = await m.Shift.create({ businessId: A._id, branchId: brA._id, registerId: regA._id, openedBy: actor, openingCash: 100000 });
await t("only one open shift per register", async () => {
  await assert.rejects(m.Shift.create({ businessId: A._id, branchId: brA._id, registerId: regA._id, openedBy: actor, openingCash: 0 }), /duplicate key/);
});
const baseOrder = (seq: number, clientId: string, extra: any = {}) => ({
  businessId: A._id, branchId: brA._id, registerId: regA._id, shiftId: sh._id, seq, clientId, orderType: "takeout",
  lines: [{ itemId: new (m.Order.base.Types.ObjectId)(), name: "Latte", qty: 1, basePrice: 12000, choices: [], unitPrice: 12000, total: 12000 }],
  subtotal: 12000, total: 12000, payment: { method: "cash", tendered: 12000, change: 0 }, cashier: actor, ...extra,
});
await t("receipt number is unique per business; another business starts at 1 too", async () => {
  await m.Order.create(baseOrder(1, "client-aaaa-0001"));
  await assert.rejects(m.Order.create(baseOrder(1, "client-aaaa-0002")), (e: any) => e.code === 11000 && !!e.keyPattern?.seq);
  const brB = await m.Branch.create({ businessId: B._id, name: "Main" });
  const regB = await m.Register.create({ businessId: B._id, branchId: brB._id, name: "R1" });
  const shB = await m.Shift.create({ businessId: B._id, branchId: brB._id, registerId: regB._id, openedBy: actor, openingCash: 0 });
  await m.Order.create(baseOrder(1, "client-bbbb-0001", { businessId: B._id, branchId: brB._id, registerId: regB._id, shiftId: shB._id }));
});
await t("same clientId can't make two orders (double tap / retry)", async () => {
  await assert.rejects(m.Order.create(baseOrder(2, "client-aaaa-0001")), (e: any) => e.code === 11000 && !!e.keyPattern?.clientId);
});
await t("A can't read B's orders", async () => {
  const rows = await m.Order.find({ businessId: A._id }).lean();
  assert.equal(rows.length, 1);
});
await t("order can't be saved with a negative total", async () => {
  await assert.rejects(m.Order.create(baseOrder(5, "client-aaaa-0005", { total: -1 })), /total/);
});

console.log("Reports (Phase 5)");
const { resolveRange, manilaYmd, startOfManilaDay } = await import(`${ROOT}/../lib/report-range.ts`);
const { getReport } = await import(`${ROOT}/reports.ts`);
const NOW = new Date("2026-12-16T03:00:00Z"); // 11:00 AM Manila, Dec 16
await t("Manila day boundary is 16:00 UTC the day before", () => {
  assert.equal(manilaYmd(new Date("2026-12-15T15:59:59Z")), "2026-12-15");
  assert.equal(manilaYmd(new Date("2026-12-15T16:00:00Z")), "2026-12-16");
  assert.equal(startOfManilaDay("2026-12-16").toISOString(), "2026-12-15T16:00:00.000Z");
});
await t("today / yesterday / 7d ranges", () => {
  const t0 = resolveRange("today", undefined, undefined, 7, NOW);
  assert.equal(t0.days.length, 1);
  assert.equal(t0.from.toISOString(), "2026-12-15T16:00:00.000Z");
  assert.equal(t0.to.toISOString(), "2026-12-16T16:00:00.000Z");
  assert.equal(resolveRange("yesterday", undefined, undefined, 7, NOW).fromYmd, "2026-12-15");
  const w = resolveRange("7d", undefined, undefined, 7, NOW);
  assert.equal(w.days.length, 7);
  assert.equal(w.fromYmd, "2026-12-10");
  assert.equal(w.clamped, false);
});
await t("Starter can't see past 7 days, even with a custom range or a 30-day link", () => {
  const a = resolveRange("30d", undefined, undefined, 7, NOW);
  assert.equal(a.days.length, 7);
  assert.equal(a.clamped, true);
  const b = resolveRange("custom", "2026-01-01", "2026-12-16", 7, NOW);
  assert.equal(b.fromYmd, "2026-12-10");
  const c = resolveRange("custom", "2026-01-01", "2026-01-31", 7, NOW);
  assert.equal(c.days.length, 1); // entirely outside the window: collapses to the earliest allowed day, no older data
  assert.ok(c.fromYmd >= "2026-12-10");
});
await t("Growth: 30 days, month, custom, future end clamped, reversed dates, junk input", () => {
  assert.equal(resolveRange("30d", undefined, undefined, Infinity, NOW).days.length, 30);
  assert.equal(resolveRange("month", undefined, undefined, Infinity, NOW).fromYmd, "2026-12-01");
  const c = resolveRange("custom", "2026-12-20", "2026-12-10", Infinity, NOW);
  assert.equal(c.fromYmd, "2026-12-10");
  assert.equal(c.toYmd, "2026-12-16");
  assert.equal(resolveRange("custom", "garbage", "2026-02-30", Infinity, NOW).preset, "7d");
  assert.equal(resolveRange("custom", "2020-01-01", "2026-12-16", Infinity, NOW).days.length, 366);
  assert.equal(resolveRange("<script>", undefined, undefined, Infinity, NOW).preset, "7d");
});
await t("report counts only this business and only the range", async () => {
  await m.Order.collection.updateMany({}, { $set: { createdAt: new Date("2026-06-01T00:00:00Z") } }); // earlier fixtures: far outside the windows below
  const mk2 = (seq: number, clientId: string, at: string, extra: any = {}) => baseOrder(seq, clientId, { createdAt: new Date(at), ...extra });
  await m.Order.create(mk2(10, "rep-a-0010", "2026-12-15T16:30:00Z", { total: 5000, subtotal: 5000, payment: { method: "gcash", tendered: 5000, change: 0, ref: "123456" } })); // Dec 16 00:30 Manila
  await m.Order.create(mk2(11, "rep-a-0011", "2026-12-15T15:30:00Z", { total: 7000, subtotal: 7000 })); // Dec 15 23:30 Manila
  await m.Order.create(mk2(12, "rep-a-0012", "2026-12-10T05:00:00Z", { total: 9999, subtotal: 9999, status: "voided" })); // voided, ignored
  const brX = await m.Branch.create({ businessId: B._id, name: "X" });
  const regX = await m.Register.create({ businessId: B._id, branchId: brX._id, name: "RX" });
  const shX = await m.Shift.create({ businessId: B._id, branchId: brX._id, registerId: regX._id, openedBy: actor, openingCash: 0 });
  await m.Order.create(mk2(50, "rep-b-0050", "2026-12-15T17:00:00Z", { businessId: B._id, branchId: brX._id, registerId: regX._id, shiftId: shX._id, total: 888800, subtotal: 888800 }));
  const day = resolveRange("custom", "2026-12-16", "2026-12-16", Infinity, NOW);
  const rep = await getReport(String(A._id), day);
  assert.equal(rep.totals.sales, 5000, "only the Dec 16 Manila sale, not B's 8,888 and not the 23:30 sale");
  assert.equal(rep.totals.orders, 1);
  assert.equal(rep.byMethod[0].method, "gcash");
  assert.equal(rep.byHour[0].hour, 0);
  const two = resolveRange("custom", "2026-12-15", "2026-12-16", Infinity, NOW);
  const rep2 = await getReport(String(A._id), two);
  assert.equal(rep2.totals.sales, 5000 + 7000);
  assert.deepEqual(rep2.byDay.map((d: any) => d.day), ["2026-12-15", "2026-12-16"]);
  assert.equal(rep2.byDay[0].sales, 7000);
  const repB = await getReport(String(B._id), two);
  assert.equal(repB.totals.sales, 888800);
});

console.log("Online ordering (Phase 6)");
const { parseOnlineInput, priceOnline, normalizePhone, nextStatuses } = await import(`${ROOT}/online-rules.ts`);
const { getPublicShop, getTracking } = await import(`${ROOT}/online.ts`);
const { getMenu } = await import(`${ROOT}/menu.ts`);
const grp = await m.OptionGroup.create({ businessId: A._id, name: "Size", type: "single", required: true, choices: [{ label: "Large", price: 2000 }] });
const oi = await m.Item.create({ businessId: A._id, name: "Iced Tea", price: 8000, optionGroupIds: [grp._id] });
const plain = await m.Item.create({ businessId: A._id, name: "Cookie", price: 5000 });
const foreign = await m.Item.create({ businessId: B._id, name: "Secret B", price: 100 });
const menuA = await getMenu(String(A._id));
const settings = { enabled: true, accepting: true, pickup: true, delivery: true, deliveryFee: 4000, minOrder: 10000, note: "" };
const raw = (over: any = {}) => ({ slug: "kape-a", fulfilment: "pickup", payMethod: "cash", website: "", customer: { name: "Juan", phone: "0917 123 4567", address: "", landmark: "", note: "" }, lines: [{ itemId: String(plain._id), qty: 2, choiceIds: [] }], ...over });
await t("input rules: typing filters junk, PH phone numbers validated", async () => {
  const r = await import("../src/lib/input-rules");
  assert.equal(r.sanitize("phone", "+639564651113ddd"), "+639564651113");
  assert.equal(r.sanitize("phone", "09+17"), "0917");
  assert.equal(r.sanitize("pin", "12a34567"), "1234");
  assert.equal(r.sanitize("decimal", "12.345.6"), "12.34");
  for (const ok of ["09171234567", "0917 123 4567", "+63 917 123 4567", "9171234567", "(02) 8123 4567", "8123 4567"]) assert.equal(r.isValidPhPhone(ok), true, ok);
  for (const bad of ["123", "0917123456", "+6391", "abc", "+63917123456789"]) assert.equal(r.isValidPhPhone(bad), false, bad);
  assert.equal(r.validate("pin", "123"), "A PIN is 4 digits.");
  assert.equal(r.validate("tin", "123-456-789-000"), null);
});
await t("phone formats normalize; junk rejected", () => {
  assert.equal(normalizePhone("+63 917 123 4567"), "09171234567");
  assert.equal(normalizePhone("639171234567"), "09171234567");
  assert.equal(normalizePhone("12345"), null);
  assert.equal(normalizePhone("0817 123 4567"), null);
});
await t("input parsing rejects bad shapes", () => {
  for (const bad of [null, "x", raw({ slug: "../etc" }), raw({ fulfilment: "drone" }), raw({ payMethod: "bitcoin" }), raw({ lines: [] }), raw({ lines: [{ itemId: "zz", qty: 1, choiceIds: [] }] }), raw({ lines: [{ itemId: String(plain._id), qty: 0, choiceIds: [] }] }), raw({ lines: [{ itemId: String(plain._id), qty: 1.5, choiceIds: [] }] }), raw({ customer: { name: "J", phone: "0917 123 4567" } }), raw({ customer: { name: "Juan", phone: "nope" } }), raw({ fulfilment: "delivery" })])
    assert.throws(() => parseOnlineInput(bad), /./);
});
await t("price comes from the server menu, never the client", () => {
  const input = parseOnlineInput({ ...raw(), lines: [{ itemId: String(plain._id), qty: 2, choiceIds: [], price: 1, total: 1 }], total: 1 });
  const p = priceOnline(input, menuA, settings);
  assert.equal(p.subtotal, 10000);
  assert.equal(p.fee, 0);
  assert.equal(p.total, 10000);
});
await t("delivery adds the server's fee and needs an address", () => {
  const input = parseOnlineInput(raw({ fulfilment: "delivery", customer: { name: "Juan", phone: "09171234567", address: "12 Rizal St, Tarlac City", landmark: "", note: "" } }));
  assert.equal(priceOnline(input, menuA, settings).total, 14000);
});
await t("required option and options from another item are refused", () => {
  assert.throws(() => priceOnline(parseOnlineInput(raw({ lines: [{ itemId: String(oi._id), qty: 1, choiceIds: [] }] })), menuA, settings), /./);
  const ok = priceOnline(parseOnlineInput(raw({ lines: [{ itemId: String(oi._id), qty: 1, choiceIds: [String(grp.choices[0]._id)] }] })), menuA, { ...settings, minOrder: 0 });
  assert.equal(ok.total, 10000);
});
await t("another business's item can't be ordered", () => {
  assert.throws(() => priceOnline(parseOnlineInput(raw({ lines: [{ itemId: String(foreign._id), qty: 1, choiceIds: [] }] })), menuA, { ...settings, minOrder: 0 }), /./);
});
await t("shop rules: off, closed, no delivery, minimum, huge", () => {
  const i = parseOnlineInput(raw());
  assert.throws(() => priceOnline(i, menuA, { ...settings, enabled: false }), /isn't taking/);
  assert.throws(() => priceOnline(i, menuA, { ...settings, accepting: false }), /right now/);
  assert.throws(() => priceOnline(parseOnlineInput(raw({ fulfilment: "delivery", customer: { name: "Juan", phone: "09171234567", address: "12 Rizal St, Tarlac", landmark: "", note: "" } })), menuA, { ...settings, delivery: false }), /Delivery isn't/);
  assert.throws(() => priceOnline(i, menuA, { ...settings, minOrder: 50000 }), /minimum/);
  assert.throws(() => priceOnline(parseOnlineInput(raw({ lines: [{ itemId: String(plain._id), qty: 50, choiceIds: [] }] })), { ...menuA, items: menuA.items.map((x: any) => ({ ...x, price: 9_000_000 })) }, settings), /too big/);
});
await t("status flow differs for pickup and delivery", () => {
  assert.deepEqual(nextStatuses("ready", "pickup"), ["completed", "cancelled"]);
  assert.deepEqual(nextStatuses("ready", "delivery"), ["out_for_delivery", "cancelled"]);
  assert.deepEqual(nextStatuses("completed", "pickup"), []);
  assert.deepEqual(nextStatuses("cancelled", "delivery"), []);
});
await t("public shop exposes no account data; unknown/suspended slugs are 404", async () => {
  const shop: any = await getPublicShop("KAPE-A");
  assert.equal(shop.name, "Kape A");
  assert.deepEqual(Object.keys(shop).sort(), ["address", "canOrder", "color", "coverUrl", "id", "logoUrl", "name", "phone", "settings", "slug", "tagline"]);
  assert.equal(shop.canOrder, false, "starter plan + not enabled = view-only");
  assert.equal(await getPublicShop("nope-nope"), null);
  assert.equal(await getPublicShop("a/../b"), null);
  await m.Business.updateOne({ _id: B._id }, { status: "suspended" });
  assert.equal(await getPublicShop("kape-b"), null);
});
await t("tracking needs the right shop AND the secret token; duplicate numbers rejected", async () => {
  const mk = (biz: any, number: number, token: string) => ({ businessId: biz._id, number, token, fulfilment: "pickup", customer: { name: "Juan Dela Cruz", phone: "09171234567" }, lines: [{ itemId: plain._id, name: "Cookie", qty: 1, basePrice: 5000, choices: [], unitPrice: 5000, total: 5000 }], subtotal: 5000, total: 5000 });
  await m.OnlineOrder.create(mk(A, 1, "tokenAAAAAAAAAAAAAAAA"));
  await m.OnlineOrder.create(mk(B, 1, "tokenBBBBBBBBBBBBBBBB"));
  const mine: any = await getTracking(String(A._id), "tokenAAAAAAAAAAAAAAAA");
  assert.equal(mine.firstName, "Juan");
  assert.equal(mine.status, "new");
  assert.equal(await getTracking(String(A._id), "tokenBBBBBBBBBBBBBBBB"), null, "B's token under A's shop finds nothing");
  assert.equal(await getTracking(String(A._id), "short"), null);
  await assert.rejects(m.OnlineOrder.create(mk(A, 1, "tokenCCCCCCCCCCCCCCCC")), /duplicate|E11000/);
  assert.equal(JSON.stringify(mine).includes("09171234567"), false, "customer phone never goes back to the tracking page");
});
await t("voiding a sale: out of the drawer, stock and voucher returned, only once, only its own shift and business", async () => {
  const { voidPaidOrder } = await import("../src/server/sales");
  const { summarizeShift } = await import("../src/server/register");
  const stock = await m.StockItem.create({ businessId: A._id, name: "Void beans", unit: "g", qty: 82 });
  const v = await m.Voucher.create({ businessId: A._id, code: "VOIDME", kind: "amount", value: 500, uses: 1 });
  const shiftId = oid("0123456789abcdef01234567");
  const o = await m.Order.create({ businessId: A._id, branchId: shiftId, registerId: shiftId, shiftId, seq: 90001, clientId: "void-test", orderType: "takeout", lines: [{ itemId: plain._id, name: "x", qty: 1, basePrice: 10000, unitPrice: 10000, total: 10000 }], subtotal: 10000, discount: { kind: "voucher", amount: 500, idNo: "VOIDME" }, total: 9500, payment: { method: "cash", tendered: 10000, change: 500 }, cashier: { kind: "user", id: "1", name: "Ana" } });
  await m.StockMove.create({ businessId: A._id, stockId: stock._id, delta: -18, reason: "sale", ref: "00090001", by: "Ana" });
  const by = { kind: "user" as const, id: "1", name: "Ana" };
  assert.equal((await summarizeShift(String(A._id), String(shiftId))).cashSales, 9500);
  assert.equal(await voidPaidOrder(String(B._id), String(shiftId), String(o._id), by, "wrong"), null);
  assert.equal(await voidPaidOrder(String(A._id), String(B._id), String(o._id), by, "wrong"), null);
  assert.ok(await voidPaidOrder(String(A._id), String(shiftId), String(o._id), by, "wrong item"));
  assert.equal(await voidPaidOrder(String(A._id), String(shiftId), String(o._id), by, "again"), null);
  assert.equal((await summarizeShift(String(A._id), String(shiftId))).cashSales, 0);
  assert.equal(((await m.StockItem.findOne({ businessId: A._id, _id: stock._id }).lean()) as unknown as { qty: number }).qty, 100);
  assert.equal(((await m.Voucher.findOne({ businessId: A._id, _id: v._id }).lean()) as unknown as { uses: number }).uses, 0);
});
await t("drawer: cash in and out change what is expected, and a cashier only uses their own shift", async () => {
  const { drawerExpected, mayUseShift } = await import("../src/server/register");
  const by = { kind: "staff" as const, id: "s1", name: "Ana" };
  const move = (type: "in" | "out", amount: number) => ({ type, amount, reason: "test", by, at: new Date() });
  assert.equal(drawerExpected({ openingCash: 50000, moves: [move("in", 2000), move("out", 7500)] }, 10000), 54500);
  assert.equal(drawerExpected({ openingCash: 50000 }, 0), 50000);
  const shift = { openedBy: by };
  assert.equal(mayUseShift({ role: "cashier", staffId: "s1" }, shift), true);
  assert.equal(mayUseShift({ role: "cashier", staffId: "s2" }, shift), false);
  assert.equal(mayUseShift({ role: "manager", staffId: "s2" }, shift), true);
  assert.equal(mayUseShift({ role: "owner", userId: "u1" }, shift), true);
});
await t("ordering is on until the owner saves it off", async () => {
  const { onlineSettings } = await import("../src/server/online-rules");
  assert.equal(onlineSettings({ enabled: false }).enabled, true);
  assert.equal(onlineSettings({ enabled: false, configured: true }).enabled, false);
});
await t("online orders can't be read without a businessId", () => assert.rejects(m.OnlineOrder.find({ status: "new" }).exec(), /Tenant guard/));

console.log("Inventory, recipes, vouchers (Phase 7)");
const { consumption, deductForSale, getStock } = await import(`${ROOT}/inventory.ts`);
const { voucherProblem, claimVoucher, releaseVoucher, findVoucher, normCode } = await import(`${ROOT}/vouchers.ts`);
const { voucherDiscount, totalsFor } = await import(`${ROOT}/../lib/money.ts`);
const milk = await m.StockItem.create({ businessId: A._id, name: "Milk", unit: "ml", qty: 1000, lowAt: 300 });
const beans = await m.StockItem.create({ businessId: A._id, name: "Beans", unit: "g", qty: 500, lowAt: 100 });
const milkB = await m.StockItem.create({ businessId: B._id, name: "Milk B", unit: "ml", qty: 50 });
await m.Item.updateOne({ businessId: A._id, _id: oi._id }, { $set: { recipe: [{ stockId: milk._id, qty: 150 }, { stockId: beans._id, qty: 18 }] } });
await t("consumption = sold qty × recipe; untracked items use nothing", () => {
  const r = new Map([["x", [{ stockId: "m", qty: 150 }, { stockId: "b", qty: 18 }]]]);
  const c = consumption([{ itemId: "x", qty: 2 }, { itemId: "y", qty: 5 }, { itemId: "x", qty: 1 }], r);
  assert.equal(c.get("m"), 450);
  assert.equal(c.get("b"), 54);
  assert.equal(c.size, 2);
});
await t("a sale takes stock off, once, and writes moves", async () => {
  const lines = [{ itemId: String(oi._id), qty: 2 }, { itemId: String(plain._id), qty: 3 }];
  await deductForSale(String(A._id), lines, "00000099", "Ana");
  await deductForSale(String(A._id), lines, "00000099", "Ana"); // retry must not double-deduct
  const rows: any[] = await getStock(String(A._id));
  assert.equal(rows.find((r) => r.name === "Milk").qty, 700);
  assert.equal(rows.find((r) => r.name === "Beans").qty, 464);
  assert.equal(await m.StockMove.countDocuments({ businessId: A._id, reason: "sale", ref: "00000099" }), 2);
});
await t("low-stock flag and below-zero are reported, never block", async () => {
  await deductForSale(String(A._id), [{ itemId: String(oi._id), qty: 5 }], "00000100", "Ana");
  const rows: any[] = await getStock(String(A._id));
  const mk = rows.find((r) => r.name === "Milk");
  assert.equal(mk.qty, -50);
  assert.equal(mk.low, true);
});
await t("another business's stock is untouched and unreadable", async () => {
  assert.equal((await m.StockItem.findOne({ businessId: B._id, _id: milkB._id }).lean() as any).qty, 50);
  assert.equal((await getStock(String(B._id))).length, 1);
  await assert.rejects(m.StockItem.find({ active: true }).exec(), /Tenant guard/);
});
await t("voucher math: percent, amount, minimum, never above the order", () => {
  const p = { code: "P10", kind: "percent", value: 10, minSpend: 5000 };
  assert.equal(voucherDiscount(10000, p), 1000);
  assert.equal(voucherDiscount(4999, p), 0);
  assert.equal(voucherDiscount(10000, { code: "A", kind: "amount", value: 5000, minSpend: 0 }), 5000);
  assert.equal(voucherDiscount(3000, { code: "A", kind: "amount", value: 5000, minSpend: 0 }), 3000);
  assert.equal(totalsFor(10000, "voucher", p).total, 9000);
  assert.equal(totalsFor(10000, "voucher", null).total, 10000);
});
await t("register pricing applies a voucher only when the server hands one over", () => {
  const input = parseOrderInput({ clientId: "client-voucher-0001", orderType: "takeout", table: "", discount: { kind: "voucher", idNo: "WELCOME10", holder: "" }, lines: [{ itemId: String(plain._id), qty: 4, choiceIds: [] }], payment: { method: "cash", tendered: 20000, ref: "" } });
  assert.throws(() => priceOrder(input, menuA, { canPromo: false }), /connection/);
  const p = priceOrder(input, menuA, { canPromo: false, voucher: { code: "WELCOME10", kind: "percent", value: 10, minSpend: 0 } });
  assert.equal(p.discount.amount, 2000);
  assert.equal(p.total, 18000);
  assert.equal(p.discount.idNo, "WELCOME10");
  assert.throws(() => priceOrder(input, menuA, { canPromo: false, voucher: { code: "BIG", kind: "percent", value: 10, minSpend: 99999 } }), /minimum/);
});
await t("voucher rules: off, expired, used up", () => {
  const ok = { active: true, expiresAt: null, maxUses: 0, uses: 5 };
  assert.equal(voucherProblem(ok), null);
  assert.match(voucherProblem({ ...ok, active: false })!, /off/);
  assert.match(voucherProblem({ ...ok, expiresAt: new Date(Date.now() - 1000) })!, /expired/);
  assert.match(voucherProblem({ ...ok, maxUses: 5 })!, /used up/);
  assert.equal(normCode(" welcome-10! "), "WELCOME-10");
});
await t("the last use can only be taken once, even from two registers at the same time", async () => {
  const v = await m.Voucher.create({ businessId: A._id, code: "LAST1", kind: "amount", value: 1000, maxUses: 1 });
  const res = await Promise.all([claimVoucher(String(A._id), v._id), claimVoucher(String(A._id), v._id), claimVoucher(String(A._id), v._id)]);
  assert.equal(res.filter(Boolean).length, 1);
  await releaseVoucher(String(A._id), v._id);
  assert.equal(await claimVoucher(String(A._id), v._id), true);
});
await t("vouchers are per business and codes are unique per business", async () => {
  await m.Voucher.create({ businessId: B._id, code: "LAST1", kind: "percent", value: 5 });
  assert.equal((await findVoucher(String(B._id), "last1"))!.value, 5);
  assert.equal((await findVoucher(String(A._id), "last1"))!.value, 1000);
  assert.equal(await findVoucher(String(A._id), "NOPE"), null);
  await assert.rejects(m.Voucher.create({ businessId: A._id, code: "LAST1", kind: "percent", value: 5 }), /duplicate|E11000/);
  await assert.rejects(m.Voucher.create({ businessId: A._id, code: "x y", kind: "percent", value: 5 }), /code/);
  await assert.rejects(m.Voucher.create({ businessId: A._id, code: "BADV", kind: "percent", value: 0 }), /value/);
});

console.log("Android printing + push (Phase 8)");
const esc = await import(`${ROOT}/../lib/sinop-escpos.ts`);
const sample: any = { receiptNo: "00000007", when: "2026-12-16T04:20:00.000Z", business: { name: "Kape ni Ate Café", tin: "123-456-789-000", address: "12 Rizal St, San Roque, Tarlac City", phone: "0917 123 4567", vatRegistered: false }, branch: "Main branch", register: "Register 1", cashier: "Ate Test", orderType: "dine-in", table: "4", lines: [{ qty: 2, name: "Iced Spanish Latte Grande with extra shot", choices: ["Large", "Oat milk"], total: 25000 }, { qty: 1, name: "Pan de Sal ×6", choices: [], total: 5000 }], subtotal: 30000, discount: { kind: "sc", amount: 6000, idNo: "SC-12345", holder: "Lola Nena" }, total: 24000, payment: { method: "cash", tendered: 30000, change: 6000, ref: "" } };
const text = (b: Uint8Array) => Buffer.from(b).toString("latin1");
await t("receipt bytes start with reset, end with cut, and are printer-safe", () => {
  for (const paper of [58, 80] as const) {
    const b = esc.receiptBytes(sample, paper);
    assert.deepEqual([...b.slice(0, 2)], [0x1b, 0x40]);
    assert.deepEqual([...b.slice(-4)], [0x1d, 0x56, 0x42, 0x00]);
    // every byte is a control code we use, a newline, or printable ASCII (no raw UTF-8 that cheap printers print as garbage)
    assert.ok([...b].every((x) => x === 0x0a || x < 0x20 || (x >= 0x20 && x <= 0x7e) || x === 0x1d || x === 0x1b));
  }
});
await t("receipt lines never exceed the paper width", () => {
  for (const paper of [58, 80] as const) {
    const lines = text(esc.receiptBytes(sample, paper)).replace(/\x1b[@aE]./g, "").replace(/\x1b@/g, "").replace(/\x1d!./g, "").replace(/\x1dVB./g, "").split("\n");
    for (const l of lines) assert.ok(l.length <= esc.COLS[paper], `too wide (${l.length}): ${l}`);
  }
});
await t("receipt prints the money, discount, SC ID and ascii-safe names", () => {
  const out = text(esc.receiptBytes(sample, 58));
  assert.match(out, /TOTAL\s+PHP 240\.00/);
  assert.match(out, /Senior Citizen 20%\s+-60\.00/);
  assert.match(out, /SC ID: SC-12345/);
  assert.match(out, /KAPE NI ATE CAFE/);
  assert.match(out, /Pan de Sal x6/);
  assert.match(out, /Change\s+60\.00/);
});
await t("long item names wrap and keep the price on the last line", () => {
  const rows = esc.row("2 Iced Spanish Latte Grande with extra shot", "250.00", 32);
  assert.ok(rows.length >= 2 && rows.every((r: string) => r.length <= 32));
  assert.ok(rows[rows.length - 1].endsWith("250.00"));
  assert.deepEqual(esc.row("Subtotal", "300.00", 32), ["Subtotal" + " ".repeat(32 - 8 - 6) + "300.00"]);
});
await t("kitchen ticket has no prices", () => {
  const out = text(esc.kitchenBytes(sample, 58));
  assert.match(out, /#7/);
  assert.match(out, /2 x Iced Spanish/);
  assert.doesNotMatch(out, /250\.00|PHP/);
});
await t("base64 round-trips the bytes", () => {
  const b = esc.receiptBytes(sample, 58);
  assert.deepEqual([...Buffer.from(esc.toBase64(b), "base64")], [...b]);
});
const { notifyBusiness, pushConfigured } = await import(`${ROOT}/push.ts`);
await t("push does nothing (and never throws) without Firebase credentials", async () => {
  delete process.env.SINOP_FCM_SERVICE_ACCOUNT;
  assert.equal(pushConfigured(), false);
  await notifyBusiness(String(A._id), "t", "b");
});
await t("push tokens are per business and the token is unique", async () => {
  const user = await m.User.create({ email: "p@test.local", passwordHash: "x", name: "P", businessId: A._id });
  await m.PushToken.create({ businessId: A._id, userId: user._id, token: "tok-aaaaaaaaaaaaaaaaaaaaaaaa" });
  await assert.rejects(m.PushToken.create({ businessId: B._id, userId: user._id, token: "tok-aaaaaaaaaaaaaaaaaaaaaaaa" }), /duplicate|E11000/);
  await assert.rejects(m.PushToken.find({ platform: "android" }).exec(), /Tenant guard/);
  await m.PushToken.deleteMany({ businessId: { $ne: B._id }, token: "tok-aaaaaaaaaaaaaaaaaaaaaaaa" }); // what registerPushToken does
  assert.equal(await m.PushToken.countDocuments({ businessId: A._id }), 0);
});

console.log("Google sign-in");
const gc = await import(`${ROOT}/google-claims.ts`);
const gg = await import(`${ROOT}/google.ts`);
const ob = await import(`${ROOT}/onboarding.ts`);
const CID = "test-client.apps.googleusercontent.com";
const good = (o: Record<string, unknown> = {}) => ({ iss: "https://accounts.google.com", aud: CID, exp: Math.floor(Date.now() / 1000) + 3600, sub: "1100000000000000001", email: "Maria@Gmail.com", email_verified: true, name: "Maria <b>Santos</b>", ...o });
const codeOf = (fn: () => unknown) => { try { fn(); return "none"; } catch (e: any) { return e.code ?? e.message; } };
await t("google claims: a good token is accepted, email lower-cased, name cleaned", () => {
  const p = gc.readGoogleClaims(good(), CID);
  assert.equal(p.email, "maria@gmail.com");
  assert.equal(p.sub, "1100000000000000001");
  assert.equal(p.name, "Maria bSantos/b");
});
await t("google claims: wrong app, expired, wrong issuer, no sub are all refused", () => {
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ aud: "someone-else" }), CID)), "bad_token");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ exp: 1000 }), CID)), "bad_token");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ iss: "https://evil.example" }), CID)), "bad_token");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ sub: "" }), CID)), "bad_token");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ email: "" }), CID)), "bad_token");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ iss: "accounts.google.com" }), CID)), "none");
});
await t("google claims: an unverified email is refused (nobody can claim an address they don't own)", () => {
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ email_verified: false }), CID)), "unverified_email");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ email_verified: "true" }), CID)), "unverified_email");
  assert.equal(codeOf(() => gc.readGoogleClaims(good({ email_verified: undefined }), CID)), "unverified_email");
});
await t("google jwt payload decoding rejects junk", () => {
  assert.equal(codeOf(() => gc.decodeJwtPayload("nope")), "bad_token");
  assert.equal(codeOf(() => gc.decodeJwtPayload("a.b.c")), "bad_token");
  const jwt = "x." + Buffer.from(JSON.stringify({ sub: "1" })).toString("base64url") + ".y";
  assert.equal(gc.decodeJwtPayload(jwt).sub, "1");
});
await t("google auth url carries state, PKCE challenge, fixed redirect and scopes", async () => {
  process.env.GOOGLE_CLIENT_ID = CID; process.env.GOOGLE_CLIENT_SECRET = "s3cret"; delete process.env.SINOP_APP_URL;
  assert.equal(gg.googleConfigured(), true);
  const { state, verifier } = gg.newOAuthState();
  assert.ok(state.length >= 30 && verifier.length >= 43);
  const u = new URL(gg.authorizationUrl("http://localhost:3006", state, verifier));
  assert.equal(u.origin + u.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(u.searchParams.get("state"), state);
  assert.equal(u.searchParams.get("redirect_uri"), "http://localhost:3006/api/auth/google/callback");
  assert.equal(u.searchParams.get("code_challenge_method"), "S256");
  assert.equal(u.searchParams.get("code_challenge"), (await import("node:crypto")).createHash("sha256").update(verifier).digest("base64url"));
  assert.equal(u.searchParams.get("scope"), "openid email profile");
  assert.ok(!u.toString().includes("s3cret"), "secret must never be in the browser URL");
});
await t("google code exchange sends the PKCE verifier + secret, and checks the token it gets back", async () => {
  const real = globalThis.fetch;
  let sent: URLSearchParams | null = null;
  const jwt = (c: object) => "h." + Buffer.from(JSON.stringify(c)).toString("base64url") + ".s";
  try {
    globalThis.fetch = (async (_u: any, init: any) => { sent = new URLSearchParams(String(init.body)); return new Response(JSON.stringify({ id_token: jwt(good()) }), { status: 200 }); }) as any;
    const p = await gg.profileFromCode("http://localhost:3006", "the-code", "the-verifier");
    assert.equal(p.email, "maria@gmail.com");
    assert.equal(sent!.get("code_verifier"), "the-verifier");
    assert.equal(sent!.get("client_secret"), "s3cret");
    assert.equal(sent!.get("grant_type"), "authorization_code");
    globalThis.fetch = (async () => new Response(JSON.stringify({ id_token: jwt(good({ aud: "other-app" })) }), { status: 200 })) as any;
    await assert.rejects(gg.profileFromCode("http://localhost:3006", "c", "v"));
    globalThis.fetch = (async () => new Response("{}", { status: 400 })) as any;
    await assert.rejects(gg.profileFromCode("http://localhost:3006", "c", "v"), /token exchange failed/);
  } finally { globalThis.fetch = real; }
});
let gToken = "";
await t("google: a brand-new person is parked for 30 minutes and nothing else is created", async () => {
  const profile = gc.readGoogleClaims(good({ sub: "2200000000000000002", email: "new@owner.ph" }), CID);
  const out = await ob.resolveGoogleProfile(profile);
  assert.equal(out.kind, "new");
  gToken = out.token;
  assert.equal((await ob.getPendingGoogle(gToken))?.email, "new@owner.ph");
  assert.equal(await ob.getPendingGoogle("not-a-token"), null);
  assert.equal(await ob.getPendingGoogle(undefined), null);
  assert.equal(await m.User.exists({ email: "new@owner.ph" }), null);
  assert.equal(await m.Business.exists({ name: "Sari-Sari Plus" }), null);
});
await t("google: finishing sign-up creates the business, owner (no password) and defaults", async () => {
  const { business, user } = await ob.createBusinessWithOwner({ businessName: "Sari-Sari Plus", type: "retail", phone: "0917 000 1111", owner: { email: "new@owner.ph", name: "Maria", googleSub: "2200000000000000002" } });
  assert.equal(user.role, "owner");
  assert.equal(await m.Branch.countDocuments({ businessId: business._id }), 1);
  assert.equal(await m.Register.countDocuments({ businessId: business._id }), 1);
  assert.equal(business.profile.phone, "0917 000 1111");
  const stored = await m.User.findById(user._id).select("+passwordHash").lean();
  assert.ok(!stored.passwordHash);
});
await t("google: signing in again with the same Google account logs in (no second business)", async () => {
  const out = await ob.resolveGoogleProfile({ sub: "2200000000000000002", email: "new@owner.ph", name: "Maria" });
  assert.equal(out.kind, "login");
  assert.equal(await m.Business.countDocuments({ name: "Sari-Sari Plus" }), 1);
});
await t("google: a password account with the same verified email gets Google linked to it", async () => {
  const { user } = await ob.createBusinessWithOwner({ businessName: "Old Pw Shop", type: "other", owner: { email: "pw@owner.ph", name: "Pw", passwordHash: "hash" } });
  const out = await ob.resolveGoogleProfile({ sub: "3300000000000000003", email: "pw@owner.ph", name: "Pw" });
  assert.equal(out.kind, "login");
  assert.equal(String(out.user._id), String(user._id));
  assert.equal((await m.User.findById(user._id).lean()).googleSub, "3300000000000000003");
  assert.equal(await m.Business.countDocuments({ name: "Old Pw Shop" }), 1);
});
await t("google: an email already tied to a DIFFERENT Google account is refused, not taken over", async () => {
  const out = await ob.resolveGoogleProfile({ sub: "9900000000000000009", email: "pw@owner.ph", name: "Intruder" });
  assert.equal(out.kind, "conflict");
  assert.equal((await m.User.findOne({ email: "pw@owner.ph" }).lean()).googleSub, "3300000000000000003");
});
await t("google: one Google account can only ever belong to one user", async () => {
  await assert.rejects(m.User.create({ email: "dup@owner.ph", name: "D", businessId: A._id, googleSub: "3300000000000000003" }), /duplicate key/);
});
await t("a failed business creation leaves nothing behind", async () => {
  await assert.rejects(ob.createBusinessWithOwner({ businessName: "Ghost Cafe", type: "cafe", owner: { email: "pw@owner.ph", name: "X" } }), /already has a Sinop account/);
  assert.equal(await m.Business.countDocuments({ name: "Ghost Cafe" }), 0);
});
await t("an expired Google sign-up is not accepted", async () => {
  await m.GoogleSignup.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await ob.getPendingGoogle(gToken), null);
});

// ---- Android app Google sign-in handoff ----
const { createHash, randomBytes } = await import("node:crypto");
const mkVerifier = () => randomBytes(32).toString("base64url");
const chal = (v: string) => createHash("sha256").update(v).digest("base64url");
await t("app handoff: a returning user gets a session only with the app's secret, and only once", async () => {
  const u = await m.User.findOne({ googleSub: "5500000000000000055" }) ?? (await m.User.findOne({}));
  const v = mkVerifier();
  const code = await ob.createAppHandoff(chal(v), { user: { _id: u._id, businessId: u.businessId } });
  assert.equal(await ob.claimAppHandoff(code, mkVerifier()), null, "wrong secret refused");
  const ok = await ob.claimAppHandoff(code, v);
  assert.equal(ok?.kind, "login");
  assert.equal(String(ok.user._id), String(u._id));
  assert.equal(await ob.claimAppHandoff(code, v), null, "second use refused");
});
await t("app handoff: a brand-new Google person is parked, not created, until they finish", async () => {
  const v = mkVerifier();
  const code = await ob.createAppHandoff(chal(v), { profile: { sub: "7700000000000000077", email: "app.new@gmail.test", name: "App New" } });
  const r = await ob.claimAppHandoff(code, v);
  assert.equal(r?.kind, "new");
  const pending = await ob.getPendingGoogle(r.token);
  assert.equal(pending?.email, "app.new@gmail.test");
  assert.equal(await m.User.countDocuments({ email: "app.new@gmail.test" }), 0);
});
await t("app sign-in challenge: the phone-side SHA-256 fallback matches Node's", async () => {
  const { sha256 } = await import("../src/lib/native");
  const real = globalThis.crypto;
  Object.defineProperty(globalThis, "crypto", { value: { subtle: undefined }, configurable: true }); // force the fallback
  try {
    for (const n of [0, 1, 55, 56, 64, 65, 120, 200]) {
      const d = randomBytes(n);
      assert.equal(Buffer.from(await sha256(new Uint8Array(d))).toString("hex"), createHash("sha256").update(d).digest("hex"), "len " + n);
    }
  } finally {
    Object.defineProperty(globalThis, "crypto", { value: real, configurable: true });
  }
});
await t("app handoff: expired or malformed codes and secrets are refused", async () => {
  const v = mkVerifier();
  const code = await ob.createAppHandoff(chal(v), { profile: { sub: "7700000000000000078", email: "late@gmail.test", name: "Late" } });
  await m.AppHandoff.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await ob.claimAppHandoff(code, v), null, "expired");
  await assert.rejects(() => ob.createAppHandoff("short", { profile: { sub: "1", email: "a@b.c", name: "x" } }), /challenge/);
  assert.equal(await ob.claimAppHandoff("", v), null);
  assert.equal(await ob.claimAppHandoff(code, "tiny"), null);
});

const conn = await sinopConnection();
await conn.dropDatabase();
await conn.close();
console.log(`\n${passed} passed`);
process.exit(0);
