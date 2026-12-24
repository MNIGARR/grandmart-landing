/** Oyunu (ayrıca Vite layihəsi, ../mega-game) yığıb public/oyun/ qovluğuna köçürür. İşə salmaq: npm run game:sync */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const game = resolve(process.argv[2] ?? '../mega-game');
const out = resolve('public/oyun');
if (!existsSync(resolve(game, 'vite.config.ts'))) throw new Error(`Oyun layihəsi tapılmadı: ${game}`);

// "Dostlarla" rejiminin otaq serveri (Cloudflare Worker, mega-game/wrangler.jsonc)
const ROOM_SERVER = process.env.ROOM_SERVER ?? 'https://mega-game.nurlan-garash.workers.dev';
const env = { ...process.env, VITE_ROOM_SERVER: ROOM_SERVER };
const run = (...args) => execFileSync(process.execPath, args, { cwd: game, stdio: 'inherit', env });
run('scripts/credits.mjs');
run('node_modules/vite/bin/vite.js', 'build', '--base=/oyun/', `--outDir=${out}`, '--emptyOutDir');

// Vite manifest faylının içindəki ünvanları dəyişmir
const file = resolve(out, 'manifest.webmanifest');
const manifest = JSON.parse(readFileSync(file, 'utf8'));
for (const key of ['start_url', 'scope', 'id']) manifest[key] = '/oyun/';
for (const icon of manifest.icons) icon.src = `/oyun${icon.src}`;
writeFileSync(file, JSON.stringify(manifest, null, 2) + '\n');

// Oyun bəzi faylları nisbi ünvanla çağırır (ui/..., credits.html); /oyun ünvanının sonunda "/" olmadığı üçün baza göstərilməlidir
const page = resolve(out, 'index.html');
writeFileSync(page, readFileSync(page, 'utf8').replace('<head>', '<head><base href="/oyun/">'));
