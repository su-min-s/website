// Checks everything under content/ and explains mistakes in plain words.
// Run with: npm run check. It also runs before every publish.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, posix } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMap, isSeq, LineCounter, parseDocument } from 'yaml';

const PICTURE = /\.(jpe?g|png|gif|webp)$/i;
const PAGES = ['research', 'seonah-kim', 'team', 'publications', 'resources', 'lab-news', 'join', 'gallery', '404', 'news',
  'publication', 'lab-member', 'resource', 'category', 'tag', 'author', 'wp-content'];

const PAPER = { need: ['title', 'authors', 'journal', 'year', 'link'], may: ['details', 'figure', 'figure_link', 'note', 'tags'] };
const PERSON = { need: ['name', 'status', 'years'], may: ['role', 'degree', 'email', 'linkedin', 'photo', 'note', 'now'] };
const POST = { need: ['title', 'date'], may: ['cover', 'photos'] };
const TOPIC = { need: ['title', 'order', 'image', 'summary'], may: [] };
const PAGE = { need: ['title'], may: ['photo', 'photos'] };
const RESOURCE = { need: ['title', 'text', 'image', 'links'], may: [] };

export function checkSite(root) {
  const problems = [];
  const report = (file, line, message) => problems.push({ file, line, message });
  const list = (folder) => (existsSync(join(root, folder)) ? readdirSync(join(root, folder)) : []);

  /** Read YAML. `shift` is how many lines of the file come before it. */
  function read(file, text, shift = 0) {
    const lines = new LineCounter();
    const doc = parseDocument(text, { lineCounter: lines });
    const lineOf = (node) => (node?.range ? lines.linePos(node.range[0]).line + shift : shift + 1);
    if (doc.errors.length) {
      const e = doc.errors[0];
      const line = e.linePos?.[0]?.line ?? 1;
      report(file, line + shift, explain(e, text.split('\n'), line));
      return null;
    }
    return { doc, lineOf };
  }

  function explain(e, lines, line) {
    const source = lines[line - 1] ?? '';
    if (e.code === 'DUPLICATE_KEY') return `The field "${source.trim().split(':')[0]}" appears twice. Keep one of them.`;
    if (/^\s*(- )?\w+: *[^"'\s].*: /.test(source)) {
      return `The text after "${source.trim().replace(/^- /, '').split(':')[0]}:" contains a colon, so it needs straight quotation marks around it, like title: "TopoFormer: a network".`;
    }
    if (/quote/i.test(e.message) || (source.match(/(?<!\\)"/g) ?? []).length % 2 || lines.some((l) => (l.match(/(?<!\\)"/g) ?? []).length % 2)) {
      return 'A quotation mark is missing here or just above. Text in quotation marks needs one at each end. Write \\" for a quotation mark inside the text.';
    }
    return `This line could not be read. Compare its spacing and punctuation with the entries around it. (${e.message.split('\n')[0]})`;
  }

  /** Check field names. Returns a reader for the fields, or null. */
  function fields(file, map, { need, may }, lineOf, what) {
    if (!isMap(map)) {
      report(file, lineOf(map), `${what} should be made of lines like: ${need[0]}: "..."`);
      return null;
    }
    const found = new Map(map.items.map((i) => [String(i.key?.value ?? i.key), i]));
    for (const [name, item] of found) {
      if (![...need, ...may].includes(name)) {
        report(file, lineOf(item.key), `There is no field called "${name}". The fields are: ${[...need, ...may].join(', ')}.`);
      }
    }
    const value = (name) => found.get(name)?.value?.toJSON?.() ?? undefined;
    const line = (name) => lineOf(found.get(name)?.value ?? found.get(name)?.key ?? map);
    for (const name of need) {
      if (value(name) === undefined || value(name) === '') report(file, found.has(name) ? line(name) : lineOf(map), `${what} is missing "${name}".`);
    }
    return { value, line, has: (n) => value(n) !== undefined && value(n) !== '' };
  }

  function picture(file, line, name, folder) {
    if (typeof name !== 'string') return report(file, line, `The picture should be a file name, like "photo.jpg".`);
    if (/\.hei[cf]$/i.test(name)) return report(file, line, `"${name}" is an iPhone HEIC photo, which browsers can't show. Save it as JPG or PNG and upload that.`);
    if (!PICTURE.test(name)) return report(file, line, `"${name}" should be the name of a JPG, PNG, GIF or WebP picture.`);
    const there = list(folder);
    if (there.includes(name)) return;
    const close = there.find((f) => f.toLowerCase() === name.toLowerCase());
    report(file, line, close
      ? `The picture is called "${name}" here, but the uploaded file is "${close}". Capitals have to match.`
      : `There is no picture called "${name}" in ${folder}. Upload it there, or correct the name.`);
  }

  const address = (file, f, name) => {
    if (f.has(name) && !/^(https?:\/\/|\/)\S+$/.test(String(f.value(name)))) report(file, f.line(name), `"${name}" should be a full web address starting with https://`);
  };

  function markdown(file, shape, what, folder) {
    const text = readFileSync(join(root, file), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
    const m = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(text);
    if (!m) {
      report(file, 1, 'The file should start with a line of three dashes (---), then the fields, then another line of three dashes.');
      return null;
    }
    const y = read(file, m[1], 1);
    if (!y) return null;
    const start = m[0].split('\n').length;
    text.slice(m[0].length).split('\n').forEach((l, n) => {
      for (const [, target] of l.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)) {
        if (/^(https?:|\/)/.test(target)) continue;
        if (/\s/.test(target.trim())) report(file, start + n, `The picture name "${target}" has a space in it. Rename the file without spaces, for example with hyphens.`);
        else picture(file, start + n, basename(target), posix.join(folder, posix.dirname(target)));
      }
    });
    return fields(file, y.doc.contents, shape, y.lineOf, what);
  }

  const entries = (folder) => list(folder).filter((f) => f.endsWith('.md') && !f.startsWith('_')).sort();

  function rows(file, shape, what, each) {
    if (!existsSync(join(root, file))) return;
    const y = read(file, readFileSync(join(root, file), 'utf8'));
    if (!y) return;
    if (!isSeq(y.doc.contents)) return report(file, 1, 'This file should be a list, with each entry starting with a dash (-).');
    for (const row of y.doc.contents.items) {
      const title = isMap(row) && row.get('title');
      const f = fields(file, row, shape, y.lineOf, title ? `${what} "${String(title).slice(0, 60)}"` : what);
      if (f) each(f);
    }
  }

  const nextYear = new Date().getFullYear() + 1;
  rows('content/publications.yaml', PAPER, 'The paper', (f) => {
    const file = 'content/publications.yaml';
    const year = f.value('year');
    if (f.has('year') && !(Number.isInteger(year) && year >= 1950 && year <= nextYear)) report(file, f.line('year'), `"year" should be a year such as 2026, not ${JSON.stringify(year)}.`);
    address(file, f, 'link');
    address(file, f, 'figure_link');
    if (f.has('figure') && !/^https?:\/\//.test(f.value('figure'))) picture(file, f.line('figure'), f.value('figure'), 'content/publication-figures');
    if (f.has('tags') && !Array.isArray(f.value('tags'))) report(file, f.line('tags'), '"tags" should be a list in square brackets, like [zeolites, DFT].');
  });

  rows('content/resources.yaml', RESOURCE, 'The resource', (f) => {
    const file = 'content/resources.yaml';
    if (f.has('image')) picture(file, f.line('image'), f.value('image'), 'content/resource-images');
    const links = f.value('links');
    if (f.has('links') && !(Array.isArray(links) && links.length && links.every((l) => l?.label && /^(https?:\/\/|\/)\S+$/.test(l?.url ?? '')))) {
      report(file, f.line('links'), 'Each link needs a "label" and a "url" starting with https://');
    }
  });

  for (const name of entries('content/team')) {
    const file = `content/team/${name}`;
    const f = markdown(file, PERSON, 'This person', 'content/team');
    if (!f) continue;
    const status = f.value('status');
    if (f.has('status') && !['current', 'alumni'].includes(status)) report(file, f.line('status'), `"status" should be current or alumni, not "${status}".`);
    if (status === 'current' && !f.has('role')) report(file, f.line('status'), 'A current member needs a "role", such as "Graduate (PhD) Student".');
    if (f.has('photo')) picture(file, f.line('photo'), f.value('photo'), 'content/team/photos');
    address(file, f, 'linkedin');
  }

  const taken = new Map();
  for (const name of entries('content/news')) {
    const file = `content/news/${name}`;
    const m = /^\d{4}-\d{2}-\d{2}-([a-z0-9][a-z0-9-]*)\.md$/.exec(name);
    if (!m) report(file, 1, 'The file name should be the date and a short title in small letters, joined by hyphens, like 2026-09-03-group-outing.md');
    else if (PAGES.includes(m[1])) report(file, 1, `The address /${m[1]}/ is already used by a page. Choose a longer file name.`);
    else if (taken.has(m[1])) report(file, 1, `This post would get the same address as ${taken.get(m[1])}. Change the words after the date.`);
    else taken.set(m[1], name);
    const f = markdown(file, POST, 'This post', 'content/news');
    if (!f) continue;
    if (f.has('date')) {
      const text = String(f.value('date'));
      const day = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00Z`) : new Date(NaN);
      if (Number.isNaN(day.valueOf()) || day.toISOString().slice(0, 10) !== text) report(file, f.line('date'), `"date" should be a real date written like 2026-09-03, not "${text}".`);
    }
    if (f.has('cover')) picture(file, f.line('cover'), f.value('cover'), 'content/news/photos');
    if (f.has('photos')) {
      if (!Array.isArray(f.value('photos'))) report(file, f.line('photos'), '"photos" should be a list, with each file name on its own line after a dash.');
      else for (const p of f.value('photos')) picture(file, f.line('photos'), p, 'content/news/photos');
    }
  }

  for (const name of entries('content/research')) {
    const file = `content/research/${name}`;
    const f = markdown(file, TOPIC, 'This topic', 'content/research');
    if (f?.has('image')) picture(file, f.line('image'), f.value('image'), 'content/research/images');
    if (f?.has('order') && typeof f.value('order') !== 'number') report(file, f.line('order'), '"order" should be a number.');
  }
  for (const name of entries('content/pages')) {
    const file = `content/pages/${name}`;
    const f = markdown(file, PAGE, 'This page', 'content/pages');
    if (f?.has('photo')) picture(file, f.line('photo'), f.value('photo'), 'content/pages/images');
    for (const p of [f?.value('photos') ?? []].flat()) picture(file, f.line('photos'), p, 'content/pages/images');
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const problems = checkSite(process.cwd());
  for (const { file, line, message } of problems) {
    console.log(`${file}, line ${line}\n  ${message}\n`);
    // On GitHub this puts the message next to the line that needs fixing.
    if (process.env.GITHUB_ACTIONS) console.log(`::error file=${file},line=${line}::${message.replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
  }
  console.log(problems.length ? `${problems.length} thing${problems.length > 1 ? 's' : ''} to fix. The live site has not changed.` : 'Everything in content/ looks right.');
  process.exitCode = problems.length ? 1 : 0;
}
