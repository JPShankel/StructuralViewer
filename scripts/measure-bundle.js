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

console.log('\n--- Left sidebar bundle (initial vs lazy tabs) ---');
console.log('Main entry (initial load):', mainKB, 'kB', mainEntry || '');
console.log('Lazy tab chunks (loaded on demand):', tabChunks.length, 'chunks, total', tabTotalKB, 'kB');
console.log('Tab chunks:', tabChunks.map((f) => f.replace(/-[^.]+\.mjs$/, '') + ' ' + sizeKB(f) + ' kB').join(', '));
console.log('TTI: Measure in host app with Lighthouse or performance.mark when active tab has mounted.\n');
