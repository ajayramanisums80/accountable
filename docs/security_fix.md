# Security fixes after the code reviews

Two code reviews against `docs/REVIEW.md` found security issues:
- **the first review**, of the build, found that the backend answered to any host name;
- **the second review**, of the first fixes, found that wildcard host names broke saving, and that the origin check was looser than it should be.

This file gives each issue's details and its fix. It ends with how to publish the app under a real domain name without breaking these checks.

## The setting in one line

Accountable is built to run on one computer for one person (spec 1.1). The backend listens only on `127.0.0.1:8000`, and Vite only on `localhost:5173`, so nothing outside the computer can reach either. The issues below are about **other websites open in the same browser** reaching the app through that browser.

## How a request is checked now

In `backend/main.py`, every request passes these steps in order:

1. **Host check.** Starlette's `TrustedHostMiddleware` answers only to `localhost`, `127.0.0.1` and the names in `ACCOUNTABLE_ALLOWED_HOSTS`. Anything else gets `400 Invalid host header`.
2. **CORS.** Off unless `ACCOUNTABLE_CORS_ORIGINS` lists origins. When it does, Starlette's `CORSMiddleware` lets exactly those origins call the API:
   - methods GET, POST, PUT, PATCH and DELETE;
   - only the `Content-Type` header;
   - no cookies or credentials.
3. **Origin check** (`refuse_other_sites`). A POST, PUT, PATCH or DELETE whose `Origin` header isn't the app's own page, or a listed CORS origin, gets 403: "Changes can only be made from Accountable's own page."
4. **Unexpected errors** (`answer_unexpected_errors`). Any error in a route answers 500 with a plain message, and the details go to the server's log, never to the page.

Vite has its own host check, which reads the same `ACCOUNTABLE_ALLOWED_HOSTS` with the same rules (`frontend/allowedHosts.ts`).

## First review

### Issue 1: the backend answered to any host name (DNS rebinding)

**What was wrong.** The backend served every request, whatever host name it was sent to. A browser only stops one site from reading another site's answers when their names differ. A DNS-rebinding attack gets around that like this:

1. The user opens a page at `attacker.example`, for example from a link.
2. The attacker's DNS server first answers with its own address, then switches `attacker.example` to `127.0.0.1`.
3. The page asks for `http://attacker.example:8000/api/contacts`. The browser now sends that to the user's own computer, and treats the answer as coming from the page's own site, so the page can read it.

**What could leak.** Everything the API returns: every contact's name, email, phone and job title, the organizations, the deals and their values, and every note. The page could also change or delete data.

**How likely.** Low. It needs the user to visit a hostile page while Accountable is running, and the attacker has to know the port. Recent Chrome versions ask before a public site can reach the local network, which blocks most of this. Firefox and Safari, which the spec also supports, protect less.

**The fix.** The host check (step 1 above). The rebinding page sends `Host: attacker.example:8000`, so it's refused before any data is read. Vite already refused unknown names, and now reads the same setting, so one setting opens both servers to a real domain name.

**Tests:**
- `test_only_the_apps_own_host_names_are_answered`;
- `test_a_published_domain_is_answered_once_it_is_allowed`;
- by hand: with no setting, Vite answered `localhost` with 200 and `crm.example.com` with 403; with `ACCOUNTABLE_ALLOWED_HOSTS=crm.example.com`, it answered both with 200.

### Related change: changes from other websites are refused

**What was there.** The browser already stopped most cross-site changes, though not because of anything in the app:
- the API only reads JSON bodies, and a plain form can't send JSON;
- PUT, PATCH, DELETE and JSON POSTs from another site need the server's permission first (a CORS preflight), which the backend never gave.

That was protection by accident. A future route that took a form, or one with no body, would have been open.

**The fix.** The origin check (step 3 above). Browsers send an `Origin` header with every POST, PUT, PATCH and DELETE, naming the site whose page sent it. Requests with no `Origin`, such as the end-to-end tests, `curl` and scripts, still work. Reading data (GET) isn't affected, and the browser already keeps other sites from reading the answers.

