# comicreads

A Goodreads-style bookshelf for comic books. Search series through the Comic Vine API, save issues to your reading list, and track what you want to read, are reading, and have finished.

## Tech stack

- **Client:** React 19, React Router 7, Tailwind CSS 4, Vite (`client/`)
- **Server:** Node.js, Express 5, PostgreSQL via `pg` (`server/`)
- **Data:** [Comic Vine API](https://comicvine.gamespot.com/api/) for series and issue metadata

## Getting started

### Prerequisites

- Node.js (with `node --test` support)
- PostgreSQL
- A Comic Vine API key

### Server

Create `server/.env`:

```env
DATABASE_URL=postgres://user:password@localhost:5432/panelhaus
COMIC_VINE_API_KEY=your-comic-vine-key
AUTH_SECRET=a-long-random-string
PORT=3000
# PGSSL=false   # uncomment for a local Postgres without SSL
```

Then load the schema and start the API:

```sh
cd server
npm install
psql "$DATABASE_URL" -f db/schema.sql
npm run db:test   # optional: check the database connection
npm run dev
```

### Client

```sh
cd client
npm install
npm run dev
```

Vite proxies `/api` to `http://localhost:3000`.

### Tests

```sh
cd server
npm test
# Also run the database tests against a throwaway database (the schema is applied to it):
TEST_DATABASE_URL=postgres://localhost:5432/panelhaus_test PGSSL=false npm test

cd client
node --test src/utils/*.test.js
npm run lint
```

## Current features

- Sign up and log in with a session cookie
- Browse and search series through Comic Vine, plus a page for each series
- Writer credits beneath series cards on the Browse page
- A reading list per issue (want to read, reading, finished), including adding a whole series at once
- A page for each issue, and status buttons on every issue of a series page
- Removing issues from your list
- A profile page where you can change your name and email
- A home page that pulls from your list: shelves, currently reading and up next
- Ratings and reviews on issue and series pages: 1–5 stars with optional Story and Art scores, written reviews with a spoiler toggle, averages and counts, and each issue's average on its series page

## Roadmap

Items marked ★ are core Goodreads features.

### 1. Ratings & reviews ★

- [x] 1–5 star rating per issue and per series, with separate Story and Art scores
- [x] Written reviews with a spoiler toggle
- [x] Average rating and rating count on series and issue pages
- [x] New table: `reviews` (user, comic or series, rating(s), text, timestamps)

### 2. Shelves

- [ ] Custom shelves you name yourself, like "Spider-Verse" or "Favorites" (Pull list and Dropped can come back as real shelves)
- [ ] Mark a whole series read or unread in one click
- [ ] Read dates you can edit, plus re-reads
- [ ] Sorting and filtering on the list page: by date added, rating, publisher or year
- [ ] New tables: `shelves` and `shelf_items`

### 3. Reading progress & stats

- [ ] **2026 Challenge:** a goal you set yourself, counted from `finished_at`
- [ ] **Activity history:** a real `activity` table so Recent Activity stops being sample data and keeps more than the latest change
- [ ] **Year in Comics:** issues read, top publishers, creators and characters, pages read
- [ ] Up Next using Comic Vine's issue numbers, not issue titles

### 4. Comic-specific features

- [ ] **Reading orders:** curated or user-made orders for events, like the issues of *Secret Wars* in sequence across series
- [ ] **New This Wednesday and release calendar:** Comic Vine's `store_date` and `cover_date`, filtered to series you follow
- [ ] **Pull list:** follow a series and get new issues added automatically
- [ ] **Creator and character pages:** writers, artists and characters, each with their issues
- [ ] **Formats:** single issue versus TPB or omnibus, with "finished the TPB" marking issues #1–6 as read
- [ ] Variant covers

### 5. Social ★

- [ ] Public profile pages with shelves, reviews and stats, plus privacy settings (today's auth check blocks viewing anyone else's data)
- [ ] Friends or follows, plus a feed of what they're reading and rating
- [ ] Likes and comments on reviews
- [ ] User-made public lists ("Best Batman stories")
- [ ] New tables: `follows`, `review_comments`, `lists` and `list_items`

### 6. Discovery

- [ ] Recommendations: "readers who liked X also liked Y", from co-shelving and ratings
- [ ] Popular and trending series on the site, using the save counts the server already tracks (`findSaveCounts`)
- [ ] Browse by publisher, genre, era or creator
- [ ] A search bar in the header that works on any page

### 7. Account & infrastructure

- [ ] Profile settings (name, avatar, bio), password change and reset, delete account
- [ ] Import from Goodreads or League of Comic Geeks via CSV, and export
- [ ] **Store comic data locally:** cache Comic Vine results in the database (`comics` and `volumes` tables) to avoid rate limits and make ratings, stats and search fast
- [ ] Database migrations to replace the in-place `DO $$` patches in `schema.sql`
- [ ] Tests for the API and React components, plus CI
- [ ] Deployment

### Suggested order

1. The local comic data cache
2. Ratings and reviews
3. Activity history and the challenge
4. Custom shelves
5. Comic features: release calendar, pull list, reading orders
6. Social and public profiles
7. Recommendations

## Suggested code improvements

Ordered by priority. Tick items off as they land.

### Bugs

- [x] `updateStatus` can update the wrong saved issue: drop the `id = $2` branch and match only on `comic_vine_comic_id` (`server/models/readingListModel.js`)
- [x] Missing request bodies cause a 500: use `req.body ?? {}` in `addReadingListItem`, `changeReadingListStatus` and `updateUser`
- [x] Database SSL is always on, which breaks the README's local Postgres: make it depend on an env var such as `PGSSL` (`server/config/database.js`)
- [x] Malformed cookies return 500 instead of 401: guard `decodeURIComponent` in `parseCookies` (`server/controller/authController.js`)
- [x] `GET /auth/me` returns 200 `null` after the account is deleted: return 401 instead

### Security and robustness

- [ ] Login reveals which emails exist through timing: run `bcrypt.compare` against a dummy hash when the user is not found
- [ ] No rate limiting on login or register: add something like `express-rate-limit` on `/auth`
- [ ] Sessions cannot be revoked: add a `session_version` column checked in `verifySessionToken`
- [ ] Comic Vine requests have no timeout: pass `AbortSignal.timeout(...)` to `fetch` in `requestComicVine`
- [ ] Comic Vine fan-out and rate limits: `searchComics` fires up to 12 parallel requests; cache in-flight promises and throttle
- [ ] In-memory caches never evict: cap their size or add a TTL sweep (`server/services/comicVineService.js`)
- [ ] Demo users with fixed password hashes are seeded into every environment: move the seed to a dev-only file (`server/db/schema.sql`)
- [ ] `addItems` can fail on duplicate ids in one statement: dedupe in `addReadingListVolume` as well

### Cleanup

- [ ] Dead code in `userModel.js`: remove `findAll`, `findAllUsers` and `findUserById`
- [ ] Duplicated client logic: reuse `saveIssueStatus` in `ReadingListPage`, keep one `getIssueTitle`, and stop re-exporting `readJson` from `useReadingList.js`
- [ ] `RecentActivity` shows hard-coded sample data: hide it until the activity table exists
- [ ] `.DS_Store` files are committed: remove them and add `.DS_Store` to `.gitignore`
- [ ] Reading-list routes and the auth cookie path are only partly tested (missing bodies, malformed cookies, deleted accounts): cover successful requests plus expired and tampered cookies, and mention `npm test` in the server setup
