import { grade } from "./judge.mjs";

const origin = "https://mindlesstruffle.github.io";
export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Cache-Control": "no-store",
      "Content-Type": "application/json",
      "Vary": "Origin"
    };
    const reject = status => new Response(null, {status, headers});
    if (new URL(request.url).pathname !== "/api/debate") return reject(404);
    if (request.headers.get("Origin") !== origin) return reject(403);
    if (request.method === "OPTIONS") return reject(204);
    if (request.method !== "POST") return reject(405);
    if (!request.headers.get("Content-Type")?.startsWith("application/json")) return reject(415);
    if (!env.OPENROUTER_API_KEY) return reject(503);
    if (!(await env.PER_CLIENT.limit({key:request.headers.get("CF-Connecting-IP") || "unknown"})).success) return reject(429);
    if (!(await env.SHARED.limit({key:"open-mic"})).success) return reject(429);
    const reader = request.body?.getReader();
    if (!reader) return reject(400);
    const decoder = new TextDecoder();
    let bytes = 0, text = "";
    try {
      while (true) {
        const {done,value} = await reader.read();
        if (done) break;
        bytes += value.length;
        if (bytes > 16000) { await reader.cancel(); return reject(413); }
        text += decoder.decode(value,{stream:true});
      }
      text += decoder.decode();
      const input = JSON.parse(text);
      const reply = await grade(input, env.OPENROUTER_API_KEY);
      return new Response(reply.body, {status:reply.status, headers});
    } catch (error) {
      return reject(error instanceof SyntaxError ? 400 : 502);
    }
  }
};
