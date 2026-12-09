// Fails the build when the first-load JavaScript is too big or is development React.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const MAX_GZIP_BYTES = 90_000;
const DEVELOPMENT_REACT_MARKER = "Download the React DevTools";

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

if (firstLoadFiles.length === 0 || totalBytes > MAX_GZIP_BYTES) {
  process.stderr.write(`First-load JavaScript check failed.\n`);
  process.exitCode = 1;
}
process.stdout.write(`First-load JavaScript: ${totalBytes} bytes gzipped (limit ${MAX_GZIP_BYTES}).\n`);
