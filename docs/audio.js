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
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 8;
      limiter.ratio.value = 5;
      master.connect(limiter).connect(ctx.destination);
      preloadCrowd();

    }
    master.gain.value = 0.88;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    syncAtmosphere();
  }
  if (first && voice && current)
    speak(current.text, current.clip, current.role);
}
for (const e of ["pointerdown", "keydown"])
  document.addEventListener(e, unlock, { capture: true, passive: true });
const speechButton = $("briefVoice");
const crowdVoices = ["bf_emma", "bm_fable", "bm_george", "af_sarah", "bm_fable", "bf_emma", "bm_fable", "af_sarah"];
let synthesizer, objectURL;

function voiceWorker() {
  return synthesizer ??= new Worker(new URL("./voice-worker.js", import.meta.url), {type:"module"});
}
export function warmPlayerVoice() {
  if (!voice || document.hidden) return;
  try { voiceWorker().postMessage({warmup:true}); } catch {}
}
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
      voiceWorker();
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
  } else if (master) { master.gain.value = 0; syncAtmosphere(); }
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
  delay = 0,
) {
  if (!ctx || !sound || document.hidden) return;
  notes.forEach((frequency, i) => {
    const at = ctx.currentTime + delay + i * step,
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
function noise(freq, end, duration, volume, delay = 0, pan = 0) {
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
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    g.connect(stereo).connect(master);
  } else g.connect(master);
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
// Stereo walla is mixed from fragments of the game's own cast recordings.
const samples = new Map();
let gallery, galleryGain, pulseTimer;
function preloadCrowd() {
  for (const name of ["gallery", "intake", "counter", "double", "jackpot"]) {
    fetch(new URL("./assets/sfx-" + name + ".mp3", import.meta.url))
      .then(response => {
        if (!response.ok) throw Error("Sample unavailable");
        return response.arrayBuffer();
      })
      .then(bytes => ctx.decodeAudioData(bytes))
      .then(buffer => {
        samples.set(name, buffer);
        if (name === "gallery") syncGallery();
      })
      .catch(() => {}); // Procedural cues also work while samples load.
  }
}
function playSample(name, volume, rate = 1) {
  const buffer = samples.get(name);
  if (!buffer || !ctx || !sound || document.hidden) return false;
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.value = volume;
  source.connect(gain).connect(master);
  source.start();
  return true;
}
function syncGallery() {
  const audible = sound && !document.hidden && (space === "hall" || space === "lobby");
  if (!audible) {
    if (gallery) { gallery.stop(); gallery = null; }
    clearTimeout(pulseTimer); pulseTimer = null;
    return;
  }
  if (!gallery && samples.has("gallery")) {
    gallery = ctx.createBufferSource(); gallery.buffer = samples.get("gallery");
    gallery.loop = true;
    galleryGain = ctx.createGain(); galleryGain.gain.value = 0;
    gallery.connect(galleryGain).connect(master);
    gallery.start(0, Math.random() * gallery.buffer.duration);
  }
  if (gallery) {
    const speaking = !player.paused;
    const level = speaking ? 0.075 : space === "lobby" ? 0.32 : 0.42;
    galleryGain.gain.setTargetAtTime(level, ctx.currentTime, speaking ? 0.10 : 0.40);
  }
  if (!pulseTimer && ctx && space === "hall") pulseTimer = setTimeout(tensionBeat, 1700);
}
function tensionBeat() {
  pulseTimer = null;
  if (!ctx || !sound || document.hidden || space !== "hall") return;
  if (player.paused && document.body.dataset.shot === "heckler") {
    // Two low drum strokes leave a pocket of silence for the player's answer.
    tone([110], 0.18, 0, "triangle", 0.18);
    tone([82.4], 0.15, 0, "sine", 0.28, 0.22);
    noise(520, 130, 0.09, 0.18, 0.22);
  }
  pulseTimer = setTimeout(tensionBeat, 2550);
}
// A single air bed crossfades between the open street and the enclosed hall.
let space = "", air, airFilter, airGain, detailTimer;
function mixAir() {
  syncGallery();
  if (!air) return;
  const level = space === "street" ? 0.075 : 0.042;
  airGain.gain.setTargetAtTime(player.paused ? level : level * 0.28, ctx.currentTime, 0.16);
}
player.addEventListener("playing", mixAir);
player.addEventListener("pause", mixAir);
player.addEventListener("ended", mixAir);
function detail() {
  detailTimer = null;
  if (!air) return;
  if (player.paused) {
    const pan = Math.random() * 1.4 - 0.7;
    if (space === "street") {
      // A pair of footsteps crossing just outside the conversation.
      noise(340, 125, 0.13, 0.10, 0, pan);
      noise(420, 155, 0.11, 0.07, 0.36, pan * 0.55);
    } else {
      noise(1900, 720, 0.23, 0.055, 0, pan);
      noise(510, 310, 0.15, 0.065, 0.24, pan);
    }
  }
  detailTimer = setTimeout(detail, 4400 + Math.random() * 3400);
}
function syncAtmosphere() {
  syncGallery();
  if (!ctx || !sound || !space || document.hidden) {
    clearTimeout(detailTimer);
    if (air) { air.stop(); air.disconnect(); airFilter.disconnect(); airGain.disconnect(); air = null; }
    return;
  }
  if (air) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < samples.length; i++) {
    last = 0.95 * last + (Math.random() - 0.5) * 0.15;
    samples[i] = last;
  }
  air = ctx.createBufferSource(); air.buffer = buffer; air.loop = true;
  airFilter = ctx.createBiquadFilter(); airFilter.type = "lowpass";
  airFilter.frequency.value = space === "street" ? 1450 : 620;
  airGain = ctx.createGain(); airGain.gain.value = 0;
  air.connect(airFilter).connect(airGain).connect(master);
  air.start(); mixAir();
  detailTimer = setTimeout(detail, 2300);
}
export function ambience(next) {
  space = next;
  syncAtmosphere();
  if (air) {
    airFilter.frequency.setTargetAtTime(space === "street" ? 1450 : 620, ctx.currentTime, 0.25);
    mixAir();
  }
}
export function reward(points, streak) {
  const tier = points >= 35 ? 2 : points >= 20 ? 1 : 0;
  const lift = 2 ** (Math.min(5, Math.max(0, streak - 1)) / 12);
  if (playSample(["counter", "double", "jackpot"][tier], [0.64, 0.73, 0.83][tier], lift)) return;
  const ticks = [[0.06], [0.06, 0.13, 0.23], [0.06, 0.10, 0.15, 0.22, 0.31, 0.44]][tier];
  for (const [i, at] of ticks.entries()) {
    noise(2450, 1150, 0.035, 0.12, at);
    tone([(700 + 48 * i) * lift], 0.052, 0, "triangle", 0.055, at);
  }
  const land = ticks.at(-1) + 0.13;
  const chord = [[392, 587], [392, 494, 784], [392, 494, 587, 988]][tier];
  tone(chord.map(n => n * lift), 0.072, 0.037, "triangle", 0.34, land);
  if (tier === 2) {
    tone([1568, 1976], 0.038, 0.095, "sine", 0.46, land + 0.13);
    for (let i = 0; i < 8; i++) noise(1250, 580, 0.075, 0.16, land + i * 0.068, (i % 2 ? 1 : -1) * 0.58);
  }
}
export function fx(kind) {
  if (kind === "letter") {
    if (performance.now() - lastTick < 54) return;
    lastTick = performance.now();
    tone([510 + Math.random() * 140], 0.017, 0, "triangle", 0.026);
  }
  if (kind === "bench") {
    const pan = document.body.dataset.actorSide === "right" ? 0.6 : -0.6;
    noise(400, 155, 0.36, 0.23, 0, pan);
    noise(1300, 640, 0.14, 0.13, 0.12, pan);
  }
  if (kind === "paper") {
    noise(1700, 3200, 0.10, 0.15);
    noise(2900, 1050, 0.15, 0.12, 0.07);
  }
  if (kind === "tallyEnd") {
    noise(780, 160, 0.095, 0.28);
    tone([784, 1175], 0.16, 0.04, "sine", 0.32);
  }
  if (kind === "key") noise(1900, 650, 0.042, 0.13);
  if (kind === "button") tone([440, 620], 0.095, 0.035, "triangle", 0.09);
  if (kind === "send") {
    tone([165, 110], 0.24, 0.035, "triangle", 0.15);
    noise(3100, 800, 0.08, 0.42);
    noise(320, 1800, 0.2, 0.21);
    tone([147, 294], 0.09, 0.04);
  }
  if (kind === "gasp") {
    if (playSample("intake", 0.47, 0.94 + Math.random() * 0.13)) return;
    noise(420, 1750, 0.38, 0.29);
    noise(800, 2400, 0.32, 0.17, 0.09);
  }
  if (kind === "miss") {
    playSample("intake", 0.30, 0.80);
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
  syncAtmosphere();
});
