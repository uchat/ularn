import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..', '..');
const dataDir = path.join(rootDir, 'data');
const outFile = path.resolve(__dirname, '..', 'src', 'engine', 'ularnData.js');

const rawMaps = fs.readFileSync(path.join(dataDir, 'Umaps'), 'utf8').replace(/\r\n/g, '\n');
const blocks = rawMaps.split(/\n\n+/).map((b) => b.split('\n').filter((line) => line.length > 0));
const maps = blocks.filter((rows) => rows.length === 17).map((rows) =>
  rows.map((line) => line.padEnd(67, ' ').slice(0, 67))
);

const rawFortunes = fs.readFileSync(path.join(dataDir, 'Ufortune'), 'utf8').replace(/\r\n/g, '\n');
const fortunes = rawFortunes
  .split('\n')
  .map((s) => s.trim())
  .filter(Boolean);

fs.mkdirSync(path.dirname(outFile), { recursive: true });
const out = `// Auto-generated from data/Umaps and data/Ufortune — do not edit manually.\n` +
  `export const CANNED_MAPS = ${JSON.stringify(maps, null, 2)};\n\n` +
  `export const FORTUNES = ${JSON.stringify(fortunes, null, 2)};\n`;

fs.writeFileSync(outFile, out, 'utf8');
console.log(`Generated ${outFile}: ${maps.length} maps, ${fortunes.length} fortunes.`);
