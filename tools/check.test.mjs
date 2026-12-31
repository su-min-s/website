import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, test } from 'node:test';
import { checkSite } from './check.mjs';

const PAPER = `- title: "TopoFormer: a network"
  authors: "Sabari N. Kumar and Seonah Kim"
  journal: "Digital Discovery"
  year: 2026
  link: "https://doi.org/10.1039/d6dd00219f"
`;
const PERSON = `---
name: "Ada Example"
status: current
role: "Graduate (PhD) Student"
years: "2026.8 - present"
photo: "ada.jpg"
---

Hello.
`;
const POST = `---
title: "Group outing"
date: 2026-09-03
cover: "outing.jpg"
---

We went hiking.
`;
const GOOD = {
  'content/publications.yaml': PAPER,
  'content/team/ada-example.md': PERSON,
  'content/team/photos/ada.jpg': 'x',
  'content/news/2026-09-03-group-outing.md': POST,
  'content/news/photos/outing.jpg': 'x',
};

const made = [];
afterEach(() => made.splice(0).forEach((d) => rmSync(d, { recursive: true })));

/** Problems found in a small site made of GOOD plus `changes`. */
function problems(changes = {}) {
  const root = mkdtempSync(join(tmpdir(), 'kimlab-check-'));
  made.push(root);
  for (const [path, text] of Object.entries({ ...GOOD, ...changes })) {
    if (text === null) continue;
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return checkSite(root);
}

function only(list, file, pattern, line) {
  assert.equal(list.length, 1, JSON.stringify(list, null, 1));
  assert.equal(list[0].file, file);
  assert.match(list[0].message, pattern);
  if (line) assert.equal(list[0].line, line);
}
const papers = 'content/publications.yaml';
const person = 'content/team/ada-example.md';
const post = 'content/news/2026-09-03-group-outing.md';

test('a correct site has no problems', () => assert.deepEqual(problems(), []));

test('files starting with an underscore are templates and are skipped', () =>
  assert.deepEqual(problems({ 'content/news/_template.md': 'anything', 'content/team/_template.md': '' }), []));

test('a title with a colon and no quotation marks', () =>
  only(problems({ [papers]: PAPER.replace('"TopoFormer: a network"', 'TopoFormer: a network') }), papers, /quotation marks/i, 1));

test('a missing closing quotation mark', () => {
  const list = problems({ [papers]: PAPER.replace('a network"', 'a network') });
  assert.ok(list.length >= 1);
  assert.match(list[0].message, /quotation mark/i);
});

test('a misspelled field', () =>
  only(problems({ [papers]: PAPER + '  detials: "5, 1-2"\n' }), papers, /"detials".*details/s, 6));

test('a missing field names the paper', () =>
  only(problems({ [papers]: PAPER.replace(/  journal.*\n/, '') }), papers, /TopoFormer.*journal/s, 1));

test('an impossible year', () => only(problems({ [papers]: PAPER.replace('2026', '20226') }), papers, /year.*2026/s, 4));

test('a link without https', () =>
  only(problems({ [papers]: PAPER.replace('https://doi.org/', 'doi.org/') }), papers, /https:\/\//, 5));

test('a figure that was never uploaded', () =>
  only(problems({ [papers]: PAPER + '  figure: "fig.png"\n' }), papers, /fig\.png.*content\/publication-figures/s, 6));

test('a figure given as a web address is fine', () =>
  assert.deepEqual(problems({ [papers]: PAPER + '  figure: "https://example.org/a.jpg"\n' }), []));

test('a wrong status lists what is allowed', () =>
  only(problems({ [person]: PERSON.replace('status: current', 'status: alumnus') }), person, /current.*alumni/s, 3));

test('a photo name that differs only in capitals', () =>
  only(problems({ 'content/team/photos/ada.jpg': null, 'content/team/photos/Ada.JPG': 'x' }), person, /ada\.jpg.*Ada\.JPG/s, 6));

test('an iPhone HEIC photo', () => {
  const list = problems({ [person]: PERSON.replace('ada.jpg', 'ada.heic'), 'content/team/photos/ada.heic': 'x' });
  only(list, person, /heic.*JPG or PNG/is, 6);
});

test('an impossible date', () =>
  only(problems({ [post]: POST.replace('2026-09-03', '2026-02-31') }), post, /date.*2026-09-03/s, 3));

test('a date written in words', () =>
  only(problems({ [post]: POST.replace('2026-09-03', 'Sept 3 2026') }), post, /date.*2026-09-03/s, 3));

test('a news file name without a date', () => {
  const list = problems({ [post]: null, 'content/news/Group Outing.md': POST });
  only(list, 'content/news/Group Outing.md', /2026-09-03-group-outing\.md/);
});

test('two posts that would share an address', () =>
  only(problems({ 'content/news/2026-10-01-group-outing.md': POST }), 'content/news/2026-10-01-group-outing.md', /same address/i));

test('a post whose address belongs to a page', () =>
  only(problems({ 'content/news/2026-10-01-team.md': POST }), 'content/news/2026-10-01-team.md', /\/team\//));

test('a picture in the text that was never uploaded', () =>
  only(problems({ [post]: POST + '\n![](photos/lunch.jpg)\n' }), post, /lunch\.jpg/, 9));

test('a picture in the text with a space in its name', () =>
  only(problems({ [post]: POST + '\n![](photos/our lunch.jpg)\n', 'content/news/photos/our lunch.jpg': 'x' }), post, /space/, 9));

test('a file without the opening dashes', () =>
  only(problems({ [person]: PERSON.replace('---\n', '') }), person, /---/, 1));

test('the publications file is not a list', () => only(problems({ [papers]: 'hello\n' }), papers, /list/));

test('every problem is reported at once', () =>
  assert.equal(problems({ [papers]: PAPER.replace('2026', '1026'), [person]: PERSON.replace('current', 'gone') }).length, 2));
