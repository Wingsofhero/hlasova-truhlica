const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 4173;
const root = __dirname;
const dataDir = process.env.DATA_DIR || path.join(root, "data");
const uploadDir = path.join(dataDir, "uploads");
const dbFile = path.join(dataDir, "submissions.json");

fs.mkdirSync(uploadDir, { recursive: true });
if (!fs.existsSync(dbFile)) fs.writeFileSync(dbFile, "[]\n", "utf8");

const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8"
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => {
      body += chunk;
      if (body.length > 20 * 1024 * 1024) {
        reject(new Error("Request too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
  });
}

function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(typeof body === "string" ? body : JSON.stringify(body));
}

function safeStaticPath(urlPath) {
  const clean = urlPath === "/" ? "/index.html" : decodeURIComponent(urlPath);
  const resolved = path.normalize(path.join(root, clean));
  return resolved.startsWith(root) ? resolved : null;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === "GET" && url.pathname === "/health") {
      send(res, 200, { ok: true, service: "voice-chest" });
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/deposits") {
      const payload = await readJsonBody(req);
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();
      const audioBase64 = String(payload.audioBase64 || "");
      let audioFile = null;

      if (audioBase64) {
        const match = audioBase64.match(/^data:([^;]+);base64,(.+)$/);
        if (match) {
          const ext = match[1].includes("webm") ? ".webm" : ".audio";
          audioFile = `uploads/${id}${ext}`;
          fs.writeFileSync(path.join(dataDir, audioFile), Buffer.from(match[2], "base64"));
        }
      }

      const records = JSON.parse(fs.readFileSync(dbFile, "utf8"));
      const user = payload.user && typeof payload.user === "object" ? payload.user : {};
      const record = {
        id,
        createdAt,
        transcript: String(payload.transcript || "").trim(),
        durationSeconds: Number(payload.durationSeconds || 0),
        userLabel: String(payload.userLabel || "anonym").slice(0, 80),
        user: {
          name: String(user.name || payload.userLabel || "anonym").slice(0, 120),
          email: String(user.email || "").slice(0, 160),
          provider: String(user.provider || "test").slice(0, 40),
          subject: String(user.subject || "").slice(0, 160)
        },
        audioFile
      };
      records.unshift(record);
      fs.writeFileSync(dbFile, JSON.stringify(records, null, 2), "utf8");
      send(res, 201, { ok: true, record });
      return;
    }

    if (req.method === "GET" && url.pathname === "/api/deposits") {
      const records = JSON.parse(fs.readFileSync(dbFile, "utf8"));
      send(res, 200, { records });
      return;
    }

    if (req.method === "GET" && url.pathname.startsWith("/data/uploads/")) {
      const file = safeStaticPath(url.pathname);
      if (file && fs.existsSync(file)) {
        res.writeHead(200, { "Content-Type": "audio/webm", "Cache-Control": "no-store" });
        fs.createReadStream(file).pipe(res);
        return;
      }
    }

    if (req.method === "GET") {
      const file = safeStaticPath(url.pathname);
      if (file && fs.existsSync(file) && fs.statSync(file).isFile()) {
        res.writeHead(200, { "Content-Type": mime[path.extname(file)] || "application/octet-stream" });
        fs.createReadStream(file).pipe(res);
        return;
      }
    }

    send(res, 404, { error: "Not found" });
  } catch (error) {
    send(res, 500, { error: error.message });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Voice Chest is running at http://localhost:${PORT}`);
});
