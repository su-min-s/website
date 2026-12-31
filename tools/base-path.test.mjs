import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withBase } from './base-path.mjs';

const at = (html) => withBase(html, '/website');

test('links and pictures move into the subfolder', () => {
  assert.equal(at('<a href="/team/">'), '<a href="/website/team/">');
  assert.equal(at('<a href="/">'), '<a href="/website/">');
  assert.equal(at('<img src="/a.jpg">'), '<img src="/website/a.jpg">');
});
test('every picture in a srcset moves', () =>
  assert.equal(at('<img srcset="/a.jpg 1x, /b.jpg 2x">'), '<img srcset="/website/a.jpg 1x, /website/b.jpg 2x">'));
test('forwarding pages move', () =>
  assert.equal(at('<meta http-equiv="refresh" content="0;url=/publications/#tag-dft">'), '<meta http-equiv="refresh" content="0;url=/website/publications/#tag-dft">'));
test('addresses already in the subfolder stay', () =>
  assert.equal(at('<a href="/website/team/"><img srcset="/website/a.jpg 1x">'), '<a href="/website/team/"><img srcset="/website/a.jpg 1x">'));
test('a page whose name only starts like the subfolder still moves', () =>
  assert.equal(at('<a href="/website-news/">'), '<a href="/website/website-news/">'));
test('outside links, jumps and ordinary text stay', () => {
  const same = '<a href="https://doi.org/10.1/x"><a href="//cdn.example/x"><a href="#alumni"><a href="mailto:a@b.c"> and/or /team/';
  assert.equal(at(same), same);
});
test('nothing changes when the site has its own domain', () => {
  for (const base of ['', '/']) assert.equal(withBase('<a href="/team/">', base), '<a href="/team/">');
});
