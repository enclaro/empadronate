const sstep = (t, a, b) => ease(clip((t - a) / (b - a)));
const canvas = document.querySelector("canvas"),
  ctx = canvas.getContext("2d", { alpha: false }),
  W = 1200,
  H = 675;
const clip = (n) => Math.max(0, Math.min(1, n)),
  ease = (n) => n * n * (3 - 2 * n),
  tau = 2 * Math.PI;
const images = {};
let draw;
const c = ctx,
  paper = "#fbfaf6";
async function start() {
  const sources = { poster: "./sol-2027.jpg", map: "./globe.jpg" };
  await Promise.all(
    Object.entries(sources).map(async ([k, u]) => {
      const img = new Image();
      img.src = u;
      await img.decode();
      images[k] = img;
    }),
  );
  draw = globe;
}
function frame(t) {
  c.save();
  c.imageSmoothingQuality = "high";
  c.fillStyle = paper;
  c.fillRect(0, 0, 1200, 630);
  draw(t);
  c.restore();
  return canvas.toDataURL("image/jpeg", 0.967);
}
function globe(t) {
  const a = tau * t;
  c.drawImage(images.poster, 0, 0, 540, 630, 0, 0, 540, 630);
  c.save();
  c.translate(526.4, 20.8);
  c.scale(0.913, 0.913);
  c.drawImage(images.map, 0, 0);
  const paths = [
    "M213 210C306 197 368 372 364 529",
    "M604 152C491 110 403 279 364 529",
    "M334 184Q449 228 364 529",
    "M562 183Q406 259 364 529",
    "M466 415Q409 428 364 529",
  ];
  paths.forEach((d, i) => {
    const p = document.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", d);
    const L = p.getTotalLength();
    const u = (t + 0.09 - 0.085 * i + 1) % 1,
      k = sstep(u, 0, 0.4),
      z = sstep(u, 0.66, 0.94),
      h = p.getPointAtLength(L * k),
      dot = p.getPointAtLength(0);
    c.save();
    c.strokeStyle = "#1474b4";
    c.lineCap = "round";
    c.lineWidth = 3.3;
    c.globalAlpha = 0.9 * (1 - z);
    c.setLineDash([k * L, 2 * L]);
    c.stroke(new Path2D(d));
    c.restore();
    function point(pt, r, color) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(pt.x, pt.y, r, 0, tau);
      c.fill();
    }
    point(dot, 5.2, "#0d5a93");
    if (u < 0.4) {
      point(h, 10, "#fffdf4");
      point(h, 7.5, "#eba820");
    }
  });
  const u = (t + 0.68) % 1;
  if (u < 0.46) {
    c.globalAlpha = 1 - sstep(u, 0.25, 0.46);
    c.strokeStyle = "#134f86";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(364, 529, 10 + 85 * u, 0, tau);
    c.stroke();
  }
  c.fillStyle = "#ffc039";
  c.strokeStyle = "#133c60";
  c.lineWidth = 2.5;
  c.beginPath();
  c.arc(364, 529, 7 + 3 * Math.sin(a) ** 2, 0, tau);
  c.fill();
  c.stroke();
  c.restore();
}
