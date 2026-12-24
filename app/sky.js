// The light behind the glass in setup. One number, the height, moves it from
// deep night colors at 0, through vivid ones, to soft daylight at 1.
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
// The base color, then one color for each light below.
const light = [
  ["#070917", "#1c4fd8", "#6a2fd6", "#0b8fb8", "#b02c8c"],
  ["#0b1030", "#2468f0", "#7c3df0", "#12a5cc", "#d0428f"],
  ["#eef1ff", "#a9ccff", "#d3bdff", "#aef0ff", "#ffc9e4"],
].map((row) => row.map(hex));
// Where each light rests, how big it is, how far and how fast it drifts.
const lights = [
  [150, 110, 380, 70, 9000],
  [590, 150, 360, 80, 11000],
  [600, 520, 340, 90, 13000],
  [120, 540, 330, 60, 10000],
];
class Sky {
  constructor(canvas) {
    this.canvas = canvas;
    this.height = this.target = 0;
    this.still = matchMedia("(prefers-reduced-motion: reduce)");
    this.last = 0;
    document.addEventListener("visibilitychange", () => this.run());
  }
  climb(to) {
    this.from = this.height;
    this.target = to;
    this.began = performance.now();
    this.run();
  }
  run() {
    if (this.frame || document.hidden) return;
    const step = (time) => {
      this.frame = null;
      if (document.hidden) return;
      // 30 frames a second is enough for slow light.
      if (time - this.last > 30) {
        this.last = time;
        const t = this.still.matches
          ? 1
          : Math.min(1, (time - (this.began ?? 0)) / 1400);
        const ease = 1 - (1 - t) ** 3;
        this.height =
          (this.from ?? 0) + (this.target - (this.from ?? 0)) * ease;
        this.draw(this.still.matches ? 52000 : time);
        if (this.still.matches) return;
      }
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  draw(time) {
    const { canvas, height: up } = this;
    const ratio = Math.min(2, devicePixelRatio) || 1;
    const width = Math.round(720 * ratio);
    if (canvas.width !== width) {
      canvas.width = width;
      canvas.height = Math.round(596 * ratio);
    }
    const c = canvas.getContext("2d");
    const half = up < 0.8 ? 0 : 1;
    const t = half ? (up - 0.8) / 0.2 : up / 0.8;
    const [base, ...colors] = light[half].map((color, i) =>
      mix(color, light[half + 1][i], t),
    );
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.fillStyle = css(base);
    c.fillRect(0, 0, 720, 600);
    for (const [i, [left, top, size, far, pace]] of lights.entries()) {
      const x = left + Math.sin(time / pace + i * 2) * far;
      const y = top + Math.cos(time / (pace * 1.3) + i) * far - up * 40;
      const g = c.createRadialGradient(x, y, 0, x, y, size);
      g.addColorStop(0, css(colors[i], 0.85));
      g.addColorStop(0.45, css(colors[i], 0.4));
      g.addColorStop(1, css(colors[i], 0));
      c.fillStyle = g;
      c.fillRect(0, 0, 720, 600);
    }
  }
}
