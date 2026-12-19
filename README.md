# audiolibrix-abs

[Audiobookshelf](https://www.audiobookshelf.org/) Custom Metadata Provider for [Audiolibrix](https://www.audiolibrix.com/).
Unofficial project, not affiliated with Audiolibrix.

Returns title, author, narrator, publisher, release year, description, cover (1000 px), genres,
series with sequence number, language and duration.

## Install

Images for amd64, arm64 and arm/v7 are at `ghcr.io/arcao/audiolibrix-abs`: `latest` follows `main`,
`v*` git tags publish version tags. While the package is private, log in first with a GitHub token
that has `read:packages`:

```sh
docker login ghcr.io -u <github-user>
```

### Docker

```sh
docker run -d --name audiolibrix-abs --restart unless-stopped -p 3002:3002 \
  ghcr.io/arcao/audiolibrix-abs:latest
```

Add `-e BOOK_LANGUAGES=cs` (or other settings below) before the image name. Update with:

```sh
docker pull ghcr.io/arcao/audiolibrix-abs:latest
docker rm -f audiolibrix-abs
# then repeat the `docker run` command
```

### Docker Compose

Save as `compose.yml`:

```yaml
services:
  audiolibrix-abs:
    image: ghcr.io/arcao/audiolibrix-abs:latest
    container_name: audiolibrix-abs
    environment:
      - SITE_LANGUAGE=cs
      # - BOOK_LANGUAGES=cs,sk
    restart: unless-stopped
    ports:
      - "3002:3002"
```

```sh
docker compose up -d                              # start
docker compose pull && docker compose up -d       # update
docker compose logs -f                            # logs
docker compose down                               # stop and remove
```

### From source

With a clone of this repository: `docker compose up -d --build`. The repository's `compose.yml` also
takes `BOOK_LANGUAGES` from the shell or a `.env` file. Without Docker (Node.js 22+):
`npm ci && npm start`.

## Use

All book languages are returned by default; set `BOOK_LANGUAGES` to keep only some.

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
