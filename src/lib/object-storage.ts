import "server-only";
import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export type StorageBucket = "products" | "banners";

const globalForStorage = globalThis as unknown as {
  s3Client: S3Client | undefined;
};

/**
 * Any S3-compatible provider works here (Supabase Storage, Cloudflare R2,
 * AWS S3, Backblaze B2, MinIO, ...) — swapping providers only means
 * changing env vars, never this file. `forcePathStyle` defaults on because
 * every non-AWS S3-compatible service needs it; set
 * STORAGE_FORCE_PATH_STYLE=false for a real AWS S3 bucket that requires
 * virtual-hosted-style addressing.
 */
function getStorageClient(): S3Client {
  if (globalForStorage.s3Client) return globalForStorage.s3Client;

  const endpoint = process.env.STORAGE_ENDPOINT;
  const region = process.env.STORAGE_REGION;
  const accessKeyId = process.env.STORAGE_ACCESS_KEY_ID;
  const secretAccessKey = process.env.STORAGE_SECRET_ACCESS_KEY;
  if (!endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "STORAGE_ENDPOINT, STORAGE_REGION, STORAGE_ACCESS_KEY_ID and STORAGE_SECRET_ACCESS_KEY must be set to upload images (see .env.example).",
    );
  }

  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: process.env.STORAGE_FORCE_PATH_STYLE !== "false",
  });

  if (process.env.NODE_ENV !== "production") globalForStorage.s3Client = client;
  return client;
}

function bucketName(bucket: StorageBucket): string {
  const envVar =
    bucket === "products" ? process.env.STORAGE_BUCKET_PRODUCTS : process.env.STORAGE_BUCKET_BANNERS;
  if (!envVar) {
    throw new Error(`Storage bucket env var for "${bucket}" is not set (see .env.example).`);
  }
  return envVar;
}

/** Base URL that reads of this bucket are publicly served from (provider-specific — see .env.example). */
function publicUrlBase(bucket: StorageBucket): string {
  const envVar =
    bucket === "products" ? process.env.STORAGE_PUBLIC_URL_PRODUCTS : process.env.STORAGE_PUBLIC_URL_BANNERS;
  if (!envVar) {
    throw new Error(`Public URL env var for "${bucket}" is not set (see .env.example).`);
  }
  return envVar.replace(/\/+$/, "");
}

/** Uploads an already-validated image buffer and returns its public URL. */
export async function uploadImage(
  bucket: StorageBucket,
  buffer: Buffer,
  mime: string,
): Promise<string> {
  const client = getStorageClient();
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const key = `${crypto.randomUUID()}.${ext}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucketName(bucket),
      Key: key,
      Body: buffer,
      ContentType: mime,
    }),
  );

  return `${publicUrlBase(bucket)}/${key}`;
}

/** Best-effort delete; silently no-ops for URLs that aren't in this bucket. */
export async function deleteImage(bucket: StorageBucket, publicUrl: string): Promise<void> {
  const marker = `${publicUrlBase(bucket)}/`;
  if (!publicUrl.startsWith(marker)) return;
  const key = publicUrl.slice(marker.length);

  const client = getStorageClient();
  await client.send(new DeleteObjectCommand({ Bucket: bucketName(bucket), Key: key }));
}
