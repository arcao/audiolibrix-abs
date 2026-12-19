export const normalize = (text) =>
  String(text ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Share of the words in `needle` that also appear in `haystack`.
function overlap(needle, haystack) {
  const words = normalize(needle).split(' ').filter(Boolean);
  const found = new Set(normalize(haystack).split(' '));
  return words.length ? words.filter((word) => found.has(word)).length / words.length : 0;
}

function score(result, query, author) {
  const title = normalize(result.title);
  const wanted = normalize(query);
  let points = title === wanted ? 2 : overlap(result.title, query) * overlap(query, result.title);
  if (author) points += 2 * overlap(author, result.authors.join(' '));
  return points;
}

// The site's search is fuzzy and returns up to 64 hits: put the likely ones first.
// Ties keep the site's order (Array.prototype.sort is stable).
export function rank(results, query, author) {
  return results
    .map((result) => ({ result, points: score(result, query, author) }))
    .sort((a, b) => b.points - a.points)
    .map(({ result }) => result);
}
