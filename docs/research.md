# Audiolibrix research (2026-12-19)

## Data sources

- Search: `GET /{cs|sk|en}/Search/Results?query=…`, server-rendered HTML. Fuzzy, at most 64 audiobooks
  seen, no pager. The "nothing found" page shows recommendations, told apart by `data-widget-source`.
- Detail: `/{lang}/Directory/Book/{id}/{slug}` with schema.org `Book` JSON-LD: authors, `readBy`,
  publisher, `datePublished`, duration, language, genres, cover, rating.
- Only in HTML: series and sequence, annotation with paragraphs, lead sentence.
- Covers: CloudFront, `covers/{id/100}/{id}/{version}/{500|1000}/{slug}.jpg`.

## Not found

- No public API or metadata feed linked from the pages read.
- No ISBN or ASIN on the sample detail page.

## Access rules

- `robots.txt` allows generic agents (`User-agent: *`, `Allow: /`); it blocks a list of named crawlers.
- The terms of service (Czech version read) have no clause about bots or scraping. They forbid using the
  system for other purposes such as commercial or advertising ones (VIII.4) and state that content is
  protected by copyright (VI.4). Keep this for personal use.

## Ideas not implemented

- Rating and tags (Audiobookshelf's provider format has no rating field).
- Using the book ID from a filename or folder name for an exact match.
- Publishing a Docker image from GitHub Actions.