### Related change: CORS off by default, set in one place

**What was there.** No CORS setup at all. That was the safe choice, but nothing said how to let a second site use the API, and doing it by hand risks the usual mistake of allowing `*`.

**The fix.** `ACCOUNTABLE_CORS_ORIGINS` (step 2 above). It's empty by default, which is right for the way the app runs now: the page calls `/api` on its own origin, and Vite passes the calls on to the backend.

### Hardening done at the same time

- **No error details sent to the page.** An unexpected error answers `500` with `{"message": "Something went wrong on the server, and nothing was saved. Try again.", "details": {}}`.
- **Deal values have an upper limit** of $1,000,000,000,000, in the backend and the form. Before, a huge value sent to the API crashed the save.

## Second review

### Issue 2: wildcard host names broke saving, and a bare `*` switched the host check off

**What was wrong.**
- Starlette's host check accepts a wildcard such as `*.example.com`. The first origin check only compared exact names, so with a wildcard the app at `sales.example.com` loaded (200), but every save from its own page was refused (403).
- A bare `*` would have passed every host name, which undoes the DNS-rebinding fix.
- Vite writes subdomain wildcards as `.example.com`, so the same setting meant different things to the two servers.

**The fix.**
- The setting is checked when each server starts (`backend/config.py` `check_hosts`, `frontend/allowedHosts.ts`). Allowed: a name such as `crm.example.com`, or `*.example.com` for its subdomains. Refused, with a plain message that stops the server starting:
  - a bare `*`;
  - anything with `https://`, a port, a path or a space;
  - a `*` anywhere but the start.
- For Vite, `*.example.com` is turned into `.example.com`. Vite's form also lets in `example.com` itself. The backend still refuses that name unless it's listed too, so data stays protected.
- The origin check no longer looks at the host list at all (see issue 3), so a wildcard works for both checks.
- `ACCOUNTABLE_CORS_ORIGINS` is checked too. Each entry must be a full `http` or `https` origin with no path and no wildcard.

**Tests:**
- `test_a_wildcard_allows_subdomains_for_both_checks`;
- `test_host_settings_that_would_weaken_the_check_are_refused`;
- `test_cors_settings_that_arent_exact_origins_are_refused`;
- `allowedHosts.test.ts`;
- by hand, with Vite on a spare port:
  - with `*.example.com`, it answered `sales.example.com` (200) and refused `attacker.example` (403);
  - with `*`, it refused to start, naming the setting.

### Issue 3: the origin check ignored the port and the scheme

**What was wrong.** The first origin check only compared the `Origin`'s host name with the allowed names. So:
- a page from any other program on `localhost`, such as `http://localhost:3000`, counted as the app's own page and could make changes. A probe confirmed the save went through (201);
- once published, a plain `http://` page on the app's domain would count as the HTTPS app. Someone able to tamper with unencrypted traffic could use that.

**How likely.** Low. It needs something already running on the computer, or control of the network. The DNS-rebinding attack was blocked either way.

**The fix.** The app's own page is now exactly the address the request was sent to: the `Origin` must equal the request's scheme plus its `Host` header. For example:
- through Vite's proxy, the page `http://localhost:5173` sends `Origin: http://localhost:5173`. The proxy keeps `Host: localhost:5173`, so the two match;
- behind a reverse proxy with HTTPS, the page sends `Origin: https://crm.example.com`, and the proxy passes on `Host: crm.example.com` and `X-Forwarded-Proto: https`. uvicorn takes the scheme from that header when the proxy runs on the same computer, so the two match.

Any other port, host name or scheme is another site and gets 403. A listed CORS origin is still let in.

**Test:** `test_another_port_or_scheme_is_another_site` covers `http://localhost:3000` and `http://127.0.0.1:5173` against the page at `localhost:5173`, and `http://` against the HTTPS app. All three get 403.

### Issue 4: with CORS on, an unexpected error lost its CORS headers

