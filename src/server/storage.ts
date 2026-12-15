import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { randomToken } from "./crypto";
import { UserError } from "./validate";

const MAX_BYTES = 4 * 1024 * 1024;
const FORMATS = ["jpeg", "png", "webp", "heif", "avif"];
const DEV_DIR = path.join(process.cwd(), "public", "dev-uploads");

// Sinop has its OWN bucket settings (SINOP_R2_*). The R2_* keys in .env.local belong to the
// live 3rd Space bucket and must never receive Sinop uploads.
const R2 = {
  accountId: process.env.SINOP_R2_ACCOUNT_ID,
  accessKeyId: process.env.SINOP_R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.SINOP_R2_SECRET_ACCESS_KEY,
  bucket: process.env.SINOP_R2_BUCKET,
  publicUrl: process.env.SINOP_R2_PUBLIC_URL,
};

function r2Ready() {
  return !!(R2.accountId && R2.accessKeyId && R2.secretAccessKey && R2.bucket && R2.publicUrl);
}

async function client() {
  const { S3Client } = await import("@aws-sdk/client-s3");
  return new S3Client({
    region: "auto",
    endpoint: `https://${R2.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: R2.accessKeyId!, secretAccessKey: R2.secretAccessKey! },
  });
}

/**
 * Re-encodes every upload with sharp: rejects non-images, fixes phone rotation,
 * strips EXIF (incl. GPS), crops to a square tile, and saves as WebP.
 * The original bytes are never stored, so a disguised file can't be served back.
 */
export async function saveItemPhoto(businessId: string, file: File): Promise<{ key: string; url: string }> {
  if (!file || file.size === 0) throw new UserError("Choose a photo.");
  if (file.size > MAX_BYTES) throw new UserError("Photo is too big. Max 4 MB.");

  const input = Buffer.from(await file.arrayBuffer());
  let out: Buffer;
  try {
    const img = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });
    const meta = await img.metadata();
    if (!meta.format || !FORMATS.includes(meta.format)) throw new UserError("Use a JPG, PNG or WebP photo.");
    out = await img.rotate().resize(800, 800, { fit: "cover", position: "attention" }).webp({ quality: 80 }).toBuffer();
  } catch (err) {
    if (err instanceof UserError) throw err;
    throw new UserError("That file isn't a photo we can read.");
  }

  const key = `sinop/b/${businessId}/items/${randomToken(12)}.webp`;
  if (r2Ready()) {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    await (await client()).send(
      new PutObjectCommand({ Bucket: R2.bucket, Key: key, Body: out, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }),
    );
    return { key, url: `${R2.publicUrl}/${key}` };
  }
  if (process.env.NODE_ENV !== "production") {
    const file = path.join(DEV_DIR, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, out);
    return { key, url: `/dev-uploads/${key}` };
  }
  throw new UserError("Photo uploads aren't set up yet. Message Sinop support.");
}

/** Best effort: a leftover file is not worth failing a save over. */
export async function deletePhoto(key: string) {
  if (!key || !key.startsWith("sinop/b/")) return;
  try {
    if (r2Ready()) {
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      await (await client()).send(new DeleteObjectCommand({ Bucket: R2.bucket, Key: key }));
    } else if (process.env.NODE_ENV !== "production") {
      await unlink(path.join(DEV_DIR, key));
    }
  } catch (err) {
    console.error("[storage] delete failed", key, err);
  }
}
