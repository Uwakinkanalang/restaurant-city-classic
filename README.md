# Restaurant City Classic

An original browser-based restaurant management and decorating game inspired by classic social restaurant simulators. It uses original implementation and presentation and does not include EA/Playfish source code or proprietary assets.

## Run locally

Requires Node.js 22+ and PostgreSQL.

```sh
npm install
DATABASE_URL="postgresql://..." npm start
```

Open http://localhost:8080. The app can still be played without a database using local browser storage, but player accounts, cloud saves, friends, restaurant visits and the global leaderboard require `DATABASE_URL`.

## Gameplay systems

- Build an isometric restaurant with tables, chairs, kitchen stations and decorations.
- Place, move and sell furniture; moving highlights the selected item and selling returns half the purchase price.
- Seat guests, route them around furniture, take orders, prepare meals and collect payment.
- Manage eleven recipes, including espresso, strawberry waffles, herb-roasted chicken and tropical fruit bowls, ingredient stock and the stations required to cook each dish. A rotating daily featured dish attracts more orders and pays a bonus.
- Set individual dish prices, view estimated margins, and balance order revenue against guest happiness.
- Unlock the oven, fryer, blender and espresso machine as the restaurant levels up.
- Welcome regulars, food critics, VIPs, family groups, celebrity guests, food bloggers and travel critics, each with different patience and tip behavior. Guest traffic scales with restaurant progress.
- Track live customer orders, service status, daily progress and a changing restaurant star rating.
- Hire and dismiss cooks, waiters and cleaners; staff provide service bonuses and receive daily wages.
- Complete rotating daily goals, special contracts and 12 long-term quests for bonus coins.
- Earn seven guest-service achievements up to 1,000 customers, plus customer reviews, reputation, levels and restaurant expansions.
- Create player accounts with email and password; passwords are salted and hashed on the server.
- Sync restaurant progress to PostgreSQL cloud saves and restore it on another device.
- Add friends by username, accept friend requests, see friends' online status, visit their saved restaurant layouts, leave friend-only guestbook notes, send limited ingredient gifts and review recent visitors.
- Compete on the global restaurant leaderboard.
- Rename, pause, expand, back up and restore your restaurant.

## Backend

- Node.js HTTP server with PostgreSQL via `pg`.
- Repeatable, idempotent SQL migration in `migrations/001_init.sql` (`npm run migrate`).
- `rc_players`, `rc_sessions`, `rc_saves`, `rc_friendships`, `rc_restaurant_visits`, `rc_guestbook_entries`, and `rc_gifts` tables.
- HttpOnly session cookies, 30-day sessions, salted scrypt password hashes, atomic account creation, parameterized SQL and request-size checks.
- Dedicated sign-in/registration throttling plus general API throttling, a bounded rate-limit cache, and a strict Content Security Policy with security headers.
- PostgreSQL connections and migrations explicitly use `sslmode=verify-full` when normalizing legacy SSL aliases.
- Cloud saves validate furniture placement, duplicate tiles, staff, inventory and customer reviews; version checks protect against overwriting another device's progress.
- Local save recovery sanitizes malformed values, and customer seats are reserved globally so two guests cannot use the same chair or sofa spot.
- Railway deploys the Dockerfile and reads the Neon connection from the `DATABASE_URL` environment variable.

## Discord integration

- Discord OAuth2 account linking uses `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and the exact callback URL in `DISCORD_REDIRECT_URI`.
- Barracks server discovery uses `DISCORD_BOT_TOKEN` and `DISCORD_GUILD_ID`. The bot must have the Server Members intent enabled and access to the target guild.
- Level-up channel announcements can use `DISCORD_GAME_WEBHOOK_URL`.
- Barracks-Bot read-only commands use `DISCORD_BOT_API_SECRET`; set the same long random secret in the game service and bot service, plus `GAME_API_URL` on the bot.
- OAuth links a Discord identity to one restaurant account. It does not grant access to a user's private Discord Friends list; supported community discovery is based on linked members of the configured Barracks server.

### Required Railway environment variables

Set these on the `restaurant-city-classic` service (never commit the secret values):

- `DISCORD_CLIENT_ID` — Discord OAuth2 application client ID.
- `DISCORD_CLIENT_SECRET` — Discord OAuth2 client secret.
- `DISCORD_REDIRECT_URI=https://restaurant-city-classic-production.up.railway.app/api/discord/callback` — add this exact URL under the application's OAuth2 Redirects.
- `DISCORD_BOT_TOKEN` — Barracks-Bot token; enable the Server Members intent in the Discord Developer Portal.
- `DISCORD_GUILD_ID` — Barracks server ID used for linked-member discovery.
- `DISCORD_BOT_API_SECRET` — long random shared secret; set the same value as `GAME_API_SECRET` on Barracks-Bot.
- `DISCORD_GAME_WEBHOOK_URL` — optional Discord channel webhook for restaurant level-up notices.

## Validation

GitHub Actions checks JavaScript syntax, verifies HTML/game references and game data tables, runs HTTP smoke tests for health, account fallback, static assets, security headers, 404 handling and path-traversal protection, then starts an isolated PostgreSQL service to exercise registration, cloud-save conflicts, friend requests, guestbooks, restaurant visits, one-time gift claims and the leaderboard. A Playwright browser run also checks visible keyboard focus, reduced-motion controls, pause/resume, menu pricing, pantry purchases, furniture placement, staff hiring and the team-builder quest, furniture moving/selling, guest arrival, order completion, customer reviews, account registration, cross-device cloud restore, leaderboard ranking, 390px mobile and 768px tablet viewport overflow checks, friend requests with live online presence, walking around a friend's restaurant with keyboard/touch controls and a mobile overflow check, guestbook posts, ingredient gifting/claiming, recent visitor activity and return navigation.

Run the local smoke tests with:

```sh
npm test
```

## Still in development

This is an actively developed original game and is not feature-complete or at parity with the original Restaurant City. Automated PostgreSQL and Playwright gameplay checks are in place; remaining work includes expanded gifting/trading, deeper live multiplayer interactions, more seasonal events and original character/furniture animations, accessibility polish, manual cross-device QA and gameplay balancing.
