<p align="center">
  <a href="#-quick-start">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/hero-dark.png">
      <img alt="Time Tracker: know where your hours go, bank the overtime. A self-hosted work hour tracker with a live timer, a month calendar, an overtime balance and an MCP server." src="docs/screenshots/hero-light.png" width="100%">
    </picture>
  </a>
</p>

<p align="center">
  <b>The small, self-hosted tracker for the hours you work.</b><br>
  Live timer · month calendar · overtime balance · days off · REST API · MCP server for AI assistants
</p>

<p align="center">
  <a href="#-quick-start"><b>Quick start</b></a> ·
  <a href="#-features"><b>Features</b></a> ·
  <a href="#-how-it-works"><b>How it works</b></a> ·
  <a href="#-configuration"><b>Configuration</b></a> ·
  <a href="#-rest-api"><b>API</b></a> ·
  <a href="#-mcp-server"><b>MCP</b></a> ·
  <a href="https://github.com/Kellojo/time-tracker/issues/new"><b>Report a bug</b></a>
</p>

<p align="center">
  <a href="https://github.com/Kellojo/time-tracker/actions/workflows/docker-image.yml"><img alt="Build" src="https://img.shields.io/github/actions/workflow/status/Kellojo/time-tracker/docker-image.yml?style=flat-square&label=build"></a>
  <a href="https://github.com/Kellojo/time-tracker/tags"><img alt="Release" src="https://img.shields.io/github/v/tag/Kellojo/time-tracker?style=flat-square&label=release&color=16a34a"></a>
  <a href="https://github.com/Kellojo/time-tracker/pkgs/container/time-tracker"><img alt="Docker image" src="https://img.shields.io/badge/ghcr.io-kellojo%2Ftime--tracker-2496ED?style=flat-square&logo=docker&logoColor=white"></a>
  <img alt="OIDC sign-in" src="https://img.shields.io/badge/auth-OIDC-44403c?style=flat-square">
  <img alt="MCP ready" src="https://img.shields.io/badge/MCP-ready-8b5cf6?style=flat-square">
</p>

<br>

## 👋 What is Time Tracker?

Time Tracker answers one question: **how much have I worked, and how much overtime do I have?**
Press start when you begin and stop when you're done, and the time lands on today. Fix a day by
typing `7h 30m`, see the whole month as a heatmap, and watch an all-time overtime balance that
you can spend on full or half days off.

There are no projects, clients or invoices. It's a personal log of worked hours with a REST API
and an MCP server, so a Home Assistant automation, an iOS Shortcut or Claude can start the timer
or tell you how your week looks. **It's one container and SQLite.** Sign-in goes through your
own OIDC provider.

<table>
  <tr>
    <td align="center" width="25%"><h3>⏱️</h3><b>One click</b><br><sub>The timer runs on the server, so it survives reloads, devices and closed tabs.</sub></td>
    <td align="center" width="25%"><h3>🏦</h3><b>Overtime bank</b><br><sub>Every minute over 8 hours is saved. Spend it on full or half days off.</sub></td>
    <td align="center" width="25%"><h3>🪶</h3><b>Tiny</b><br><sub>One Node process and SQLite. Back up by copying a folder.</sub></td>
    <td align="center" width="25%"><h3>🤖</h3><b>AI-ready</b><br><sub>Built-in MCP server, with API keys or OAuth through your identity provider.</sub></td>
  </tr>
</table>

## 🚀 Quick start

You need an OIDC provider (Pocket ID, Authentik, Keycloak, …) with a client whose callback URL
is `<your URL>/api/auth/callback/oidc`. Then:

```sh
docker run -d --name time-tracker -p 3000:3000 \
  -v time-tracker-data:/data \
  -e BETTER_AUTH_URL=http://localhost:3000 \
  -e BETTER_AUTH_SECRET=change-me-to-a-long-random-string \
  -e OIDC_ISSUER=https://auth.example.com \
  -e OIDC_CLIENT_ID=time-tracker \
  -e OIDC_CLIENT_SECRET=your-client-secret \
  ghcr.io/kellojo/time-tracker:latest
```

