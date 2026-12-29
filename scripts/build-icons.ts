// Turns the app icon SVGs in design/resources/assets/logo into the files the app uses.
// Run it again after the design changes: bun run icons
import { cpSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Resvg } from "@resvg/resvg-js";
import { $ } from "bun";

const root = join(import.meta.dir, "..");
const logo = join(root, "design/resources/assets/logo");
const icons = join(root, "desktop/icons");

/** 16 and 32px have drawings of their own; everything larger uses the main one. */
const drawing = (name: string, px: number) => join(logo, `${name}${px <= 16 ? "-16" : px <= 32 ? "-32" : ""}.svg`);

async function build(name: string, out: string) {
  const work = mkdtempSync(join(tmpdir(), "flowade-icons-"));
  const png = async (px: number) => {
    const file = join(work, `${px}x${px}.png`);
    const svg = await Bun.file(drawing(name, px)).text();
    await Bun.write(file, new Resvg(svg, { fitTo: { mode: "width", value: px } }).render().asPng());
    return file;
  };
  mkdirSync(out, { recursive: true });

  if (process.platform === "darwin") {
    const set = join(work, "icon.iconset");
    mkdirSync(set);
    for (const pt of [16, 32, 128, 256, 512]) {
      cpSync(await png(pt), join(set, `icon_${pt}x${pt}.png`));
      cpSync(await png(pt * 2), join(set, `icon_${pt}x${pt}@2x.png`));
    }
    await $`iconutil -c icns ${set} -o ${join(out, "icon.icns")}`;
  } else console.warn("icon.icns needs macOS, so it was left as it is");

  await Bun.write(join(out, "icon.ico"), await ico(await Promise.all([32, 16, 24, 48, 64, 256].map(png))));
  cpSync(await png(512), join(out, "icon.png"));
  rmSync(work, { recursive: true, force: true });
  console.log(`Wrote ${out}`);
}

/** An .ico is a small directory followed by the PNGs themselves. */
async function ico(files: string[]): Promise<Buffer> {
  const images = await Promise.all(files.map(async (file) => Buffer.from(await Bun.file(file).arrayBuffer())));
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach((image, i) => {
    const at = 6 + 16 * i;
    head[at] = image.readUInt32BE(16) % 256; // The PNG's own width and height; 256 is written as 0.
    head[at + 1] = image.readUInt32BE(20) % 256;
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(image.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += image.length;
  });
  return Buffer.concat([head, ...images]);
}

await build("app-icon", icons);
await build("app-icon-dev", join(icons, "dev"));
