import sharp from "sharp";
import { randomToken } from "./crypto";
import { db } from "./models";
import { UserError } from "./validate";

const MAX_BYTES = 4 * 1024 * 1024;
const FORMATS = ["jpeg", "png", "webp", "heif", "avif"];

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

/** Every picture has one shape per job, so the app never shows mixed sizes. */
const SHAPES = {
  items: { width: 800, height: 800, fit: "cover" },
  avatar: { width: 400, height: 400, fit: "cover" },
  cover: { width: 1600, height: 640, fit: "cover" },
  logo: { width: 512, height: 512, fit: "contain" },
} as const;
export type PictureKind = keyof typeof SHAPES;

/**
 * Re-encodes every upload with sharp: rejects non-images, fixes phone rotation,
 * strips EXIF (incl. GPS), crops to the job's shape, and saves as WebP.
 * The original bytes are never stored, so a disguised file can't be served back.
 * Stored in Sinop's R2 bucket when it is set up, otherwise in the database.
 */
export async function savePicture(businessId: string, file: File, kind: PictureKind): Promise<{ key: string; url: string }> {
  if (!file || file.size === 0) throw new UserError("Choose a photo.");
  if (file.size > MAX_BYTES) throw new UserError("Photo is too big. Max 4 MB.");

  const input = Buffer.from(await file.arrayBuffer());
  let out: Buffer;
  try {
    const img = sharp(input, { limitInputPixels: 40_000_000, failOn: "error" });
    const meta = await img.metadata();
    if (!meta.format || !FORMATS.includes(meta.format)) throw new UserError("Use a JPG, PNG or WebP photo.");
    const shape = SHAPES[kind];
    out = await img
      .rotate()
      .resize(shape.width, shape.height, { fit: shape.fit, position: shape.fit === "cover" ? "attention" : "centre", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 80 })
      .toBuffer();
  } catch (err) {
    if (err instanceof UserError) throw err;
    throw new UserError("That file isn't a photo we can read.");
  }

  const key = `sinop/b/${businessId}/${kind}/${randomToken(12)}.webp`;
  if (r2Ready()) {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    await (await client()).send(
      new PutObjectCommand({ Bucket: R2.bucket, Key: key, Body: out, ContentType: "image/webp", CacheControl: "public, max-age=31536000, immutable" }),
    );
    return { key, url: `${R2.publicUrl}/${key}` };
  }
  const { Media } = await db();
  await Media.create({ key, body: out });
  return { key, url: `/media/${key}` };
}

export const saveItemPhoto = (businessId: string, file: File) => savePicture(businessId, file, "items");

/** Best effort: a leftover file is not worth failing a save over. */
export async function deletePhoto(key: string) {
  if (!key || !key.startsWith("sinop/b/")) return;
  try {
    if (r2Ready()) {
      const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
      await (await client()).send(new DeleteObjectCommand({ Bucket: R2.bucket, Key: key }));
    } else {
      const { Media } = await db();
      await Media.deleteOne({ key });
    }
  } catch (err) {
    console.error("[storage] delete failed", key, err);
  }
}
