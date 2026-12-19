import * as cheerio from 'cheerio';

export const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

const unique = (list) => [...new Set(list.filter(Boolean))];
const names = (value) => unique([value].flat().map((n) => clean(typeof n === 'string' ? n : n?.name)));

export function parseSearch(html, baseUrl) {
  const $ = cheerio.load(html);
  const results = new Map();

  // The "nothing found" page lists recommended books too: take real search hits only.
  $('article.alx-audiobook-list-item').each((_, element) => {
    const $item = $(element);
    const $link = $item.find('a.audiobook-link[data-widget-source="SearchResults"]').first();
    const id = $link.attr('data-book-id');
    if (!id || results.has(id)) return;

    results.set(id, {
      id,
      title: clean($link.attr('data-book-name')),
      authors: unique($item.find('.alx-author a').map((_, a) => clean($(a).text())).get()),
      url: new URL($link.attr('href'), baseUrl).href,
    });
  });

  return [...results.values()];
}

// The page describes a schema.org Book with the audiobook edition in `workExample`.
function jsonLdBook($) {
  for (const script of $('script[type="application/ld+json"]').toArray()) {
    try {
      const nodes = [JSON.parse($(script).html())].flat();
      const book = nodes.find((node) => [node?.['@type']].flat().includes('Book'));
      if (book) return book;
    } catch {
      // Not valid JSON: try the next block.
    }
  }
  return undefined;
}

export function parseDuration(value) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value ?? '');
  if (!match || match.slice(1).every((part) => part === undefined)) return undefined;
  const [hours, minutes, seconds] = match.slice(1).map((part) => Number(part ?? 0));
  return hours * 60 + minutes + Math.round(seconds / 60);
}

// "Deník dobrého detektiva #43" -> { series: 'Deník dobrého detektiva', sequence: '43' }
export function parseSeries(text) {
  const match = /^(.*?)\s*#\s*(\d+(?:[.,]\d+)?)$/.exec(clean(text));
  return match ? { series: match[1], sequence: match[2].replace(',', '.') } : { series: clean(text) };
}

export function parseDetail(html) {
  const $ = cheerio.load(html);
  const book = jsonLdBook($);
  if (!book) throw new Error('Book JSON-LD not found on the detail page');
  const audio = [book.workExample].flat()[0] ?? {};

  // Matched by link target, not by label, so it works for every site language.
  const series = $('.alx-audiobook-detail dd a[href*="/Directory/Serie/"]')
    .map((_, a) => parseSeries($(a).text()))
    .get();

  // The annotation on the page keeps paragraphs; JSON-LD has plain text only.
  const $annotation = $('[id$="alx-publisher-summary"]').first();
  $annotation.find('script, style, iframe').remove();
  const lead = clean($('.book-wrapper > p.lead').first().text());
  const body = $annotation.html()?.trim() || escapeHtml(clean(audio.description ?? book.description));
  const description = [lead && `<p><em>${escapeHtml(lead)}</em></p>`, body].filter(Boolean).join('');

  return {
    title: clean(audio.name ?? book.name),
    authors: names(book.author),
    narrators: names(audio.readBy),
    publisher: names(audio.publisher ?? audio.brand).join(', ') || undefined,
    publishedYear: /^\d{4}/.exec(audio.datePublished ?? '')?.[0],
    description: description || undefined,
    cover: [audio.image ?? book.image].flat()[0],
    genres: names(book.genre),
    series,
    language: audio.inLanguage ?? book.inLanguage,
    duration: parseDuration(audio.duration),
  };
}

export function escapeHtml(text) {
  return String(text ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}
