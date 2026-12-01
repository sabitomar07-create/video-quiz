import { del } from "@vercel/blob";

function send(res, status, body) {
  return res.status(status).setHeader("Content-Type", "application/json; charset=utf-8").send(JSON.stringify(body));
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { error: "Use POST to clean up uploaded files." });
  }

  const pathnames = Array.isArray(req.body?.pathnames) ? req.body.pathnames : [];
  const safePaths = pathnames.filter((path) =>
    typeof path === "string" &&
    path.startsWith("quiz-uploads/") &&
    !path.includes("..") &&
    path.length <= 240
  );

  if (safePaths.length) {
    try {
      await del(safePaths, { access: "private" });
    } catch (error) {
      console.error("Blob cleanup failed:", error);
      return send(res, 502, { error: "Could not clean up uploaded files." });
    }
  }

  return send(res, 200, { deleted: safePaths.length });
}
