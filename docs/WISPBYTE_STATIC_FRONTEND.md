# Wispbyte static frontend migration

This branch is isolated from `main`. Do not deploy it over the running Molly server until the split is tested.

## Current architecture (verified on main)

- `index.js` starts Express and serves the complete `public/` directory with `express.static`.
- `webPortal.js` mounts Discord OAuth2, session handling, and the website API routes on the same Express app.
- The frontend uses same-origin paths such as `/api/dashboard/guilds`, `/api/auth/me`, and `/auth/discord`.
- The dashboard sends requests with `credentials: "same-origin"` and relies on the `molly_session` cookie and CSRF token.
- The OAuth callback is `/auth/discord/callback`.

## Hosting target

- Static frontend: Wispbyte Website (HTML, CSS, JS, images; HTTPS).
- Backend: existing Wispbyte Node.js server (Discord bot + Express + PostgreSQL).
- Keep the current production `main` branch and running service unchanged during development.

## Required before enabling a split frontend

1. Obtain a stable **HTTPS** public URL for the Express backend. A raw HTTP IP:port is not suitable for requests from an HTTPS static site (mixed-content blocking).
2. Choose the authentication topology:
   - Preferred: same-origin reverse proxy for frontend and backend routes; or
   - Explicit cross-origin setup with a fixed allowed frontend origin, credentialed CORS, `SameSite=None; Secure` cookies, CSRF/origin protections, and a deliberate OAuth post-login return URL.
3. Update all frontend relative API/auth routes consistently; do not blindly replace every leading slash because ordinary page navigation and static assets need different handling.
4. Audit every page in `public/`, not just `index.html` and `dashboard.html`. Preserve all referenced CSS, JavaScript, images, fonts, and media.
5. Test login/logout, session persistence, guild listing, dashboard reads/writes, forms, embeds, tickets, moderation, social/profile pages, and public pages before deploying.
6. Keep secrets and `.env` out of the static site archive and repository.

## Important security notes

- Never put `DISCORD_CLIENT_SECRET`, `TOKEN`, `DATABASE_URL`, or `WEB_SESSION_SECRET` in frontend files.
- The Discord OAuth callback and token exchange must remain server-side.
- Do not enable wildcard CORS with credentials.
- Do not change the production OAuth redirect URI until the new HTTPS backend URL is verified and registered in Discord Developer Portal.

## Current status

Planning and isolation branch created. No production files or runtime behavior have been changed. The frontend split is intentionally blocked on the HTTPS backend/authentication design above.
