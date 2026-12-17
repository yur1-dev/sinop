// Sample menu and a week of sales, so an owner can see the app full. Every record is tagged `demo: true` and can be removed.
// Written through the raw collections because `demo` is not part of the schemas, and so sales can be back-dated.
import { db, oid } from "./models";
import { UserError } from "./validate";

const MENU: { category: string; items: [name: string, price: number, art: string, weight: number][] }[] = [
  { category: "Hot coffee", items: [["Spanish Latte", 160, "spanish-latte", 9], ["Americano", 120, "americano", 6], ["Cappuccino", 140, "cappuccino", 5], ["Matcha Latte", 170, "matcha-latte", 4]] },
  { category: "Cold drinks", items: [["Iced Spanish Latte", 175, "iced-spanish", 10], ["Iced Mocha", 165, "iced-mocha", 6], ["Cold Brew", 150, "cold-brew", 4], ["Calamansi Soda", 110, "calamansi-soda", 5], ["Wintermelon Milk Tea", 130, "wintermelon-milk-tea", 7], ["Ube Milk Tea", 140, "ube-milk-tea", 5]] },
  { category: "Bakery", items: [["Ube Pandesal", 65, "ube-pandesal", 7], ["Ensaymada", 85, "ensaymada", 5], ["Butter Croissant", 95, "croissant", 4]] },
  { category: "Meals", items: [["Tapsilog", 189, "tapsilog", 5], ["Chicken Rice", 169, "chicken-rice", 4], ["Fries", 99, "fries", 6]] },
];

const DAYS = 7;
const DAY = 86_400_000;
const MANILA = 8 * 3_600_000;

export async function hasDemoData(businessId: string): Promise<boolean> {
  const { Item } = await db();
  return !!(await Item.collection.findOne({ businessId: oid(businessId), demo: true }));
}

