# personal_page — services, blog and accounts

The personal side of the site: fixed price services with checkout, a blog, and
reader accounts for orders and comments. Plain HTML and CSS, a small Cloudflare
Worker for the APIs, and a static build for everything else.

The portfolio (the film, the written work and the coursework) is a **separate**
project at `../portfolio`. This site's pages link to it at
`https://portfolio.jfdiazbus.workers.dev`; nothing here is served from there.

## The pages

| Route         | Page                      |
| ------------- | ------------------------- |
| `/`           | the personal page         |
| `/services`   | the prices, and checkout  |
| `/thanks`     | where Stripe sends buyers |
| `/terms`      | terms and privacy         |
| `/blog`       | published posts           |
| `/blog/write` | private writing desk      |
| `/login`      | sign in                   |
| `/register`   | create an account         |
| `/account`    | orders and settings       |

Pretty URLs are the host's job: Cloudflare `html_handling`, nginx `try_files`,
and a rewrite table in the local server. The Worker rewrites `/blog` and
`/blog/write` to the built shells.

## Everyday commands

| Command           | What it does                                                 |
| ----------------- | ------------------------------------------------------------ |
| `pnpm install`    | Install the dev tools (only needed once)                     |
| `pnpm start`      | Open the static pages at <http://localhost:3000>             |
| `pnpm dev:worker` | Build, then run the Worker with local D1 and R2 at port 8787 |
| `pnpm build`      | Write the deployable site to `dist/`                         |
| `pnpm test`       | Run the tests                                                |
| `pnpm format`     | Tidy the code with Prettier                                  |
| `pnpm run deploy` | Build and ship `dist/` to Cloudflare                         |

The Node server serves only the static files. Account, blog and Stripe APIs
need the Worker, so use `pnpm dev:worker` when testing them.

## What's in here

| Path                                          | What it does                                                |
| --------------------------------------------- | ----------------------------------------------------------- |
| `index.html`                                  | The personal page, served at `/`                            |
| `services.html`, `thanks.html`                | The prices, and where Stripe sends buyers                   |
| `terms.html`                                  | Terms and privacy                                           |
| `blog.html`, `blog-write.html`                | The public blog and private writing desk                    |
| `login.html`, `register.html`, `account.html` | Reader accounts                                             |
| `blog.js`, `blog-write.js`, `account.js`      | Safe public rendering, the editor, account forms            |
| `style.css`, `bar.js`                         | The look and the shared bar                                 |
| `worker.js`                                   | Blog API, admin login, accounts, D1 posts, R2 media, Stripe |
| `migrations/`                                 | Versioned D1 schema changes                                 |
| `scripts/build.mjs`                           | Assembles `dist/` for Docker and Cloudflare                 |
| `scripts/deploy.mjs`                          | Builds and uploads, reading credentials from `.secrets`     |
| `test/`                                       | Tests for the pages, the Worker, the API and the build      |
| `Dockerfile`, `docker/nginx.conf`             | The container that serves `dist/`                           |
| `STRIPE_INTEGRATION_TODO.md`                  | Notes on the Stripe catalogue and webhook                   |

## The blog

The blog uses **Cloudflare D1** for posts and **Cloudflare R2** for images and
videos. Posts are validated content blocks, never raw HTML; the public page
uses DOM text nodes so a title or paragraph cannot run as a script.

- `/blog` lists published posts, `/blog/<address>` shows one.
- `/blog/write` is the writing desk. It keeps its own admin password.
- Readers with an account can comment on published posts.

### Local blog development

```bash
cp .dev.vars.example .dev.vars
# Replace both example values with private values. Keep .dev.vars untracked.
pnpm exec wrangler d1 migrations apply portfolio-blog --local
pnpm dev:worker
```

Open <http://localhost:8787/blog>. Wrangler keeps local D1 and R2 data on your
machine.

### Cloudflare resources

The D1 database (`portfolio-blog`) and its preview database are bound in
`wrangler.toml` with the migrations applied. Set `BLOG_ADMIN_PASSWORD` and
`BLOG_SESSION_SECRET` on the Worker with `wrangler secret put`; use at least 20
and 32 characters respectively. The login allows eight guesses per address in
fifteen minutes and stores only a one way hash of the address.

After enabling R2 in the Cloudflare dashboard, create the two buckets named in
`wrangler.toml`. For future schema changes, add a SQL file in `migrations/`
and apply it deliberately to local, preview and production.

## Taking payments

`/services` sells five fixed services. The buy buttons are Stripe **Payment
Links**, so there is no secret key in the repository and no Stripe JavaScript
on the page. The Worker also supports Checkout sessions with account
attribution, and verifies the webhook signature with `STRIPE_WEBHOOK_SECRET`.

The five test links sit directly in the five buy buttons in `services.html`.
Swap in live links before sending anyone to `/services`. The amount charged
lives in Stripe, so check the page and the dashboard together when a price
changes.

## Accounts, orders and comments

- `/register`, `/login` and `/account` are the pages. The nav says `Log in`
  until the Worker session says otherwise, then `Account`.
- The API lives under `/api/account`: `session`, `register`, `login`, `logout`,
  `orders`, `orders/reconcile`, `password`, and `DELETE /api/account`.
- Passwords are hashed with PBKDF2 SHA-256, 100,000 iterations, a random salt
  per account, and a constant time comparison. Only the hash is stored.
- Sessions are random 32 byte tokens. The database stores a SHA-256 hash of the
  token, and the cookie is `HttpOnly`, `Secure`, `SameSite=Lax`, thirty days.
- Deleting an account removes its comments and sessions. Orders stay in the
  accounting records, as the ten year invoice duty requires.

The schema is in `migrations/0003_accounts.sql`.

## Tests

`pnpm test` runs suites for the pages, the Worker, blog data and rendering,
account pages and APIs, services, Stripe, terms, the styles, the bar, the
local server, the build, the deploy and the project promises. The Stripe
suite skips its account checks when `STRIPE_SECRET_KEY` is absent, so a fresh
clone stays green.

## Conventions

- **Copy rules.** No hyphens inside sentences, sentence case headings, no
  clichés, second person, active voice.
- **Secrets never enter the repository.** `.secrets` and `.dev.vars` are
  gitignored; only `CLOUDFLARE_*` values from `.secrets` reach wrangler.
- **Commit messages** start with `[ADD]`, `[CHANGE]` or `[FIX]`.
- **Every page is checked twice** before it ships.

## Deploying to Cloudflare

| Field          | Value                                   |
| -------------- | --------------------------------------- |
| Worker name    | `personal` — must match `wrangler.toml` |
| Root directory | `personal_page`                         |
| Build command  | `pnpm build`                            |
| Deploy command | `npx wrangler deploy`                   |

Keep the `[previews]` block in `wrangler.toml`: branch builds run
`wrangler preview`, and without it they refuse to run.

### Deploying by hand

```bash
cd personal_page
pnpm run deploy              # builds dist/, then uploads it
pnpm run deploy -- --dry-run # builds and reports, without uploading
```

> `pnpm run deploy`, not `pnpm deploy`: pnpm has its own `deploy` command.

Log in once with `pnpm exec wrangler login`, or put `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` in the gitignored `.secrets`. Never paste a token into
`wrangler.toml`, an issue or a chat.

## Running it in Docker

The image is nginx plus the built folder, so it needs no Node at runtime:

```bash
cd personal_page
pnpm build
docker build -t personal-page .
docker run --rm -p 8080:80 personal-page
```

Then open <http://localhost:8080>. The Worker APIs are not part of the
container; use Cloudflare for the full site.