**What was wrong.** The 500 answer came from Starlette's outermost error layer, which sits outside CORS. A page on a listed origin got the 500 without CORS headers, so the browser hid it and showed a CORS error, not the message. This only mattered once a separate API domain is used.

**The fix.** Errors in the routes are now answered inside the CORS layer (step 4 above), so the answer carries its CORS headers. The details are logged once. The outer handler is kept as a last resort for an error in the middleware itself.

**Tests:** `test_an_unexpected_error_keeps_its_cors_headers`, and `test_an_unexpected_error_answers_in_the_error_format`, which also checks the details are logged once and not sent to the page.

## Publishing under a real domain name

> **Read this first.** Accountable has no sign-in (spec 1.1 leaves it out of the MVP). Anyone who can reach a published copy can read and change all of its data. The host and origin checks stop *other websites* from using *your browser* against the app. They don't stop a person who opens the address directly. Before publishing beyond your own computer, put the app behind something that asks who's there: a VPN or a private network such as Tailscale, or a reverse proxy with sign-in. Serve it over HTTPS.

`npm run dev` binds both servers to the local computer. So a published copy needs a reverse proxy, such as Caddy or nginx, **on the same machine**. The proxy takes requests for the domain name and passes them on. uvicorn only trusts a proxy's `X-Forwarded-Proto` header when the proxy connects from `127.0.0.1`, which is also why it must be on the same machine.

### Settings

| Setting | What it holds | Example | Read by |
|---|---|---|---|
| `ACCOUNTABLE_ALLOWED_HOSTS` | Host names to answer to, besides `localhost` and `127.0.0.1`. Comma-separated.<ul><li>Names only: no `https://`, no port, no path.</li><li>`*.example.com` allows every subdomain of `example.com`, but not `example.com` itself; list that separately.</li><li>A bare `*` is refused.</li></ul> | `crm.example.com` | backend and Vite |
| `ACCOUNTABLE_CORS_ORIGINS` | Other sites' pages allowed to call the API from a browser. Comma-separated.<ul><li>Full origins: scheme, name, and port if it isn't the usual one.</li><li>No path and no wildcards. A trailing slash is ignored.</li></ul> | `https://crm.example.com` | backend |

Both are read when the servers start, so restart after changing them. A setting that breaks the rules stops the server starting, with a message naming the setting and the entry.

### Case A (recommended): the page and the API on one domain

Here the page is at `https://crm.example.com/` and the API at `https://crm.example.com/api`. CORS isn't needed, because the page only calls its own origin.

1. Point the domain at the server: a DNS `A` (or `AAAA`) record for `crm.example.com`.
2. Set the host name before starting the app:
   - Mac or Linux: `export ACCOUNTABLE_ALLOWED_HOSTS=crm.example.com`
   - Windows (Command Prompt): `set ACCOUNTABLE_ALLOWED_HOSTS=crm.example.com`
   - Windows (PowerShell): `$env:ACCOUNTABLE_ALLOWED_HOSTS = "crm.example.com"`
3. Leave `ACCOUNTABLE_CORS_ORIGINS` empty.
4. Start the app with `npm run dev`.
5. Set up the reverse proxy on the same machine, with HTTPS and sign-in. It must pass the original `Host` header and set `X-Forwarded-Proto`. Without those, the origin check sees `http` where the page says `https`, and refuses every save.
   - **Caddy** does both by default:
     ```
     crm.example.com {
         basic_auth {
             # caddy hash-password gives the hash
             owner <password hash>
         }
         reverse_proxy /api/* 127.0.0.1:8000
         reverse_proxy 127.0.0.1:5173
     }
     ```
     (`basic_auth` was spelled `basicauth` before Caddy 2.8.)
   - **nginx**: add these to each `location`:
     ```
     proxy_set_header Host $host;
     proxy_set_header X-Forwarded-Proto $scheme;
     ```