Open **http://localhost:3000**, sign in with your provider and press **Start timer**. That's it.

<details>
<summary><b>Docker Compose</b></summary>

<br>

```yaml
services:
  app:
    image: ghcr.io/kellojo/time-tracker:latest
    container_name: time-tracker
    restart: unless-stopped
    ports:
      - '3000:3000'
    environment:
      BETTER_AUTH_URL: https://time.example.com
      BETTER_AUTH_SECRET: change-me-to-a-long-random-string
      OIDC_ISSUER: https://auth.example.com
      OIDC_CLIENT_ID: time-tracker
      OIDC_CLIENT_SECRET: your-client-secret
    volumes:
      - time_tracker_data:/data

volumes:
  time_tracker_data:
```

The same file is in the repository as [`compose.yml`](compose.yml). To update, run
`docker compose pull && docker compose up -d`.

</details>

<details>
<summary><b>From source</b></summary>

<br>

Needs Node 22 or newer.

```sh
npm ci
cp .env.example .env   # set BETTER_AUTH_*, OIDC_* (or DEV_AUTH_BYPASS=true locally)
npm run dev            # development server with hot reload
# or
npm run build && npm start
```

</details>

> [!IMPORTANT]
> `BETTER_AUTH_URL` must be the exact URL you open in the browser. Sign-in redirects, the MCP
> endpoint and the URLs on the Connect page are all built from it.

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>⏱️ Live timer and today</h3>
      Start and stop with one button; the time is booked on today when you stop. The day card
      shows what's booked plus what's running, fills up towards 8 hours and shows overtime in
      orange. Type a total or pick a preset, and mark office days or days off.
      <br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/day-dark.png">
        <img alt="The live timer running at 01:12, above today's card with 8h 32m tracked, 32 minutes of overtime and switches for office day and day off" src="docs/screenshots/day-light.png">
      </picture>
    </td>
    <td width="50%" valign="top">
      <h3>🗓️ Month calendar</h3>
      Every day of the month, shaded by how close it got to 8 hours, with an orange line for
      overtime and icons for office days and days off. The month's totals sit on top, each
      week's balance on the right. Click a day to edit it.
      <br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/month-dark.png">
        <img alt="A month calendar heatmap with daily totals, office days, days off and a weekly balance column" src="docs/screenshots/month-light.png">
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔑 Scoped API keys</h3>
      Keys for scripts, shortcuts and MCP clients, each with only the permissions it needs:
      read hours, edit hours, start or stop the timer, office days, days off. Keys are shown
      once and stored as a hash.
      <br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/keys-dark.png">
        <img alt="The API keys page with a form to create a key with permission switches and a list of three active keys" src="docs/screenshots/keys-light.png">
      </picture>
    </td>
    <td width="50%" valign="top">
      <h3>🤖 Connect an AI client</h3>
      Time Tracker is an MCP server. The Connect page shows your server URL and walks you
      through connecting with an API key or with OAuth through Pocket ID, and lists the tools
      each permission unlocks.
      <br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/connect-dark.png">
        <img alt="The Connect page with the MCP server URL and setup steps for API keys and OAuth" src="docs/screenshots/connect-light.png">
      </picture>
    </td>
  </tr>
</table>

**And more:**

- 🏦 **Overtime balance.** An all-time balance in the page header, plus what's left after the
  days off you've already planned.
- 🌴 **Days off from overtime.** Take a full day, a half day or any number of hours off on a
  weekday, now or in the future.
- 🏢 **Office days.** Mark the days you worked on site, and count them per week, month or year.
- ✍️ **Forgiving input.** `7h 30m`, `7h`, `45m`, `7:30` and `7.5` all work.
- 🌗 **Light, dark or system.** Pick it from the account menu.
- 📱 **Installable.** A web app manifest and icons, so it sits on your home screen like an app.

## 🧠 How it works

