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

const conn = await sinopConnection();
await conn.dropDatabase();
await conn.close();
console.log(`\n${passed} passed`);
process.exit(0);