export async function addDemoData(businessId: string, ownerName: string): Promise<{ items: number; orders: number }> {
  const { Category, Item, Order, Shift, Branch, Register, Staff } = await db();
  const bid = oid(businessId);
  if (await hasDemoData(businessId)) throw new UserError("Demo data is already there.");
  const [branch, register, staff] = await Promise.all([
    Branch.findOne({ businessId: bid }).lean<{ _id: unknown }>(),
    Register.findOne({ businessId: bid }).sort({ createdAt: 1 }).lean<{ _id: unknown }>(),
    Staff.find({ businessId: bid, active: true }).lean<{ _id: unknown; name: string }[]>(),
  ]);
  if (!branch || !register) throw new UserError("Add a register first.");

  const now = new Date();
  const stamp = { demo: true, createdAt: now, updatedAt: now };
  const products: { id: ReturnType<typeof oid>; name: string; price: number; weight: number }[] = [];
  let sort = 100;
  for (const group of MENU) {
    let category = await Category.findOne({ businessId: bid, name: group.category }).lean<{ _id: unknown }>();
    if (!category) {
      const made = await Category.collection.insertOne({ businessId: bid, name: group.category, sort: sort++, ...stamp });
      category = { _id: made.insertedId };
    }
    for (const [name, price, art, weight] of group.items) {
      const made = await Item.collection.insertOne({
        businessId: bid, categoryId: category._id, name, description: "", price: price * 100, optionGroupIds: [], recipe: [],
        image: { key: "", url: `/demo/${art}.svg` }, swatch: "#E8F7F2", available: true, active: true, sort: sort++, ...stamp,
      });
      products.push({ id: made.insertedId as ReturnType<typeof oid>, name, price: price * 100, weight });
    }
  }

  const people = staff.length ? staff.map((s) => ({ kind: "staff", id: String(s._id), name: s.name })) : [{ kind: "user", id: "", name: ownerName }];
  const totalWeight = products.reduce((s, p) => s + p.weight, 0);
  const rand = (n: number) => Math.floor(Math.random() * n);
  const product = () => {
    let r = Math.random() * totalWeight;
    return products.find((p) => (r -= p.weight) < 0) ?? products[0];
  };

  // Midnight today in Manila, as a UTC instant.
  const midnight = Math.floor((now.getTime() + MANILA) / DAY) * DAY - MANILA;
  // Demo receipts count downwards from below zero, so real receipt numbers are never affected.
  let seq = -100_000;
  const orders: Record<string, unknown>[] = [];
  const shifts: Record<string, unknown>[] = [];
  for (let back = DAYS - 1; back >= 0; back--) {
    const open = midnight - back * DAY + 7 * 3_600_000;
    const close = Math.min(midnight - back * DAY + 21 * 3_600_000, now.getTime() - 60_000);
    if (close <= open) continue;
    const cashier = people[back % people.length];
    const shiftId = oid(crypto.randomUUID().replace(/-/g, "").slice(0, 24));
    const count = Math.max(3, Math.round((16 + rand(14)) * ((close - open) / (14 * 3_600_000))));
    const times = Array.from({ length: count }, () => open + rand(close - open)).sort((a, b) => a - b);
    const sum = { orders: 0, sales: 0, cashSales: 0, gcashSales: 0, mayaSales: 0, discounts: 0 };

    for (const t of times) {
      const lines = Array.from({ length: 1 + rand(3) }, () => {
        const p = product();
        const qty = Math.random() < 0.2 ? 2 : 1;
        return { itemId: p.id, name: p.name, qty, basePrice: p.price, choices: [], unitPrice: p.price, total: p.price * qty };
      });
      const subtotal = lines.reduce((s, l) => s + l.total, 0);
      const senior = Math.random() < 0.05;
      const off = senior ? Math.round(subtotal * 0.2) : 0;
      const total = subtotal - off;
      const roll = Math.random();
      const method = roll < 0.55 ? "cash" : roll < 0.88 ? "gcash" : "maya";
      const tendered = method === "cash" ? Math.ceil(total / 10_000) * 10_000 : total;
      orders.push({
        businessId: bid, branchId: branch._id, registerId: register._id, shiftId, seq: seq++, clientId: `demo-${crypto.randomUUID()}`,
        status: "paid", orderType: Math.random() < 0.6 ? "dine-in" : "takeout", table: "", lines, subtotal,
        discount: { kind: senior ? "sc" : "none", amount: off, idNo: senior ? "DEMO" : "", holder: senior ? "Demo customer" : "" },
        fee: 0, onlineOrderId: null, total, payment: { method, tendered, change: tendered - total, ref: "" }, cashier,
        demo: true, createdAt: new Date(t), updatedAt: new Date(t),
      });
      sum.orders++;
      sum.sales += total;
      sum[`${method}Sales` as "cashSales"] += total;
      sum.discounts += off;
    }

    shifts.push({
      _id: shiftId, businessId: bid, branchId: branch._id, registerId: register._id, status: "closed",
      openedBy: cashier, openedAt: new Date(open), openingCash: 100_000, closedBy: cashier, closedAt: new Date(close),
      expectedCash: 100_000 + sum.cashSales, countedCash: 100_000 + sum.cashSales, summary: sum,
      demo: true, createdAt: new Date(open), updatedAt: new Date(close),
    });
  }
  await Shift.collection.insertMany(shifts);
  await Order.collection.insertMany(orders);
  return { items: products.length, orders: orders.length };
}

export async function removeDemoData(businessId: string): Promise<void> {
  const { Category, Item, Order, Shift } = await db();
  const bid = oid(businessId);
  const filter = { businessId: bid, demo: true };
  await Promise.all([Order.collection.deleteMany(filter), Shift.collection.deleteMany(filter), Item.collection.deleteMany(filter)]);
  // A demo category stays if the owner has since put their own items in it.
  const cats = await Category.collection.find(filter).toArray();
  for (const c of cats) {
    if (!(await Item.collection.findOne({ businessId: bid, categoryId: c._id }))) await Category.collection.deleteOne({ businessId: bid, _id: c._id });
  }
}
