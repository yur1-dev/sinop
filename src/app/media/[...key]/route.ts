import { db } from "@/server/models";

/** Serves pictures kept in the database. Keys are random and never reused, so browsers may cache them for good. */
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!/^sinop\/b\/[a-f0-9]{24}\/[a-z]+\/[A-Za-z0-9_-]+\.webp$/.test(key)) return new Response("Not found", { status: 404 });
  const { Media } = await db();
  const m = await Media.findOne({ key }).lean();
  if (!m) return new Response("Not found", { status: 404 });
  const body = m.body as unknown as { buffer?: Uint8Array } & Uint8Array;
  return new Response(new Uint8Array(body.buffer ?? body), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
