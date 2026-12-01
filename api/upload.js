import { handleUpload } from "@vercel/blob/client";

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
  "text/plain",
];

function send(res, status, body) {
  return res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").send(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Use POST to authorize an upload." });
  }

  try {
    const jsonResponse = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (typeof pathname !== "string" || !pathname.startsWith("quiz-uploads/") || pathname.includes("..")) {
          throw new Error("Invalid upload path.");
        }
        return {
          allowedContentTypes: ALLOWED_TYPES,
          maximumSizeInBytes: MAX_FILE_BYTES,
          addRandomSuffix: false,
        };
      },
      onUploadCompleted: async () => {
        // The quiz endpoint reads and deletes uploaded files after processing.
      },
    });
    return res.status(200).json(jsonResponse);
  } catch (error) {
    console.error("Blob upload authorization failed:", error);
    return send(res, 400, {
      error: error?.message || "Could not authorize this upload. Please try again.",
    });
  }
}
