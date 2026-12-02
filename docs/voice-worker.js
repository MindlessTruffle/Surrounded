let model;
let pending;
let busy = false;

self.onmessage = async ({ data }) => {
  pending = data;
  if (busy) return;
  busy = true;
  while (pending) {
    const { token, text, voice } = pending;
    pending = null;
    try {
      if (!model) {
        const { KokoroTTS } = await import("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js");
        model = await KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", { dtype: "q8", device: "wasm" });
      }
      if (pending || !text) continue;
      const audio = await model.generate(text, { voice });
      self.postMessage({ token, blob: audio.toBlob() });
    } catch {
      self.postMessage({ token });
    }
  }
  busy = false;
};
