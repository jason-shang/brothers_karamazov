const fs = require("node:fs");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const sourceDir = path.join(root, "public", "static", "avatars");
const outputDir = path.join(sourceDir, "cameo");
const palette = [
  [48, 31, 23],
  [78, 50, 33],
  [111, 73, 45],
  [145, 101, 64],
  [178, 134, 88],
  [207, 169, 119],
  [232, 213, 176],
];

async function bakeCameo(file) {
  const source = path.join(sourceDir, file);
  const { data, info } = await sharp(source)
    .resize(512, 512, { fit: "cover", position: "top" })
    .modulate({ saturation: 0.2, brightness: 1.04 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Buffer.alloc(512 * 512 * 4);
  for (let y = 0; y < 512; y += 1) {
    for (let x = 0; x < 512; x += 1) {
      const sourceIndex = (y * info.width + x) * info.channels;
      const targetIndex = (y * 512 + x) * 4;
      const r = data[sourceIndex];
      const g = data[sourceIndex + 1];
      const b = data[sourceIndex + 2];
      const luminance = r * 0.2126 + g * 0.7152 + b * 0.0722;
      const tone = Math.min(6, Math.max(0, Math.round((luminance / 255) * 6)));
      const etched = palette[tone];
      const hatch = (x + y * 2) % 11 < 1.35 ? 0.79 : (x * 2 - y + 1024) % 29 < 1 ? 0.9 : 1;
      const fleck = ((x * 73 + y * 151) % 997) < 3 ? 0.91 : 1;

      const dx = (x - 256) / 238;
      const dy = (y - 256) / 246;
      const angle = Math.atan2(dy, dx);
      const deckle = 1 + Math.sin(angle * 17) * 0.006 + Math.sin(angle * 31) * 0.004;
      const radius = Math.sqrt(dx * dx + dy * dy) / deckle;
      const edgeAlpha = Math.max(0, Math.min(1, (1 - radius) * 90));
      const vignette = 1 - Math.max(0, radius - 0.54) * 0.54;

      for (let channel = 0; channel < 3; channel += 1) {
        const original = channel === 0 ? r : channel === 1 ? g : b;
        const handTint = etched[channel] * 0.86 + original * 0.14;
        pixels[targetIndex + channel] = Math.max(
          0,
          Math.min(255, Math.round(handTint * hatch * fleck * vignette))
        );
      }
      pixels[targetIndex + 3] = Math.round(edgeAlpha * 255);
    }
  }

  await sharp(pixels, { raw: { width: 512, height: 512, channels: 4 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(outputDir, file));
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const files = fs.readdirSync(sourceDir).filter((file) => file.endsWith(".png"));
  await Promise.all(files.map(bakeCameo));
  console.log("Baked " + files.length + " hand-tinted woodcut cameos.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
