import fs from "node:fs/promises";
import sharp from "sharp";
const assets = [
  [
    "hero",
    "https://images.pexels.com/photos/32877675/pexels-photo-32877675.jpeg?w=1800",
  ],
  [
    "maker",
    "https://images.pexels.com/photos/6611455/pexels-photo-6611455.jpeg?w=1400",
  ],
  [
    "vase",
    "https://images.unsplash.com/photo-1572982758354-c097406beae5?w=1200",
  ],
  [
    "painting",
    "https://images.pexels.com/photos/16776450/pexels-photo-16776450.jpeg?w=1400",
  ],
  [
    "clay",
    "https://images.pexels.com/photos/4706139/pexels-photo-4706139.jpeg?w=1200",
  ],
  [
    "workshop",
    "https://images.pexels.com/photos/36713995/pexels-photo-36713995.jpeg?w=1400",
  ],
];
await fs.mkdir("public/images", { recursive: true });
assets.push(
  [
    "cup",
    "https://images.pexels.com/photos/7668391/pexels-photo-7668391.jpeg?w=1200",
  ],
  [
    "bowls",
    "https://images.pexels.com/photos/8904068/pexels-photo-8904068.jpeg?w=1200",
  ],
  [
    "tableware",
    "https://images.pexels.com/photos/7674560/pexels-photo-7674560.jpeg?w=1200",
  ],
);
for (const [name, url] of assets) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  await sharp(Buffer.from(await r.arrayBuffer()))
    .rotate()
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(`public/images/${name}.webp`);
  console.log(`Saved ${name}`);
}
