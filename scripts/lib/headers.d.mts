export interface InlineAssets {
  scripts: string[];
  styles: string[];
  styleAttr: boolean;
}
export function collectInline(html: string): InlineAssets;
export function buildCsp(opts?: Partial<InlineAssets> & { turnstile?: boolean }): string;
export function urlPathForFile(relFile: string): string;
export function buildHeadersFile(pages: Array<{ path: string; html: string }>, opts?: { turnstile?: boolean }): string;
export function buildSitemap(origin: string, locales: Array<{ lang: string; path: string }>): string;
export function buildRobots(origin: string): string;
