# Property Search — Landchecker Senior Fullstack Challenge

Search property listings, filter them, scroll through results without paging, save favourites to a watchlist, and get live updates when a saved property's price or status changes.

```
landchecker/
├── backend/     Rails 7.2 API · PostgreSQL · JWT · ActionCable · RSpec
├── frontend/    React 18 (Vite) · Context + useReducer · Jest + React Testing Library
└── docker-compose.yml   (optional Postgres + Redis)
```

---

## Part 1 — Set up your MacBook Air (one time, ~20 minutes)

All commands go in **Terminal** (Applications → Utilities → Terminal). macOS uses the `zsh` shell by default; these steps assume that.

### 1.1 Install Apple's command-line tools

```bash
xcode-select --install
```
A pop-up appears; click **Install**. If it says they're already installed, continue.

### 1.2 Install Homebrew (the Mac package manager)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```
At the end, Homebrew prints two **"Next steps"** commands. Run them. On Apple Silicon (M1/M2/M3/M4) they are:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Check it: `brew --version`

### 1.3 Install Ruby, PostgreSQL, Redis and Node

```bash
brew install rbenv ruby-build postgresql@16 redis node
```

### 1.4 Configure your shell

```bash
echo 'eval "$(rbenv init - zsh)"' >> ~/.zshrc
echo 'export PATH="$(brew --prefix postgresql@16)/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### 1.5 Install Ruby 3.3.6 (takes 5–10 minutes)

```bash
rbenv install 3.3.6
rbenv global 3.3.6
ruby -v        # → ruby 3.3.6
gem install bundler
```

### 1.6 Start PostgreSQL and Redis as background services

```bash
brew services start postgresql@16
brew services start redis
```

Check them:
```bash
psql postgres -c "select version();"   # prints PostgreSQL 16.x
redis-cli ping                          # prints PONG
```

> **Prefer Docker?** Install Docker Desktop, skip 1.6, run `docker compose up -d` in the project root, and prefix the Rails commands below with `DB_HOST=localhost DB_USERNAME=postgres DB_PASSWORD=postgres`.

---

## Part 2 — Run the backend (Rails API)

```bash
cd ~/path/to/landchecker/backend
bundle install
bin/rails db:create db:migrate db:seed
bin/rails server
```

Expected seed output:
```
Created 500 properties
Demo login: demo@example.com / password123
```

The API is now at **http://localhost:3000**. Leave this Terminal tab running.

> If `bundle install` fails on the **pg** gem, run
> `bundle config build.pg --with-pg-config=$(brew --prefix postgresql@16)/bin/pg_config` and try again.

## Part 3 — Run the frontend (React)

Open a **second** Terminal tab (⌘T):

```bash
cd ~/path/to/landchecker/frontend
npm install
npm run dev
```

Open **http://localhost:5173**. Vite forwards `/api` and `/cable` to Rails on port 3000, so there's no CORS setup to do.

---

## Part 4 — Testing

### 4.1 Automated tests

**Backend (RSpec)**. Run this in a third tab; the Rails server can stay running:
```bash
cd backend
bundle exec rspec
```
| Spec | What it proves |
|---|---|
| `models/user_spec` | email normalisation, uniqueness, password rules |
| `models/property_spec` | validations; price/status changes enqueue a broadcast, other edits don't |
| `services/property_search_spec` | price range, bedrooms, types, status, text search, sorting, pagination, bad input |
| `requests/auth_spec` | register, login (case-insensitive), 401 on bad/expired token, 400 on missing params |
| `requests/properties_spec` | pagination meta, filters, `watched` flags, **no N+1** (query count constant as page grows), 404, **ETag 304** |
| `requests/watchlist_spec` | auth required, add (idempotent), remove, 404/400, user isolation, N+1 check |
| `requests/rate_limit_spec` | 6th login in 20 s returns 429 JSON with `retry-after` |
| `jobs/property_change_broadcast_job_spec` | public + watcher streams, readable message, non-watchers not notified |
| `channels/*` | JWT WebSocket auth, anonymous allowed, bad token rejected, correct streams |

**Frontend (Jest + React Testing Library)**:
```bash
cd frontend
npm test                 # 31 tests
npm run test:coverage    # with a coverage report
```
Covers: API client errors, reducers, card memoisation, filters, the loading → results → **infinite scroll** flow, filter refetch, search debounce, error + retry, the login modal, **optimistic save with rollback**, and **real-time updates** through a mocked ActionCable.

### 4.2 Manual test checklist (in the browser)

| # | Do this | Expect |
|---|---|---|
| 1 | Open http://localhost:5173 | Skeleton cards, then "500 properties". Header dot says **Live** |
| 2 | Scroll down | More cards load automatically; "You've reached the end" at the bottom |
| 3 | Set Min price $500k, Max $1M, Bedrooms 3+, click **House** | Results and count update; every card matches |
| 4 | Set Min price above Max price | Red warning and an API 422 error message |
| 5 | Type "rich" in the search box | Results narrow to Richmond after a short pause |
| 6 | Click **☆ Save** while logged out | Login dialog opens |
| 7 | Log in with `demo@example.com` / `password123` | Header shows **Watchlist (0)** |
| 8 | Save 2–3 properties | Star fills instantly; Watchlist count goes up |
| 9 | Reload the page | Still logged in; saved stars persist |
| 10 | Open **Watchlist**, click **Remove** | Item disappears and the card's star clears |

### 4.3 Test real-time updates (WebSockets)

Keep the browser open and logged in, with at least one property saved. In a new Terminal tab:

```bash
cd backend
bin/rails demo:change                 # 5% price drop on your most recently saved property
bin/rails "demo:change[42,sold]"      # mark property 42 as sold
bin/rails "demo:change[42,under_offer]"
```

In the browser, without reloading:
- The card's price or status badge changes, flashes green, and shows **Just updated**.
- If you're watching that property, a toast pops up: *"Price changed from $X to $Y"*.
- The Watchlist panel updates too.

Want to see it across users? Open a private window, log in as a different user, and watch the same card update there too.

### 4.4 Test the API directly with curl

```bash
# Search (public)
curl "http://localhost:3000/api/v1/properties?min_price=500000&max_price=900000&bedrooms=2&property_types[]=house&per_page=2"

# Log in and keep the token
TOKEN=$(curl -s -X POST localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"password123"}' | ruby -rjson -e 'puts JSON.parse(STDIN.read)["token"]')

# Watchlist
curl -X POST localhost:3000/api/v1/watchlist -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" -d '{"property_id": 1}'
curl localhost:3000/api/v1/watchlist -H "Authorization: Bearer $TOKEN"
curl -X DELETE localhost:3000/api/v1/watchlist/1 -H "Authorization: Bearer $TOKEN" -i

# HTTP caching: the second call returns 304 Not Modified
curl -si localhost:3000/api/v1/properties/1 | grep -i etag
curl -si localhost:3000/api/v1/properties/1 -H 'If-None-Match: W/"<paste etag>"' | head -1

# Rate limit: the 6th attempt returns 429
for i in {1..6}; do curl -s -o /dev/null -w "%{http_code}\n" -X POST localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" -d '{"email":"x@y.com","password":"bad"}'; done
```

---

## API reference

| Method | Path | Auth | Notes |
|---|---|---|---|
| POST | `/api/v1/auth/register` | – | `{name, email, password}` → `{token, user}` |
| POST | `/api/v1/auth/login` | – | `{email, password}` → `{token, user}` |
| GET | `/api/v1/auth/me` | ✔ | current user |
| GET | `/api/v1/properties` | optional | `q, min_price, max_price, bedrooms (min), property_types[], status, sort (newest·price_asc·price_desc·bedrooms), page, per_page (≤50)` → `{data, meta:{page, per_page, total, total_pages, next_page}}` |
| GET | `/api/v1/properties/:id` | optional | ETag / 304 support |
| GET | `/api/v1/watchlist` | ✔ | newest first |
| POST | `/api/v1/watchlist` | ✔ | `{property_id}`; 201 when new, 200 if already saved |
| DELETE | `/api/v1/watchlist/:property_id` | ✔ | 204 |
| WS | `/cable?token=JWT` | optional | channel `PropertyUpdatesChannel` |

Every error uses the same shape: `{"error": {"status": 422, "message": "...", "details": {...}}}`.

## Design notes

**Schema & indexing**: `users`, `properties`, and `watchlist_items` (a unique `(user_id, property_id)` index enforces one save per property and serves user lookups). `properties` has B-tree indexes on `price`, `bedrooms`, and `property_type`; a composite `(status, property_type, price)` index for the most common filter combination; `(status, created_at)` for the default sort; and **pg_trgm GIN** indexes so `ILIKE '%term%'` on suburb and address can use an index. Check constraints block negative prices and bedroom counts.

**No N+1 queries**: search results get their `watched` flags from one `WHERE property_id IN (...)` query, and the watchlist uses `includes(:property)`. Both are enforced by specs that count queries.

**Search**: `PropertySearch` is a query object that validates input, so bad filters return a 422 instead of a 500. It also caches the expensive `COUNT(*)` for one minute, keyed by the filters plus `MAX(updated_at)`, so an edit invalidates it.

**Authentication**: stateless HS256 JWTs signed with `secret_key_base` that expire after 24 hours. WebSockets can't send headers, so the token goes in the `/cable?token=` query string. Anonymous sockets get public updates only.

**Real-time**: `after_update_commit` enqueues `PropertyChangeBroadcastJob` only when `price` or `status` changes. The job broadcasts once to `properties:updates`, which updates every visible card, and once to each watcher's `watchlist:user_<id>` stream, which shows the toast. Redis is the cable adapter, so changes made from the console or rake tasks reach browsers.

**Rate limiting**: Rack::Attack allows 300 requests per 5 minutes per IP across the API and 5 logins per 20 seconds per IP. Throttled requests get a JSON 429 with `retry-after`.

**HTTP caching**: `GET /properties/:id` uses `stale?`, which returns an ETag and Last-Modified and answers a matching request with 304.

**Frontend state**: three contexts. Auth holds the token and user. Watchlist uses a reducer with optimistic add and remove and rolls back if the request fails. Notifications holds the toasts. Search state lives in the `usePropertySearch` reducer hook, which aborts stale requests with `AbortController` and removes duplicates across pages.

**Rendering performance**: `PropertyCard`, `SearchFilters`, and `Header` are wrapped in `React.memo`. Callbacks are kept stable with `useCallback` and refs, and each card gets a boolean `isWatched`, so saving one card re-renders only that card. Text search is debounced and the filter object is memoised. Infinite scroll uses an `IntersectionObserver` with a 400px margin, and the observer is rebuilt after each page so a tall screen keeps loading.

**Deployment**: everything is configured through environment variables (`DATABASE_URL`, `REDIS_URL`, `SECRET_KEY_BASE`, `CORS_ORIGINS`, `FORCE_SSL`; see `backend/.env.example`). In production, move the broadcast job to Sidekiq or Solid Queue, serve `frontend/dist` from a CDN, and run ActionCable behind the same load balancer.

**Possible next steps**: saved searches with alerts, location radius search (latitude and longitude are already stored, and PostGIS could be added), cursor-based pagination for very deep scrolling, and refresh tokens.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `rbenv: command not found` | Run `source ~/.zshrc` or open a new Terminal tab |
| `ruby -v` still shows 2.6 (the system Ruby) | `rbenv global 3.3.6`, then open a new tab |
| `pg` gem won't build | See the note in Part 2 |
| `could not connect to server` / `PG::ConnectionBad` | `brew services restart postgresql@16` |
| `role "xxx" does not exist` | `createuser -s $(whoami)` |
| `Redis::CannotConnectError`, or the header says **Offline** | `brew services start redis` |
| Port 3000 or 5173 already in use | `lsof -i :3000`, then `kill <PID>` |
| `rspec` complains about pending migrations | `bin/rails db:migrate` then `RAILS_ENV=test bin/rails db:prepare` |
| Frontend shows "Unable to reach the server" | Make sure `bin/rails server` is running on port 3000 |
| Want a clean slate | `bin/rails db:drop db:create db:migrate db:seed` |
