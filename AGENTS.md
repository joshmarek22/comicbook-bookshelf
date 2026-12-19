# AGENTS.md: comicreads
 
These are the project rules for **every AI coding tool** used on this repo (Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot, and others). "You" means whichever AI agent is reading this. This file is the single source of truth. Tool-specific files (`CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`) only point here. Don't put rules in them.
 
## Project
**comicreads** is a Goodreads-style bookshelf for comic books. Readers search series and issues through the **Comic Vine API**, save issues to a reading list (want to read / reading / finished), and rate and review issues and series.
 
- **Client** (`client/`): React 19, React Router 7, Tailwind CSS 4, Vite. Plain JavaScript (`.js` / `.jsx`).
- **Server** (`server/`): Node.js, Express 5, ES modules, PostgreSQL (hosted on Neon) via `pg`, `bcryptjs`, `dotenv`. Plain JavaScript.
- The app used to be called **PanelHaus**. Use "comicreads" in anything new. Don't rename existing `panelhaus` identifiers (the `panelhaus_session` cookie, database names in docs and tests) unless asked, because renaming the cookie logs every user out.
- The roadmap and the list of known bugs are in `README.md`. Check it before starting a feature or fix.
 
## README roadmap
- `README.md` has checkbox lists under **Roadmap** and **Suggested code improvements**.
- When your change fully finishes an item, tick it (`- [ ]` → `- [x]`) in the same change.
- Only tick items that are completely done. If you finish part of one, leave it unticked and say what's left.
- Don't reword, reorder, add, or delete items unless asked.
- When a feature lands, add it to **Current features** in one short line.
 
## Commands
The package manager is npm. Client and server each have their own `package.json`, so run commands from the right folder.
 
**Server** (`cd server`)
- Dev: `npm run dev` (runs `node --watch server.js`)
- Start: `npm start`
- Tests: `npm test` (uses `node --test`)
- Database tests: `TEST_DATABASE_URL=... PGSSL=false npm test`
- Check the database connection: `npm run db:test`
 
**Client** (`cd client`)
- Dev: `npm run dev` (Vite on :5173; it proxies `/api` to `http://localhost:3000`)
- Build: `npm run build`
- Lint: `npm run lint`
- Tests: `node --test src/utils/*.test.js`
 
When you change code, run the tests and lint for the side you changed, and fix anything you broke.
 
## Shape the problem first
Before writing or changing any code for a fix or feature, explain the problem and your plan back to me, then **wait for my OK**. Use this format:
 
1. **The issue:** what's wrong or what's being asked, in plain words. Say what's happening now and what should happen instead.
2. **Root cause:** why it's happening, with the files and functions involved (e.g. `server/models/readingListModel.js` → `updateStatus`). If you're not sure, say so and say what you'd check.
3. **Proposed solution:** what you'll change and how, step by step. If there's more than one reasonable approach, give 2–3 options with trade-offs and recommend one.
4. **Files to change:** a list of the files you expect to touch.
5. **Risks & side effects:** what else this could affect, such as API shape, database schema, other pages, existing data, or the session cookie.
6. **How we'll know it works:** the tests you'll add or run, and how to check it by hand.
7. **Questions:** anything you need me to decide before starting.
 
Rules:
- Don't write code until I confirm the plan. If I change the plan, restate the updated version briefly before starting.
- Keep it short, normally under 15 lines. Use plain language and explain any jargon.
- Skip this only for trivial changes (typos, renaming one variable, a one-line obvious fix) or when I say "just do it."
- When running on your own without me (a background or cloud agent, an assigned issue, a CI job), you can't wait for my OK. Put this same write-up at the top of the pull request description, or at the top of your final message, before the changes.
- After finishing, say whether the final solution differed from the plan and why.
 
## How to work
- Make small, focused changes. Touch only what the task needs.
- Don't refactor, rename, reformat, or "clean up" unrelated code.
- Follow the patterns in the files around your change. This codebase is consistent, so copy what's there.
- If a requirement is unclear or a change would be large, ask before writing code.
- Keep explanations short: what changed and why.
- Don't change API routes, response shapes, or the database schema without saying so clearly.
 
## JavaScript (both sides)
- This is **plain JavaScript, not TypeScript**. Don't add TypeScript, `.ts` files, or type packages unless asked.
- Treat types strictly anyway. Check types at every boundary (request bodies, query params, route params, API responses, `localStorage`) with `typeof`, `Number.isSafeInteger`, `Array.isArray`, and similar checks. Never trust incoming data's shape.
- Use ES modules (`import` / `export`). On the server, always include the `.js` extension in relative imports.
- Use `async/await`, not `.then()` chains.
- Use `const` by default and `let` only when you reassign. Never use `var`.
- Use `??` and `?.` for defaults and optional values, as the code already does (`req.body ?? {}`).
- Write a short comment above any non-obvious function saying what it returns or why it exists. Don't write comments that just repeat the code.
 
