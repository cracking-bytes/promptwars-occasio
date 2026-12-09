// Pre-resizes team photos to 360x360 WebP (served statically; no runtime image optimisation needed).
import sharp from "sharp";

const jobs = [
  ["imgs/bytes.jpeg", "public/team/bhavika.webp", "attention"],
  ["imgs/claude.webp", "public/team/claude.webp", "attention"],
  ["imgs/gpt.webp", "public/team/chatgpt.webp", "attention"],
  ["imgs/muse.webp", "public/team/muse.webp", "north"],
];
for (const [src, out, pos] of jobs) {
  const info = await sharp(src).resize(360, 360, { fit: "cover", position: pos }).webp({ quality: 82 }).toFile(out);
  console.log(out, info.size, "bytes");
}
