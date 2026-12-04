import { CORE_BRAND_ICON_PATHS } from '@ismou-workspace/contracts';
import { appFaviconSvg } from '@ismou-workspace/ui/brand';
import { Hono } from 'hono';

/** Where the core serves the icons of its interfaces; other origins may display them. */
export const BRAND_ICONS_PREFIX = '/brand/';

const ONE_DAY_S = 24 * 60 * 60;

/** Rendered once: the marks only change with a new build. */
const ICONS: Readonly<Record<string, string>> = {
  [CORE_BRAND_ICON_PATHS.account]: appFaviconSvg('account'),
  [CORE_BRAND_ICON_PATHS.admin]: appFaviconSvg('admin'),
};

/** Icons of the core's interfaces (Account, Admin), shown by every app switcher. */
export function createBrandRoutes() {
  const routes = new Hono();
  for (const [path, svg] of Object.entries(ICONS)) {
    routes.get(path, (context) => {
      context.header('Content-Type', 'image/svg+xml; charset=utf-8');
      context.header('Cache-Control', `public, max-age=${ONE_DAY_S}`);
      return context.body(svg);
    });
  }
  return routes;
}