## Style
- **Server:** semicolons, single quotes, 2-space indent, trailing commas in multi-line lists.
- **Client:** **no semicolons**, single quotes, 2-space indent.
- `camelCase` for variables and functions, `PascalCase` for components, `UPPER_SNAKE_CASE` for constants (`MAX_BODY_LENGTH`).
- Components go in `PascalCase.jsx`. Utilities and hooks go in `camelCase.js` (`readingListApi.js`, `useReviews.js`).
- Use early returns instead of deeply nested `if`s.
- Don't disable ESLint rules to make errors go away.
 
## Client (React)
- Function components and hooks only.
- File layout:
  - `pages/`: route-level pages
  - `components/<area>/`: UI grouped by feature (`reviews/`, `reading/`, `auth/`, `layout/`)
  - `hooks/`: data hooks (`useReviews`, `useReadingList`)
  - `utils/*Api.js`: `fetch` calls
  - `utils/*.js`: pure helpers, each with a `*.test.js` beside it
  - `context/`: React context
- Keep components presentational. Put fetching and state in a hook, and put API calls in `utils/*Api.js`.
- Every API call goes through `readJson(response, fallbackMessage)` from `utils/http.js`. Never call `response.json()` directly.
- Send `credentials: 'include'` on requests that need the session.
- In `useEffect` fetches, use an `AbortController` and ignore `AbortError`, as `useReviews` does.
- Get the signed-in user from `useCurrentUser()`. Wrap protected pages in `<RequireAuth>` in `App.jsx`.
- Style with Tailwind using the theme tokens in `index.css` (`bg-surface`, `text-ink`, `text-muted`, `text-brand`, `rounded-card`, `shadow-panel`, and so on). Don't hardcode hex colors or add new CSS files.
- Keep components accessible: real `<button>`s, labels on inputs, `aria-label` on icon-only controls, and keyboard support (see `StarInput`).
- Never use `dangerouslySetInnerHTML`. React escapes text already, so render review text as text.
 
## Server (Express)
- Layers: **routes** (`routes/`, paths and middleware only) → **controllers** (`controller/`, validation and HTTP) → **models** (`models/`, SQL only) → **services** (`services/`, Comic Vine calls).
- Put SQL only in `models/`. Put `fetch` to Comic Vine only in `services/` and `config/externalApi.js`.
- All routes live under `/api/v1/`. Add a comment above each route with its method and full path, as the existing routers do.
- Validate input in the controller before calling a model:
  - Use `req.body ?? {}` so a missing body never causes a 500.
  - Check ids with a positive-integer check like `getPositiveInteger`.
  - Bound `limit` and `offset`, and cap string lengths.
  - Return `400` with `{ error: 'message' }` for bad input.
- Error JSON is always `{ error: string }`. For expected failures, throw an `Error` with `statusCode` set, or return the status directly. Let unexpected errors reach `middleware/errorHandler.js`, which hides the message on a 500.
- Status codes: 400 validation, 401 not signed in, 403 wrong user, 404 not found, 409 conflict (Postgres `23505`), 502/503 Comic Vine problems.
- Express 5 passes rejected promises from async handlers to the error handler, so don't wrap handlers in `try/catch` just to call `next(err)`.
- Controllers convert database rows (snake_case) into API JSON (camelCase), as `toReviewJson` does. Never send raw rows or `password_hash`.
 
## Database (Postgres on Neon, `pg`)
- **Always use parameterized queries** (`$1, $2, ...`). Never put user input into SQL with template literals or concatenation. Only interpolate constant column lists (`${REVIEW_COLUMNS}`) and fixed SQL fragments.
  ```js
  // ✅
  await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
  // ❌
  await pool.query(`SELECT * FROM users WHERE id = ${userId}`);
  ```
- Use the shared pool from `config/database.js`. Never create another `Pool` or `Client`.
- Neon: `DATABASE_URL` should be Neon's **pooled** connection string. SSL is on unless `PGSSL=false`, which is only for local Postgres.
- Select named columns through the column-list constants, not `SELECT *`.
- Use `ANY($1::bigint[])` for id lists, and handle the empty list before querying.
- Wrap multi-step writes that must succeed or fail together in a transaction (`pool.connect()`, then `BEGIN` / `COMMIT` / `ROLLBACK`, then `client.release()` in `finally`).
- Schema changes go in `server/db/schema.sql` and must be safe to re-run (`IF NOT EXISTS`, guarded `DO $$` blocks). Mention every schema change in your summary.
 
