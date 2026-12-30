import { escapeHtml, parseDetail, parseSearch } from './parse.js';
import { rank } from './rank.js';

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_MAX_ENTRIES = 500;

// Limits how much untrusted HTML reaches the parser, whatever Content-Length says.
async function readText(response, url, maxBytes) {
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    // Throwing out of the loop cancels the download.
    if (size > maxBytes) throw new Error(`${url} is larger than ${maxBytes} bytes`);
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

export function createProvider({
  baseUrl = 'https://www.audiolibrix.com',
  siteLanguage = 'cs',
  bookLanguages = [],
  maxResults = 10,
  concurrency = 3,
  addLink = true,
  maxPageBytes = 5 * 1024 * 1024,
  fetch = globalThis.fetch,
} = {}) {
  const cache = new Map();

  async function get(url) {
    const hit = cache.get(url);
    if (hit && hit.expires > Date.now()) return hit.body;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'audiolibrix-abs/0.1 (Audiobookshelf metadata provider)' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
    const body = await readText(response, url, maxPageBytes);

    cache.delete(url);
    cache.set(url, { body, expires: Date.now() + CACHE_TTL_MS });
    if (cache.size > CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value);
    return body;
  }

  async function detail(result) {
    const book = parseDetail(await get(result.url));
    if (bookLanguages.length && book.language && !bookLanguages.includes(book.language)) return null;

    const link = addLink ? `<p><a href="${escapeHtml(result.url)}">Audiolibrix</a></p>` : '';
    return {
      title: book.title,
      author: book.authors.join(', ') || undefined,
      narrator: book.narrators.join(', ') || undefined,
      publisher: book.publisher,
      publishedYear: book.publishedYear,
      description: `${book.description ?? ''}${link}` || undefined,
      cover: book.cover,
      genres: book.genres,
      series: book.series,
      language: book.language,
      duration: book.duration,
    };
  }

  return {
    async search(query, author) {
      const url = `${baseUrl}/${siteLanguage}/Search/Results?query=${encodeURIComponent(query)}`;
      const results = rank(parseSearch(await get(url), baseUrl), query, author).slice(0, maxResults);

      const matches = new Array(results.length).fill(null);
      let next = 0;
      let failed = 0;
      let lastError;
      await Promise.all(
        Array.from({ length: Math.min(concurrency, results.length) }, async () => {
          while (next < results.length) {
            const index = next++;
            try {
              matches[index] = await detail(results[index]);
            } catch (error) {
              failed++;
              lastError = error;
              console.error(`Detail failed for ${results[index].url}: ${error.message}`);
            }
          }
        }),
      );
      // Every detail failing means the site changed or is down, not "no results".
      if (failed && failed === results.length) throw lastError;
      return matches.filter(Boolean);
    },
  };
}
