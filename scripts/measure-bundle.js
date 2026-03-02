/**
 * Prints left-sidebar bundle summary after build: main entry vs lazy tab chunks.
 * Run after: npm run build
 */
const fs = require('fs');
const path = require('path');

const dist = path.join(__dirname, '..', 'dist');
if (!fs.existsSync(dist)) {
  console.error('dist/ not found. Run npm run build first.');
  process.exit(1);
}

const files = fs.readdirSync(dist);
const mainEntry = files.find((f) => f === 'hedral-viewer.esm.js');
const tabChunks = files.filter((f) => /-tab-[^.]+\.mjs$/.test(f));

function sizeKB(file) {
  const stat = fs.statSync(path.join(dist, file));
  return (stat.size / 1024).toFixed(2);
}

const mainKB = mainEntry ? sizeKB(mainEntry) : '0';
const tabTotalKB = tabChunks.reduce((sum, f) => sum + Number(sizeKB(f)), 0).toFixed(2);
