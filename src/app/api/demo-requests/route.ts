import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { connectDB } from "@/lib/mongodb";
import { DemoRequest } from "@/models/DemoRequest";

const TYPES = ["cafe", "restaurant", "kiosk", "bakery", "retail", "other"] as const;
const INTERESTS = ["pos", "bundle", "founding", "website"] as const;

function str(v: unknown, max: number) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// Public endpoint: marketing-site lead form.
export async function POST(req: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real users never fill this hidden field.
  if (str(body.website, 200)) return NextResponse.json({ ok: true });

  const data = {
    name: str(body.name, 80),
    business: str(body.business, 120),
    businessType: str(body.businessType, 20),
    city: str(body.city, 80),
    contact: str(body.contact, 120),
    preferredDate: str(body.preferredDate, 20),
    interest: str(body.interest, 20) || "founding",
    message: str(body.message, 1000),
  };

  if (!data.name || !data.business || !data.city || !data.contact) {
    return NextResponse.json({ error: "Please fill in your name, business, city and contact number." }, { status: 400 });
  }
  if (!TYPES.includes(data.businessType as (typeof TYPES)[number])) {
    return NextResponse.json({ error: "Please choose your business type." }, { status: 400 });
  }
  if (!INTERESTS.includes(data.interest as (typeof INTERESTS)[number])) data.interest = "founding";

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  const ipHash = createHash("sha256").update(`${ip}:${process.env.AUTH_SECRET ?? ""}`).digest("hex");

  try {
    await connectDB();
    const recent = await DemoRequest.countDocuments({
      ipHash,
      createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
    });
    if (recent >= 3) {
      return NextResponse.json({ error: "Medyo marami na pong request. Try again in a few minutes." }, { status: 429 });
    }
    await DemoRequest.create({ ...data, ipHash });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[demo-requests] failed:", err);
    return NextResponse.json({ error: "That didn't save. Please message us on Messenger instead." }, { status: 500 });
  }
}
