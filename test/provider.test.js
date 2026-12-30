import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseDetail, parseDuration, parseSearch, parseSeries } from '../src/parse.js';
import { createProvider } from '../src/provider.js';

// Minimal hand-written imitations of the site's markup.
const item = (id, name, author, source = 'SearchResults') => `
  <article class="alx-audiobook-list-item">
    <a class="audiobook-link" href="/cs/Directory/Book/${id}/x" data-book-id="${id}" data-book-name="${name}" data-widget-source="${source}">${name}</a>
    <dd class="alx-author"><a>${author}</a></dd>
  </article>`;

const detail = (name, language) => `
  <script type="application/ld+json">${JSON.stringify({
    '@type': 'Book',
    name,
    author: [{ name: 'Autor A' }],
    genre: ['Detektivky'],
    workExample: [{ name, readBy: [{ name: 'Hlas B' }], inLanguage: language, duration: 'PT11H32M', datePublished: '2020-01-02' }],
  })}</script>
  <div class="book-wrapper"><p class="lead">Úvod &amp; háček</p>
    <article class="alx-audiobook-detail"><dl><dd><a href="/cs/Directory/Serie/1/s"><span>Řada #43</span></a></dd></dl></article>
    <div id="#alx-publisher-summary"><p>Anotace</p><script>bad()</script></div>
  </div>`;

test('durations and series', () => {
  assert.equal(parseDuration('PT11H32M'), 692);
  assert.equal(parseDuration('PT45M'), 45);
  assert.equal(parseDuration('PT'), undefined);
  assert.deepEqual(parseSeries('Řada #43'), { series: 'Řada', sequence: '43' });
  assert.deepEqual(parseSeries('Řada'), { series: 'Řada' });
});

test('recommendations on an empty result page are ignored', () => {
  assert.deepEqual(parseSearch(item(1, 'A', 'B', 'Tag'), 'https://example.test'), []);
});

test('detail page', () => {
  const book = parseDetail(detail('Kniha', 'cs'));
  assert.equal(book.publishedYear, '2020');
  assert.deepEqual(book.series, [{ series: 'Řada', sequence: '43' }]);
  assert.equal(book.description, '<p><em>Úvod &amp; háček</em></p><p>Anotace</p>');
});

const fakeFetch = (pages) => async (url) => {
  const key = Object.keys(pages).find((k) => url.includes(k));
  return new Response(pages[key] ?? '', { status: key ? 200 : 404 });
};

test('ranks by title and author, filters by language', async () => {
  const provider = createProvider({
    bookLanguages: ['cs'],
    fetch: fakeFetch({
      'Search/Results': item(1, 'Jiná', 'X') + item(2, 'Kniha', 'X') + item(3, 'Kniha', 'Autor A') + item(4, 'Kniha', 'Y'),
      '/Book/1/': detail('Jiná', 'cs'),
      '/Book/2/': detail('Druhá', 'cs'),
      '/Book/3/': detail('Třetí', 'cs'),
      '/Book/4/': detail('Čtvrtá', 'sk'),
    }),
  });
  const matches = await provider.search('kniha', 'Autor A');
  assert.deepEqual(matches.map((m) => m.title), ['Třetí', 'Druhá', 'Jiná']);
});

test('fails loudly when no detail page can be read', async () => {
  const provider = createProvider({ fetch: fakeFetch({ 'Search/Results': item(1, 'A', 'B') }) });
  await assert.rejects(provider.search('a'), /HTTP 404/);
});

test('stops reading a page over the size limit', async () => {
  let sent = 0;
  let cancelled = false;
  const endless = new ReadableStream({
    pull(controller) {
      // Bounded, so a missing limit fails the test instead of hanging it.
      if (++sent > 100) controller.close();
      else controller.enqueue(new Uint8Array(1024));
    },
    cancel() {
      cancelled = true;
    },
  });
  const provider = createProvider({ maxPageBytes: 4096, fetch: async () => new Response(endless) });
  await assert.rejects(provider.search('a'), /larger than 4096 bytes/);
  assert.ok(cancelled);
});

test('decodes characters split between chunks', async () => {
  const bytes = new TextEncoder().encode(item(1, 'Žluťoučký kůň', 'B'));
  const byByte = new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
  const pages = fakeFetch({ '/Book/1/': detail('Kniha', 'cs') });
  const urls = [];
  const provider = createProvider({
    maxPageBytes: 4096,
    fetch: async (url) => {
      urls.push(url);
      return url.includes('Search/Results') ? new Response(byByte) : pages(url);
    },
  });
  assert.equal((await provider.search('Žluťoučký kůň')).length, 1);
  assert.equal(urls.length, 2);
});
