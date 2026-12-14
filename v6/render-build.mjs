import { readFile, writeFile, readdir, mkdir, copyFile } from 'node:fs/promises';
import { resolve, relative, join } from 'node:path';
import { execSync } from 'node:child_process';
import { build } from 'esbuild';

console.log('[1/4] React paneli derleniyor...');

execSync('npm run build', {
    cwd: resolve('v6/panel'),
    stdio: 'inherit'
});

console.log('[2/4] Panel dosyalari paketleniyor...');

const dist = resolve('v6/panel/dist');
const assets = {};

async function collect(directory) {
    const entries = await readdir(directory, {
        withFileTypes: true
    });

    for (const entry of entries) {
        const file = join(directory, entry.name);

        if (entry.isDirectory()) {
            await collect(file);
        } else {
            const key = '/' + relative(dist, file)
                .replace(/\\/g, '/');

            assets[key] = (await readFile(file))
                .toString('base64');
        }
    }
}

await collect(dist);

if (!assets['/index.html'] || !assets['/ege-envanter.png']) {
    throw new Error('Gerekli panel dosyalari bulunamadi.');
}

await writeFile(
    'v6/worker/assets.json',
    JSON.stringify(assets)
);

console.log('[3/4] Sunucu paketi derleniyor...');

await mkdir('v6/dist/server', { recursive: true });

await build({
    entryPoints: ['v6/worker/index.js'],
    outfile: 'v6/dist/server/index.js',
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    loader: {
        '.html': 'text',
        '.css': 'text',
        '.json': 'json'
    }
});

console.log('[4/4] Yayin paketi hazirlaniyor...');

await mkdir('build-v6', { recursive: true });

await copyFile(
    'v6/dist/server/index.js',
    'build-v6/app.mjs'
);

console.log('Ege Envanter V7 guncel paketi hazir.');
console.log('Paketlenen dosya sayisi:', Object.keys(assets).length);