```mermaid
flowchart LR
    subgraph TT["Time Tracker (one Node process)"]
        direction TB
        UI["Web app<br/><sub>SvelteKit</sub>"]
        API["REST API<br/><sub>/api/*</sub>"]
        MCP["MCP server<br/><sub>/mcp</sub>"]
        T["Read models<br/><sub>days · weeks · balance</sub>"]
        DB[("time-tracker.db<br/><sub>days · timers · days off · keys</sub>")]
        UI --> API --> T --> DB
        MCP --> T
    end
    B["Browser"] -- "session" --> UI
    S["Scripts &<br/>shortcuts"] -- "Bearer ttk_…" --> API
    AI["Claude, Chatty, …"] -- "API key or OAuth token" --> MCP
    TT -- "OIDC sign-in · JWKS" --> P["Your identity provider"]
```

### Days, not entries

Time Tracker stores **one total per day**, in minutes, not a list of start and end times. What
you see on a calendar day is exactly what's stored, and editing a day replaces its total.

The **timer** stores only when it started; there is at most one per person. Stopping it adds
the elapsed whole minutes to today. Everywhere you read hours (the UI, the API and MCP), you get
both the **stored** total and the **effective** total, which includes a running timer.

### Overtime and days off

The daily target is **8 hours**, Monday to Friday. Each day adds to or takes from your balance:

| Day                         | Counts as                                                    |
| --------------------------- | ------------------------------------------------------------ |
| Weekday you worked          | Tracked time − 8h                                            |
| Weekday with nothing booked | Nothing, so holidays and sick days need no special handling  |
| Weekend                     | All tracked time is overtime                                 |
| Full day off                | −8h from the balance                                         |
| Partial day off (e.g. 4h)   | The target drops to 4h, and the 4h off come from the balance |

The **overtime total** adds up every day up to today, including a running timer. Days off you
plan for later are shown separately as the balance **after planned time off**. A day can't be
both a day off and an office day.

### Storage and security

- **Two SQLite files** in `/data`: `time-tracker.db` for your data and `auth.db` for sign-in.
  Back them up by copying the volume. Tables are created on startup.
