// One repeating 8-bit shelf tile. The slow drift and the quicker floor change
// move the same pattern, so a descent never cuts to another room.
const canvas = document.querySelector("#world");
const context = canvas.getContext("2d", { alpha: false });
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const tile = document.createElement("canvas");
tile.width = 128;
tile.height = 68;
const ink = tile.getContext("2d");
function rect(x, y, width, height, color) {
  ink.fillStyle = color;
  ink.fillRect(x, y, width, height);
}
const paper = ["#554638", "#655142", "#4b5344", "#53413b", "#41483e", "#594c41"];
rect(0, 0, 128, 68, "#2c221f");
for (let row = 0; row < 2; row++) {
  const y = row * 34;
  for (let bay = 0; bay < 2; bay++) {
    const x = bay * 64;
    rect(x, y, 3, 34, "#49372b");
    rect(x + 3, y, 1, 34, "#201d19");
    rect(x + 5, y + 2, 57, 2, "#241e1b");
    for (let n = 0; n < 8; n++) {
      const height = 12 + ((n * 7 + bay * 5 + row * 4) % 12);
      const left = x + 7 + n * 6 + (n > 4 ? 3 : 0);
      const top = y + 28 - height;
      rect(left, top, 5, height, paper[(n + row * 3 + bay) % paper.length]);
      rect(left + 1, top + 3, 3, 1, "#847052");
      rect(left + 4, top + 1, 1, height - 1, "#352c26");
      if (n % 3 === 0) rect(left + 1, top + height - 4, 2, 1, "#917956");
    }
    // A warm front edge separates the shelves at low resolution.
    rect(x, y + 28, 64, 2, "#77583d");
    rect(x, y + 30, 64, 3, "#523d2e");
    rect(x, y + 33, 64, 1, "#201c19");
    rect(x + 1, y + 28, 1, 1, "#ab8659");
  }
}
const shelves = context.createPattern(tile, "repeat");
let offset = 0, last = 0, floor = 0, impulse = 0, frame = 0, painted = -1;
function paint() {
  const pixel = Math.floor(offset) % tile.height;
  if (pixel === painted) return;
  painted = pixel;
  context.setTransform(1, 0, 0, 1, 0, -pixel);
  context.fillStyle = shelves;
  context.fillRect(0, pixel, canvas.width, canvas.height);
}
function tick(time) {
  const dt = last ? Math.min((time-last)/1000, .08) : 0;
  last = time;
  const travel = impulse * (1 - Math.exp(-5 * dt));
  offset = (offset + 1.6 * dt + travel) % tile.height;
  impulse -= travel;
  paint();
  frame = requestAnimationFrame(tick);
}
function sync() {
  cancelAnimationFrame(frame);
  last = 0;
  paint();
  if (!reduced.matches && !document.hidden) frame = requestAnimationFrame(tick);
}
function resize() {
  const pitch = Math.max(3, Math.round(Math.max(innerWidth / 240, innerHeight / 155)));
  canvas.width = Math.ceil(innerWidth / pitch);
  canvas.height = Math.ceil(innerHeight / pitch);
  painted = -1;
  paint();
}
export function visit(next, animate = true) {
  if (floor === next) return;
  floor = next;
  impulse = animate && !reduced.matches ? 34 : 0;
}
addEventListener("resize", resize);
reduced.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
resize();
sync();