## Auth & security
- Sessions are HMAC-signed cookies (`panelhaus_session`), created and checked in `controller/authController.js`. Don't add JWT libraries or another session system.
- Use `requireAuth` on any route that reads or changes a user's data, and `optionalAuth` where signing in only adds extra data.
- `requireAuth` treats the `:userId` and `:id` route params as account ids and returns 403 when they don't match the session. Name other params specifically (`:comicId`, `:volumeId`, `:comicVineComicId`).
- Always use the user id from `req.user.id`, never from the request body.
- Hash passwords with `bcryptjs` (cost 12). Never log, return, or compare passwords or hashes yourself.
- Cookies stay `httpOnly`, `sameSite: 'lax'`, and `secure` in production.
- Secrets (`DATABASE_URL`, `COMIC_VINE_API_KEY`, `AUTH_SECRET`) come only from `process.env`. Never hardcode them, log them, or send them to the client. Add any new env var to the README's `.env` example. Never commit `.env`.
- The Comic Vine API key stays on the server. The client only calls `/api/v1/...`, never Comic Vine directly.
- Never log cookies, tokens, request bodies with passwords, or users' emails.
- Treat everything from Comic Vine as untrusted too. Check that fields exist before using them.
 
## Dependencies
- **Don't add npm packages without asking first.** Use the standard library (`node:crypto`, `node:test`, `fetch`, `AbortSignal.timeout`), existing dependencies, or a few lines of code.
- If a package really is needed, say why and pick a well-maintained one. Install it in the right folder (`client/` or `server/`).
- Don't upgrade, remove, or move existing dependencies unless the task requires it. Don't hand-edit lockfiles.
 
## Testing
- Use the built-in `node:test` runner with `node:assert/strict`. Don't add Jest, Vitest, or other test libraries.
- Client: pure logic goes in `utils/`, with tests in `utils/<name>.test.js`.
- Server: tests go in `server/test/`. Route tests start an Express app on port 0 and call it with `fetch`. Tests that need the database only run when `TEST_DATABASE_URL` is set.
- Add or update tests whenever you change validation, models, or utils.
 
## Definition of done
Before saying a task is finished, check each item and report anything you couldn't do:
1. **Scope:** only the files the task needed changed, and nothing unrelated got reformatted.
2. **Tests:** you added or updated tests for changed validation, models, or utils, and the tests pass (`npm test` in `server/`, `node --test src/utils/*.test.js` in `client/`).
3. **Lint:** `npm run lint` passes in `client/` if you touched the client.
4. **Build:** `npm run build` succeeds in `client/` if you changed imports, routes, or config.
5. **Security:** SQL is parameterized, protected routes use `requireAuth`, no secrets or personal data are logged, and errors don't leak internals.
6. **Schema:** any database change is in `server/db/schema.sql` and safe to re-run.
7. **Config:** any new env var is added to the README's `.env` example.
8. **Dependencies:** you added no new packages, or you asked first.
9. **API changes:** any change to routes, response shapes, or shared behavior is called out in your summary.
10. **README:** finished roadmap or improvement items are ticked.
11. **Cleanup:** no leftover `console.log`, commented-out code, or TODOs you created.
12. **Plan:** the change matches the plan I approved. If it doesn't, explain what changed and why.
13. **Summary:** a few lines on what changed, why, and how to test it.
 
## Code review
When reviewing a pull request or a diff (whatever tool you are), flag these as problems:
- **Security (always flag):**
  - SQL built with template literals or concatenation that contain non-constant values
  - A route that reads or changes user data without `requireAuth`
  - A user id taken from `req.body` instead of `req.user.id`
  - Logged or returned secrets, cookies, passwords, hashes, or emails
  - `dangerouslySetInnerHTML`
  - Comic Vine called from the client, or the API key exposed
- **Correctness:**
  - A handler that reads `req.body` without `?? {}`
  - Ids not checked as positive integers
  - Unbounded `limit`/`offset`, or unlimited string lengths
  - A route param named `:id` or `:userId` that isn't an account id (it trips `requireAuth`'s 403 check)
  - A multi-step write not in a transaction
  - A `useEffect` fetch without an `AbortController`
- **Conventions:**
  - `response.json()` used instead of `readJson`
  - SQL outside `models/`, or `fetch` to Comic Vine outside `services/`
  - Raw snake_case rows sent to the client
  - Hardcoded colors instead of theme tokens
  - A new `Pool`
  - Mixed semicolon style (server uses them, client doesn't)
- **Process:**
  - A new npm dependency (ask whether it's needed)
  - Schema changes not in `schema.sql`
  - Missing tests for changed logic
  - Finished README items left unticked
- Don't comment on pure formatting that ESLint already handles, or ask for TypeScript.
- Explain why each issue matters and suggest the fix in the repo's existing style.
 
## Don't
- Don't convert files to TypeScript or add a build step to the server.
- Don't leave `console.log` debugging in. (`errorHandler` and the startup log are the only intended logs.)
- Don't commit `.DS_Store`, `.env`, `node_modules/`, or `dist/`.
- Don't call Comic Vine in a loop without limits, because it rate-limits. Reuse the caches in `comicVineService.js`.
 
## About these instruction files
- `AGENTS.md` (this file) holds all the rules. To change a rule, edit it here.
- `CLAUDE.md`, `GEMINI.md`, and `.github/copilot-instructions.md` only point to this file. Don't copy rules into them, or the copies will drift apart.
- If a rule here conflicts with a tool's default behavior, follow this file.
 