// The site's public address, used for the canonical link, the Open Graph
// and Twitter tags, robots.txt and sitemap.xml.
//
// The domain is not chosen yet. The placeholder uses .invalid, a name that
// can never point at a real site, and the production build (npm run build)
// stops until it is replaced. npm run build:local allows it for local
// checks.
//
// Write it as https://host with no path and no trailing slash.
export const SITE_URL: string = 'https://site-url-not-set.invalid';

export const SITE_URL_PLACEHOLDER = 'https://site-url-not-set.invalid';

const SITE_URL_FORMAT =
  /^https:\/\/[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;

// Checks the address and returns it. Stops the build when it is malformed,
// or when it is still the placeholder in a production build.
export function siteUrl(production: boolean): string {
  if (!SITE_URL_FORMAT.test(SITE_URL)) {
    throw new Error(
      `SITE_URL in build/site.ts must look like https://example.com (got ${SITE_URL})`,
    );
  }
  if (production && SITE_URL === SITE_URL_PLACEHOLDER) {
    throw new Error(
      'Set SITE_URL in build/site.ts before a production build. ' +
        'For local checks use npm run build:local.',
    );
  }
  return SITE_URL;
}
