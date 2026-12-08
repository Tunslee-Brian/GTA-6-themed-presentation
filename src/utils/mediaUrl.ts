/**
 * Resolves a public media asset path against Vite's configured base URL so
 * static deployments under subpaths (e.g. GitHub Pages) load assets reliably.
 */
export function mediaUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL;
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanPath = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanPath}`;
}
