import { defineConfig } from 'astro/config';
import oldAddresses from './src/old-addresses.json' with { type: 'json' };
import { basePath } from './tools/base-path.mjs';

// GitHub fills these in when it publishes, so the site works at a github.io
// address and on the lab's own domain without changes here.
const site = process.env.SITE_ORIGIN || 'https://bioenergy-kimlab.org';
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  // Links to the old WordPress site keep working: each old address forwards.
  redirects: oldAddresses,
  integrations: [basePath(base)],
  devToolbar: { enabled: false },
});