6. Check it from another computer (add `-u owner:password` if you used basic auth):
   - `curl -i https://crm.example.com/api/health` gives `200`.
   - `curl -i -X POST https://crm.example.com/api/organizations -H "Origin: https://attacker.example" -H "Content-Type: application/json" -d "{\"name\":\"x\"}"` gives `403`.
   - The same with `-H "Origin: http://crm.example.com"`, a plain-HTTP page, also gives `403`.
   - On the server, `curl -i -H "Host: other.example" http://127.0.0.1:8000/api/health` gives `400`.
   - Open `https://crm.example.com` in the browser and add, edit and delete a record. Each one should save. If saves give 403, check step 5.

For a real deployment, build the frontend with `npm run build --workspace frontend` and have the proxy serve `frontend/dist`, in place of Vite's dev server. The backend's checks work the same way.

### Case B: the API on a domain of its own

Here the page is at `https://crm.example.com` and the API at `https://api.example.com`.

> The frontend doesn't support this yet: it always calls `/api` on its own origin. It needs a setting for the API's address first, read in `frontend/src/lib/api.ts`. The backend side is ready, and these are the steps once the frontend has that setting.

1. Allow both names: `ACCOUNTABLE_ALLOWED_HOSTS=crm.example.com,api.example.com`.
2. Allow the page's origin to call the API: `ACCOUNTABLE_CORS_ORIGINS=https://crm.example.com`.
3. Restart the app.
4. Check the preflight:
   ```
   curl -i -X OPTIONS https://api.example.com/api/organizations \
     -H "Origin: https://crm.example.com" \
     -H "Access-Control-Request-Method: POST" \
     -H "Access-Control-Request-Headers: content-type"
   ```
   The answer should be `200` and include `access-control-allow-origin: https://crm.example.com`. Run it again with `Origin: https://attacker.example`. That answer should have no `access-control-allow-origin` header.

### Adding another domain later

1. Add the name to `ACCOUNTABLE_ALLOWED_HOSTS`, separated by a comma, such as `crm.example.com,sales.example.com`. For many subdomains of one domain, `*.example.com` covers them all.
2. Only if pages on that domain call the API on a *different* domain (case B), add the page's full origin to `ACCOUNTABLE_CORS_ORIGINS`, such as `https://crm.example.com,https://sales.example.com`. In case A, leave it empty.
3. Point its DNS at the server, and add it to the reverse proxy and its HTTPS certificate.
4. Restart the app, then run the checks above with the new name.

### If something is refused

| What you see | Why | What to do |
|---|---|---|
| The server won't start: "ACCOUNTABLE_ALLOWED_HOSTS can't be \*" or "takes host names only" | An entry is a bare `*`, or has a scheme, port, path or space. | Use names such as `crm.example.com` or `*.example.com`. |
| The server won't start: "ACCOUNTABLE_CORS_ORIGINS takes full origins" | An entry has no scheme, has a path, or uses a wildcard. | Use `https://crm.example.com`. |
| `400 Invalid host header` | The name isn't allowed, or the proxy changed the `Host` header. | Add the name, check the proxy passes `Host` on, then restart. |
| Vite says "Blocked request. This host is not allowed." | Vite didn't see the setting. | Set `ACCOUNTABLE_ALLOWED_HOSTS` in the same terminal before `npm run dev`. |
| `403` "Changes can only be made from Accountable's own page." on every save | The page's origin doesn't match the request's address. Usually the proxy isn't sending `X-Forwarded-Proto`, or isn't on the same machine. | Fix the proxy (case A, step 5). In case B, add the page's exact origin to `ACCOUNTABLE_CORS_ORIGINS`. |
| The browser console reports a CORS error | The origin in `ACCOUNTABLE_CORS_ORIGINS` doesn't match exactly. | Check the scheme, the name and the port. |

## Still open, by design or for later

- **No sign-in.** Out of scope for the MVP (spec 1.1), and the main thing to add before any shared or public use.
- **No HTTPS of its own.** It comes from the reverse proxy when published.
- **No limit on request rates.** Not needed for one local user.
- **IPv6 address as the host name.** A literal IPv6 address such as `http://[::1]:8000` is refused. Use `localhost`.
