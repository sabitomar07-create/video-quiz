import { put } from "@vercel/blob";

const MAX_FILE_BYTES = 3 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
  "text/plain",
]);

function send(res, status, body) {
  return res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").send(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Use POST to upload a file." });
  }

  try {
    const { name, mimeType, data } = req.body || {};
    if (typeof name !== "string" || typeof data !== "string" || !ALLOWED_TYPES.has(mimeType)) {
      return send(res, 400, { error: "Invalid file upload. Choose JPG, PNG, WEBP, HEIC, PDF, or TXT." });
    }

    const safeName = name.replace(/[^A-Za-z0-9._-]/g, "_").slice(-120) || "upload";
    const bytes = Buffer.from(data, "base64");
    if (!bytes.length || bytes.length > MAX_FILE_BYTES) {
      return send(res, 413, { error: "Each file must be 3 MB or smaller. The total upload limit is 15 MB." });
    }

    const pathname = `quiz-uploads/${crypto.randomUUID()}-${safeName}`;
    const blob = await put(pathname, bytes, {
      access: "private",
      contentType: mimeType,
      addRandomSuffix: false,
    });

    return send(res, 200, { pathname: blob.pathname, size: bytes.length, mimeType });
  } catch (error) {
    console.error("Private Blob upload failed:", error);
    return send(res, 500, { error: error?.message || "Could not upload this file. Please try again." });
  }
}

export const config = {
  api: {
    bodyParser: { sizeLimit: "4.5mb" },
  },
};
