/* ==========================================================================
   MEROS — mahalliy statik server
   Ishlatish: node tools/serve.js
   Manzil: http://127.0.0.1:5500/index.html
   Tarmoq: http://<kompyuter-IP>:5500/index.html
   ========================================================================== */
const http = require("http");
const fs = require("fs");
const os = require("os");
const path = require("path");

const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT) || 5500;
const host = process.env.HOST || "0.0.0.0";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".pdf": "application/pdf",
  ".ico": "image/x-icon"
};

http.createServer((req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);

    // Statik serverda PHP backend yo‘q: /api so‘rovlariga 404 emas, balki
    // tushunarli JSON javob qaytaramiz — frontend JSON fallback’ga o‘tadi,
    // brauzer konsolida esa tarmoq xatosi paydo bo‘lmaydi.
    if (urlPath === "/api" || urlPath === "/api/" || urlPath.startsWith("/api/")) {
      const body = JSON.stringify({
        ok: false,
        error: {
          code: "api_unavailable",
          message: "PHP backend bu statik serverda mavjud emas. Sayt JSON fayllardan foydalanadi."
        }
      });
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(body),
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*"
      });
      res.end(req.method === "HEAD" ? undefined : body);
      return;
    }

    // Faqat sayt fayllari ochiladi: baza, generator, git va yashirin
    // papkalar statik server orqali ko‘rinmaydi.
    const blockedRoots = ["/tools", "/database", "/.git", "/.vscode"];
    const firstSegment = urlPath.split("/")[1] || "";
    if (
      blockedRoots.some((prefix) => urlPath === prefix || urlPath.startsWith(prefix + "/")) ||
      firstSegment.startsWith(".") ||
      /\.(php|sql|md|log|ini)$/i.test(urlPath)
    ) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    let filePath = path.resolve(root, "." + urlPath);
    if (!filePath.startsWith(root)) {
      res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" }).end("Forbidden");
      return;
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Not found");
      return;
    }
    const stat = fs.statSync(filePath);
    res.writeHead(200, {
      "Content-Type": types[path.extname(filePath).toLowerCase()] || "application/octet-stream",
      "Content-Length": stat.size,
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*"
    });
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" }).end("Server error");
  }
}).listen(port, host, () => {
  console.log("Meros (kompyuterda): http://127.0.0.1:" + port + "/index.html");
  const nets = os.networkInterfaces();
  Object.values(nets).flat().forEach((net) => {
    if (net && net.family === "IPv4" && !net.internal) {
      console.log("Meros (tarmoqda):   http://" + net.address + ":" + port + "/index.html");
    }
  });
});
