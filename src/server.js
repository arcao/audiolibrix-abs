import { createServer } from 'node:http';
import { createProvider } from './provider.js';

const env = process.env;
const positiveInt = (value, fallback) => (Number.parseInt(value, 10) > 0 ? Number.parseInt(value, 10) : fallback);

const port = positiveInt(env.PORT, 3002);
const provider = createProvider({
  siteLanguage: ['cs', 'sk', 'en'].includes(env.SITE_LANGUAGE) ? env.SITE_LANGUAGE : 'cs',
  bookLanguages: (env.BOOK_LANGUAGES ?? '').split(',').map((l) => l.trim().toLowerCase()).filter(Boolean),
  maxResults: positiveInt(env.MAX_RESULTS, 10),
  concurrency: positiveInt(env.METADATA_CONCURRENCY, 3),
  addLink: env.ADD_AUDIOLIBRIX_LINK !== 'false',
});

function send(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  if (req.method !== 'GET' || pathname !== '/search') return send(res, 404, { error: 'Not found' });
  // Optional shared secret, matching "Authorization Header Value" in Audiobookshelf.
  if (env.AUTH_TOKEN && req.headers.authorization !== env.AUTH_TOKEN) return send(res, 401, { error: 'Unauthorized' });

  const query = searchParams.get('query')?.trim();
  if (!query) return send(res, 400, { error: 'Query parameter is required' });
  const author = searchParams.get('author')?.trim();

  try {
    const matches = await provider.search(query, author);
    console.log(`"${query}" by "${author ?? ''}": ${matches.length} matches`);
    send(res, 200, { matches });
  } catch (error) {
    console.error(`Search failed: ${error.message}`);
    send(res, 502, { error: 'Audiolibrix request failed' });
  }
}).listen(port, () => console.log(`Audiolibrix provider listening on port ${port}`));
