// Lets the same files work at https://name.github.io/website/ and on a domain of their own.
// Pages and content always write addresses from the top, like /team/. If the site is
// published in a subfolder, this puts the subfolder in front once the pages are built.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export function withBase(html, base) {
  const folder = (base ?? '').replace(/\/+$/, '');
  if (!folder) return html;
  const move = (address) =>
    !address.startsWith('/') || address.startsWith('//') || address === folder || address.startsWith(`${folder}/`) ? address : folder + address;
  return html
    .replace(/(\s(?:href|src)=")([^"]*)/g, (_, start, address) => start + move(address))
    .replace(/(\ssrcset=")([^"]*)/g, (_, start, list) => start + list.split(/,\s+/).map(move).join(', '))
    .replace(/(\scontent="\d+;\s*url=)([^"]*)/g, (_, start, address) => start + move(address));
}

export const basePath = (base) => ({
  name: 'base-path',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      if (!base || base === '/') return;
      const root = fileURLToPath(dir);
      for (const file of await readdir(root, { recursive: true })) {
        if (!file.endsWith('.html')) continue;
        const path = join(root, file);
        await writeFile(path, withBase(await readFile(path, 'utf8'), base));
      }
    },
  },
});