- **Sign-in** uses [Better Auth](https://www.better-auth.com) with a generic OIDC provider.
- **API keys** look like `ttk_<64 hex chars>`. Only an HMAC-SHA256 hash is stored, keyed with
  `API_KEY_SECRET` (or `BETTER_AUTH_SECRET`), so the key itself is shown once.
- **OAuth access tokens** for MCP are verified against your provider's JWKS, issuer, audience
  (the MCP resource) and scopes.

## 🔧 Configuration

All settings are environment variables. See [`.env.example`](.env.example).

| Variable             | Default                                               | Notes                                                                |
| -------------------- | ----------------------------------------------------- | -------------------------------------------------------------------- |
| `BETTER_AUTH_URL`    | `http://localhost:5173`                               | Public URL of the app; must match what you open in the browser       |
| `BETTER_AUTH_SECRET` | –                                                     | Signs sessions. Use a long random string                             |
| `OIDC_ISSUER`        | –                                                     | Required. Discovery is read from `/.well-known/openid-configuration` |
| `OIDC_CLIENT_ID`     | –                                                     | Required                                                             |
| `OIDC_CLIENT_SECRET` | –                                                     | Required. Callback URL: `<BETTER_AUTH_URL>/api/auth/callback/oidc`   |
| `API_KEY_SECRET`     | `BETTER_AUTH_SECRET`                                  | Key for hashing API keys. Changing it invalidates existing keys      |
| `MCP_OAUTH`          | `true`                                                | `false` turns off OAuth for MCP; API keys keep working               |
| `MCP_RESOURCE`       | `<BETTER_AUTH_URL>/mcp`                               | The resource identifier OAuth tokens must be issued for              |
| `PORT`               | `3000`                                                |                                                                      |
| `DATABASE_PATH`      | `time-tracker.db` (`/data/time-tracker.db` in Docker) | App data                                                             |
| `AUTH_DATABASE_PATH` | `auth.db` (`/data/auth.db` in Docker)                 | Sign-in data                                                         |
| `DEV_AUTH_BYPASS`    | `false`                                               | Development only: skips sign-in. Ignored when `NODE_ENV=production`  |

**Reverse proxy.** Set `BETTER_AUTH_URL` to the public HTTPS URL and use the same URL in your
OIDC client's settings.

## 🔌 REST API

Create a key under **API keys** in the app and send it as a bearer token. Everything the web
app does goes through this API, so a key can do whatever its permissions allow.

```sh
curl -H "Authorization: Bearer ttk_…" https://time.example.com/api/overtime
```

| Method | Path                          | Permission       | Notes                                                                  |
| ------ | ----------------------------- | ---------------- | ---------------------------------------------------------------------- |
| POST   | `/api/timer/start`            | `timer:start`    | Fails if a timer is already running                                    |
| POST   | `/api/timer/stop`             | `timer:stop`     | Optional body `{ "day": "YYYY-MM-DD" }`, defaults to today             |
| GET    | `/api/timer/status`           | `hours:read`     |                                                                        |
| GET    | `/api/hours/today`            | `hours:read`     | Stored and effective minutes, office day, time off                     |
| GET    | `/api/hours/:date`            | `hours:read`     | Same for any `YYYY-MM-DD`                                              |
| GET    | `/api/hours/week`             | `hours:read`     | Monday to Sunday, with the week's balance                              |
| GET    | `/api/hours/year?year=YYYY`   | `hours:read`     | Year totals, office days and days off                                  |
| GET    | `/api/days?month=YYYY-MM`     | `hours:read`     | Every booked day of a month                                            |
| PUT    | `/api/days/:date`             | `hours:write`    | Body `{ "minutes": 450 }` replaces the day's total                     |
| GET    | `/api/overtime`               | `hours:read`     | All-time balance, planned days off, balance after them                 |
| GET    | `/api/office?month=YYYY-MM`   | `hours:read`     |                                                                        |
| PUT    | `/api/office/:date`           | `office:write`   | `DELETE` removes the mark                                              |
| GET    | `/api/time-off?month=YYYY-MM` | `hours:read`     |                                                                        |
| PUT    | `/api/time-off/:date`         | `time-off:write` | Optional body `{ "minutes": 240 }` for part of a day; `DELETE` cancels |

```sh
curl https://time.example.com/api/overtime -H "Authorization: Bearer ttk_…"
```

```json
{
	"data": {
		"today": "2026-11-19",
		"balanceMinutes": 892,
		"balanceHuman": "+14h 52m",
		"plannedDaysOff": [{ "day": "2026-11-27", "minutes": 480 }],
		"balanceAfterPlannedHuman": "+6h 52m"
	},
	"error": null
}
```

Every response is `{ "data": …, "error": null }`, or `{ "data": null, "error": { "code", "message" } }`
on failure. A key without the required permission gets `403`.

## 🤖 MCP server

Time Tracker is an [MCP](https://modelcontextprotocol.io) server at `<BETTER_AUTH_URL>/mcp`
(Streamable HTTP, stateless), so AI assistants can answer "how much overtime do I have?" or
start the timer for you. The **Connect** page in the app shows the exact URLs for your server.

| Tool                                                                                       | Permission                   |
| ------------------------------------------------------------------------------------------ | ---------------------------- |
| `get_timer_status`, `get_day`, `get_week`, `get_month`, `get_year`, `get_overtime_balance` | `hours:read`                 |
| `set_day_hours`                                                                            | `hours:write`                |
| `start_timer` / `stop_timer`                                                               | `timer:start` / `timer:stop` |
| `set_office_day`                                                                           | `office:write`               |
| `set_day_off`                                                                              | `time-off:write`             |

A client only sees the tools its credential has permissions for. There are two ways to connect:

- **API key.** Create a key with the permissions the assistant should have and set it as the
  server's bearer token. Works with any client that can send a header, including Chatty.
- **OAuth through your identity provider.** Your OIDC provider also acts as the authorization
  server. Time Tracker publishes protected resource metadata (RFC 9728) at
  `/.well-known/oauth-protected-resource/mcp` and accepts the JWT access tokens (RFC 9068) your
  provider issues for the MCP resource.

<details>
<summary><b>Setting up OAuth with Pocket ID</b></summary>

<br>

In Pocket ID (v2.x):

1. Turn on the **APIs** feature, then create an API under **Administration → APIs** with the
   resource `<BETTER_AUTH_URL>/mcp`.
2. On its **Permissions** tab, add `hours:read`, `hours:write`, `timer:start`, `timer:stop`,
   `office:write` and `time-off:write`.
3. Let clients in, either:
   - **Clients that register themselves** (Client ID Metadata Documents, e.g. Claude or VS
     Code): turn on the feature, add the client's metadata URL to **Allowed metadata document
     URLs**, and enable **Allow all metadata document clients** on the API, or
   - **Any other client**: create an OIDC client with the MCP client's callback URL and grant it
     the API.
4. Add the server URL to the client. It finds Pocket ID on its own and asks you to sign in.

Pocket ID has no dynamic client registration (RFC 7591), so clients that only support that need
a pre-registered client. Everyone who connects must have signed in to Time Tracker once, so
their Pocket ID account is linked to their hours.

</details>

## 📦 Releases

Images are published to `ghcr.io/kellojo/time-tracker` by
[`.github/workflows/docker-image.yml`](.github/workflows/docker-image.yml).

| Tag                  | Published when                                                       |
| -------------------- | -------------------------------------------------------------------- |
| `:latest`, `:v1.3.0` | a version tag is pushed (`git tag v1.3.0 && git push origin v1.3.0`) |
| `:main`              | every push to `main` (other branches get a tag with their name)      |

On a version tag the workflow also sets `package.json`'s version to match.

## 💻 Development

<p>
  <img alt="SvelteKit" src="https://img.shields.io/badge/SvelteKit-FF3E00?style=flat-square&logo=svelte&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white">
  <img alt="SQLite" src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white">
  <img alt="Better Auth" src="https://img.shields.io/badge/Better%20Auth-1c1917?style=flat-square">
  <img alt="shadcn-svelte" src="https://img.shields.io/badge/shadcn--svelte-1c1917?style=flat-square">
  <img alt="MCP SDK" src="https://img.shields.io/badge/MCP%20SDK-8b5cf6?style=flat-square">
</p>

```sh
npm run dev      # dev server
npm run check    # typecheck
npm run lint     # Prettier and ESLint
npm run format   # fix formatting
```

- **No OIDC provider locally?** Set `DEV_AUTH_BYPASS=true` in `.env` to skip sign-in. You're
  signed in as a local user, which you can name with `DEV_AUTH_USER_ID`, `DEV_AUTH_USER_EMAIL`,
  `DEV_AUTH_USER_NAME` and `DEV_AUTH_USER_IMAGE`. It's ignored in production.
- Server code lives in `src/lib/server/`:
  - `db.ts`: schema and queries
  - `tracker.ts`: read models shared by the REST API and the MCP tools
  - `auth.ts`: turns a session, API key or OAuth token into a caller with permissions
  - `better-auth.ts`: OIDC sign-in
  - `oauth.ts`: verifies OAuth access tokens for MCP
  - `mcp.ts`: the MCP server
- Overtime rules and date helpers are in `src/lib/time.ts`, permissions in `src/lib/scopes.ts`.
  See [`AGENTS.md`](AGENTS.md) for more.
- Screenshots in `docs/screenshots/` come from a local instance with demo data, in light and
  dark mode. GitHub shows the one that matches the reader's theme.

## 🤝 Contributing

Bug reports, ideas and pull requests are welcome. [Open an issue](https://github.com/Kellojo/time-tracker/issues/new)
to report a bug or suggest a feature, and run `npm run check` and `npm run lint` before sending
a PR.

<p align="center">
  <sub>If Time Tracker helps you keep your hours honest, consider giving it a ⭐</sub>
</p>
