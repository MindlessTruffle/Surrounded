const $ = (id) => document.getElementById(id);
const saved = (k) => {
  try {
    return localStorage.getItem("surrounded." + k) !== "off";
  } catch {
    return true;
  }
};
let sound = saved("effects"),
  voice = saved("voice"),
  ctx,
  master,
  unlocked = false,
  current = null,
  lastTick = 0,
  version = 0;
const player = new Audio();
function remember(k, v) {
  try {
    localStorage.setItem("surrounded." + k, v ? "on" : "off");
  } catch {}
}
function unlock() {
  const first = !unlocked;
  unlocked = true;
  if (sound && window.AudioContext) {
    ctx ??= new AudioContext();
    if (!master) {
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    master.gain.value = 0.52;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
  }
  if (first && voice && current)
    speak(current.text, current.clip, current.role);
}
for (const e of ["pointerdown", "keydown"])
  document.addEventListener(e, unlock, { capture: true, passive: true });
const speechButton = $("briefVoice");
const crowdVoices = ["bf_emma", "bm_fable", "bm_george", "af_sarah", "bm_fable", "bf_emma", "bm_fable", "af_sarah"];
let synthesizer, objectURL;

function speechControl(visible) {
  if (visible) {
    const host = document.querySelector("dialog[open]#whisper, dialog[open]#recap") || document.body;
    if (speechButton.parentElement !== host) host.append(speechButton);
  }
  speechButton.hidden = !visible;
  speechButton.textContent = voice ? "Mute voices" : "Unmute voices";
  speechButton.setAttribute("aria-pressed", String(!voice));
}
export function stopVoice() {
  version++;
  player.onerror = player.onended = null;
  player.pause();
  if (objectURL) { URL.revokeObjectURL(objectURL); objectURL = null; }
  current = null;
  speechControl(false);
}
export function speak(text, clip, role = "crowd0") {
  stopVoice();
  if (!text) return;
  current = { text, clip, role };
  speechControl(true);
  if (!voice || !unlocked || document.hidden) return;
  const token = version;
  player.volume = 0.85;
  player.onended = () => { if (version === token) stopVoice(); };
  function generate() {
    if (token !== version) return;
    player.onerror = null;
    const preset = role === "brief" ? "bm_george" : role === "debater" ? "am_adam" : crowdVoices[Number(role.slice(5))];
    if (!preset) { stopVoice(); return; }
    try {
      synthesizer ??= new Worker(new URL("./voice-worker.js", import.meta.url), {type:"module"});
      synthesizer.onmessage = ({data}) => {
        if (data.token !== version) return;
        if (!data.blob) { stopVoice(); return; }
        objectURL = URL.createObjectURL(data.blob);
        player.src = objectURL;
        player.play().catch(() => { if (token === version) stopVoice(); });
      };
      synthesizer.onerror = () => { synthesizer.terminate(); synthesizer = null; if (version === token) stopVoice(); };
      synthesizer.postMessage({token,text,voice:preset});
    } catch { stopVoice(); }
  }
  if (!clip) { generate(); return; }
  player.src = "speech/" + clip + ".mp3";
  player.onerror = generate;
  player.play().catch((error) => {
    if (error.name !== "AbortError" && player.onerror === generate) generate();
  });
}
function controls() {
  for (const [id, on, label] of [
    ["sound", sound, "Effects"],
    ["voiceToggle", voice, "Voices"],
  ]) {
    const b = $(id);
    b.textContent = label + (on ? " on" : " off");
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute(
      "aria-label",
      "Turn " + label.toLowerCase() + (on ? " off" : " on"),
    );
  }
}
$("sound").onclick = () => {
  sound = !sound;
  remember("effects", sound);
  if (sound) {
    unlock();
    fx("button");
  } else if (master) master.gain.value = 0;
  controls();
};
function toggleVoice() {
  voice = !voice;
  remember("voice", voice);
  const line = current;
  stopVoice();
  if (line) speak(line.text, line.clip, line.role);
  controls();
}
$("voiceToggle").onclick = $("briefVoice").onclick = toggleVoice;
controls();
export function tone(
  notes,
  volume = 0.065,
  step = 0.095,
  wave = "triangle",
  length = 0.29,
) {
  if (!ctx || !sound || document.hidden) return;
  notes.forEach((frequency, i) => {
    const at = ctx.currentTime + i * step,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = wave;
    o.frequency.value = frequency;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(g);
    g.connect(master);
    o.start(at);
    o.stop(at + length + 0.02);
  });
}
function noise(freq, end, duration, volume, delay = 0) {
  if (!ctx || !sound || document.hidden) return;
  const at = ctx.currentTime + delay,
    b = ctx.createBuffer(
      1,
      Math.ceil(duration * ctx.sampleRate),
      ctx.sampleRate,
    ),
    a = b.getChannelData(0);
  for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain();
  src.buffer = b;
  f.type = "bandpass";
  f.Q.value = 1.4;
  f.frequency.setValueAtTime(freq, at);
  f.frequency.exponentialRampToValueAtTime(end, at + duration);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(
    volume,
    at + Math.min(0.055, duration / 4),
  );
  g.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(at);
}
function murmur() {
  if (!ctx || !sound || document.hidden) return;
  // A few overlapping vowel sounds suggest conversation without competing with a line.
  for (let i = 0; i < 5; i++) {
    const at = ctx.currentTime + i * 0.075,
      osc = ctx.createOscillator(),
      vowel = ctx.createBiquadFilter(),
      level = ctx.createGain();
    const pitch = 105 + Math.random() * 94;
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(pitch, at);
    osc.frequency.linearRampToValueAtTime(
      pitch * (0.9 + Math.random() * 0.2),
      at + 0.33,
    );
    vowel.type = "bandpass";
    vowel.Q.value = 2.8;
    vowel.frequency.setValueAtTime(390 + Math.random() * 110, at);
    vowel.frequency.linearRampToValueAtTime(
      590 + Math.random() * 200,
      at + 0.23,
    );
    level.gain.setValueAtTime(0.0001, at);
    level.gain.exponentialRampToValueAtTime(0.035, at + 0.065);
    level.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
    osc.connect(vowel);
    vowel.connect(level);
    level.connect(master);
    osc.start(at);
    osc.stop(at + 0.43);
  }
}
export function fx(kind) {
  if (kind === "letter") {
    if (performance.now() - lastTick < 54) return;
    lastTick = performance.now();
    tone([510 + Math.random() * 140], 0.017, 0, "triangle", 0.026);
  }
  if (kind === "key") noise(1900, 650, 0.042, 0.13);
  if (kind === "button") tone([440, 620], 0.045, 0.035, "triangle", 0.09);
  if (kind === "send") {
    noise(320, 1800, 0.2, 0.21);
    tone([147, 294], 0.09, 0.04);
  }
  if (kind === "gasp") {
    noise(420, 1750, 0.38, 0.29);
    noise(800, 2400, 0.32, 0.17, 0.09);
  }
  if (kind === "miss") {
    noise(1200, 260, 0.24, 0.18);
    tone([196, 147], 0.07, 0.08, "sawtooth", 0.16);
  }
  if (kind === "room") {
    for (let i = 0; i < 5; i++)
      noise(160 + 60 * i, 400 + 80 * i, 0.4, 0.15, i * 0.095);
    murmur();
  }
  if (kind === "win") {
    fx("gasp");
    tone([392, 494, 587, 784, 988], 0.09, 0.12);
  }
}
document.addEventListener("click", (e) => {
  if (e.target.closest("button,summary,[role=option]")) fx("button");
});
document.addEventListener("input", (e) => {
  if (e.target.matches("input:not([type=password]),textarea")) fx("key");
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopVoice();
});
