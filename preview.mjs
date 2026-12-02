import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
const port = Number(process.argv[2] || 8948);
const types = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  png: "image/png",
  ttf: "font/ttf",
  mp3: "audio/mpeg",
};
const assets = new Map();
for (const dir of ["", "assets/", "cast/", "speech/"]) {
  for (const item of await readdir(new URL("./docs/" + dir, import.meta.url), {
    withFileTypes: true,
  })) {
    const type = types[item.name.split(".").pop()];
    if (item.isFile() && type) assets.set(dir + item.name, type);
  }
}
const secret = process.env.OPENROUTER_API_KEY;
createServer(async (req, res) => {
  const requested = req.url.split("?")[0].slice(1);
  const path =
    requested === "cast/" ? "cast/index.html" : requested || "index.html";
  if (
    req.headers.host !== "127.0.0.1:" + port &&
    req.headers.host !== "localhost:" + port
  ) {
    res.writeHead(403).end();
    return;
  }
  if (path === "api/status") {
    res
      .writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      })
      .end(JSON.stringify({ connected: !!secret }));
    return;
  }
  if (path === "api/debate") {
    if (
      req.method !== "POST" ||
      req.headers.origin !== "http://" + req.headers.host
    ) {
      res.writeHead(403).end();
      return;
    }
    if (!secret) {
      res.writeHead(401).end();
      return;
    }
    try {
      let raw = Buffer.alloc(0);
      for await (const chunk of req) {
        if (raw.length + chunk.length > 32000) {
          res.writeHead(413).end();
          return;
        }
        raw = Buffer.concat([raw, chunk]);
      }
      const { messages } = JSON.parse(raw);
      if (
        !Array.isArray(messages) ||
        messages.length !== 2 ||
        messages.some((x) => typeof x?.content !== "string")
      ) {
        res.writeHead(400).end();
        return;
      }
      const reply = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: {
            Authorization: "Bearer " + secret,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "openrouter/free",
            messages,
            max_tokens: 1800,
            response_format: { type: "json_object" },
          }),
          signal: AbortSignal.timeout(60000),
        },
      );
      res
        .writeHead(reply.status, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        })
        .end(reply.ok ? await reply.text() : "{}");
    } catch {
      res.writeHead(502).end("{}");
    }
    return;
  }
  if (/^speech\/(?:brief|[0-7]-(?:[qa][0-6]|w[01]|end))\.mp3$/.test(path))
    assets.set(path, "audio/mpeg");
  if (!assets.has(path)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const data = await readFile(new URL("./docs/" + path, import.meta.url));
    res
      .writeHead(200, {
        "Content-Type": assets.get(path),
        "Cache-Control": "no-cache",
      })
      .end(data);
  } catch {
    res.writeHead(500).end("Could not read game file.");
  }
})
  .on("error", (error) => {
    console.error(error.message);
    process.exit(1);
  })
  .listen(port, "127.0.0.1", () =>
    console.log("Surrounded: http://127.0.0.1:" + port + "/"),
  );
