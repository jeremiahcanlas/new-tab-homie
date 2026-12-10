// Fails the build when the first-load JavaScript is too big or is development React.
import { readdirSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const MAX_GZIP_BYTES = 90_000;
const DEVELOPMENT_REACT_MARKER = "Download the React DevTools";
const DEV_PANEL_MARKER = "dev-panel";

const html = readFileSync("dist/index.html", "utf8");
const firstLoadFiles = [
  ...html.matchAll(/<(?:script|link rel="modulepreload")[^>]*?(?:src|href)="\/?([^"]+\.js)"/g),
].map((match) => match[1]);

let totalBytes = 0;
for (const file of firstLoadFiles) {
  const code = readFileSync(`dist/${file}`);
  if (code.includes(DEVELOPMENT_REACT_MARKER)) {
    process.stderr.write(`${file} contains development React.\n`);
    process.exitCode = 1;
  }
  totalBytes += gzipSync(code).length;
}

for (const file of readdirSync("dist/assets")) {
  if (readFileSync(`dist/assets/${file}`).includes(DEV_PANEL_MARKER)) {
    process.stderr.write(`${file} contains the development preview panel.\n`);
    process.exitCode = 1;
  }
}

if (firstLoadFiles.length === 0 || totalBytes > MAX_GZIP_BYTES) {
  process.stderr.write(`First-load JavaScript check failed.\n`);
  process.exitCode = 1;
}
process.stdout.write(`First-load JavaScript: ${totalBytes} bytes gzipped (limit ${MAX_GZIP_BYTES}).\n`);
