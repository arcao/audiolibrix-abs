# audiolibrix-abs

[Audiobookshelf](https://www.audiobookshelf.org/) Custom Metadata Provider for [Audiolibrix](https://www.audiolibrix.com/).
Unofficial project, not affiliated with Audiolibrix.

Returns title, author, narrator, publisher, release year, description, cover (1000 px), genres,
series with sequence number, language and duration.

## Run

GitHub Actions publishes `ghcr.io/arcao/audiolibrix-abs` (`latest` from `main`, version tags from
`v*` git tags) for amd64, arm64 and arm/v7. While the package is private, run
`docker login ghcr.io` first with a token that has `read:packages`.

```sh
docker compose up -d            # published image
docker compose up -d --build    # build from source
```

All book languages are returned by default. To keep only some, set `BOOK_LANGUAGES`, either in a
`.env` file next to `compose.yml` or on the command line:

```sh
BOOK_LANGUAGES=cs docker compose up -d
```

Without Docker (Node.js 22+): `npm ci && npm start`.

In Audiobookshelf: Settings → Item Metadata Utils → Custom Metadata Providers → Add,
URL `http://<host>:3002`. The Authorization header value is only checked when `AUTH_TOKEN` is set.

## Configuration

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3002` | Listening port. |
| `SITE_LANGUAGE` | `cs` | Site variant to search: `cs`, `sk` or `en`. |
| `BOOK_LANGUAGES` | (all) | Comma-separated language codes to keep, e.g. `cs,sk`. Applied after `MAX_RESULTS`. |
| `MAX_RESULTS` | `10` | Number of search hits to fetch details for. |
| `METADATA_CONCURRENCY` | `3` | Parallel detail page requests. |
| `ADD_AUDIOLIBRIX_LINK` | `true` | Append a link to the book page to the description. |
| `AUTH_TOKEN` | (none) | Required `Authorization` header value. |

## Test

```sh
npm test
```

How the site is scraped and what else was considered: [docs/research.md](docs/research.md).

## Security

Dependabot reports vulnerable dependencies and proposes updates. CI runs `npm audit` on every push
and weekly, when it also rebuilds the published image. OS packages in the base image are not scanned.

## License

[MIT](LICENSE). It covers this code only. Use of audiolibrix.com and its content is subject to
Audiolibrix's terms, which restrict commercial use.
