// @polsia:user-owned — types for scripts/indexnow-ping.mjs (used by tests/unit/indexnow.test.ts).
export declare const INDEXNOW_KEY: string;
export declare const INDEXNOW_HOST: string;
export declare const INDEXNOW_ENDPOINT: string;
export declare function normalizeUrls(inputs: readonly string[]): string[];
export declare function buildPayload(urls: readonly string[]): {
  host: string;
  key: string;
  keyLocation: string;
  urlList: string[];
};
export declare function urlsFromSitemap(xml: string): string[];
