/**
 * An app's address as people read it: its host, and its base path when it lives under one
 * (`ismou.example.com/apps/drive`, several apps sharing a host).
 */
export function appAddress(appUrl: string): string {
  const { host, pathname } = new URL(appUrl);
  return `${host}${pathname.replace(/\/+$/, '')}`;
}
