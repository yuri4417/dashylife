# DashyLife

> **Personal Life Management System**

DashyLife is a personal life management application designed to unify different aspects of daily life into a single, cohesive workspace. Manage tasks, plan recurring activities, and track games in one place.

---

## Methodology

This project is a strictly personal project built **100% using vibe coding** within the **OpenCode** development agent.
---

## Project Objectives

DashyLife has a dual purpose:

1. **Practical Utility:** Create a functional, usable system for personal daily organization that grows alongside real needs.
2. **Technical Experimentation:** Serve as a testing ground for vibe coding workflows and local AI model integration, exploring how far AI-assisted development can go.

---

## AI Models Used

During development, the following AI models were utilized:

| Model                            | Usage                                                                       |
| -------------------------------- | --------------------------------------------------------------------------- |
| **Qwen 3.6 35B A3B (IQ3_S)**     | Primary model — runs locally on the developer's machine (RX 6750 XT + 16GB RAM) |
| **Nemotron 3 Ultra (free tier)** | Secondary model — used occasionally via OpenRouter                          |

---

## Current Features

### Tasks

- Create, edit, complete, and delete tasks with optional descriptions and due dates.
- Changes made from another device or through MCP appear automatically in open views connected to the same server.
- Add optional start and end times; tasks without times are all-day events.
- Repeat tasks at intervals of hours, days, or weeks. Weekly repetition supports multiple weekdays; completing a recurring task creates its next occurrence.
- View dated tasks alongside activities in the Routine calendar. Weekly tasks with selected weekdays show their future occurrences without creating duplicate task records; editing or deleting a projected occurrence affects the pending recurring task.

### Routine

- Switch between daily, weekly (the default), and monthly calendar views; navigate directly to a date. Calendar weeks run from Sunday to Saturday, matching weekly recurrence.
- Create, edit, and delete activities without adding them to the Tasks list. Activities may be one-off or recur daily, weekly, or monthly at a chosen interval, with an optional end date and multiple weekdays for weekly recurrence.
- Create and manage color-coded categories for activities.
- Open a day in the chronological agenda, with all-day items first and a current-time indicator on today. Switch to the time grid to compare event durations and overlaps.
- In the monthly calendar, select a date to see its full agenda. Busy dates show up to two event titles and an overflow count.
- Click an event or use its context menu to edit or delete it. When deleting a recurring activity, choose one occurrence or that occurrence and all future ones.
- Use the calendar and form controls on mobile. The compact month view keeps all seven days visible, and the weekly time grid can scroll horizontally.

Routine data and module settings are stored in SQLite. Recurring activities are expanded for the requested date range (up to five years); a monthly activity on a date absent from a month skips that month.

### GameList

- Manage a personal game library with custom platforms, statuses, tags, filtering, and search.
- Import games from JSON, with per-item results and retry support.

### Module Management

- Enable or disable Tasks, Routine, and GameList independently in **Configurações → Módulos**.
- The Routine calendar can show dated tasks even when the Tasks module is hidden.

---

## Tech Stack

| Layer                | Technology                     |
| -------------------- | ------------------------------ |
| **Framework**        | React 19                       |
| **Build Tools**      | Vite 6, Turborepo              |
| **Styling**          | TailwindCSS v4                 |
| **Runtime**          | Node.js 22+                    |
| **API**              | Fastify 5 (with @fastify/cors) |
| **Database**         | SQLite (better-sqlite3)        |
| **Validation**       | Zod v4                         |
| **Containerization** | Docker + Nginx                 |
| **Package Manager**  | pnpm (workspaces)              |
| **Language**         | TypeScript 5.9                 |
| **Icons**            | Lucide React                   |

---

## Project Structure

```
dashylife/
├── apps/
│   └── web/          # Web application (React + Vite)
├── packages/
│   ├── api/          # Backend API (Fastify + SQLite)
│   └── shared/       # Shared types, schemas, and utilities
├── docker/
│   ├── Dockerfile.api
│   ├── Dockerfile.web
│   └── nginx.conf
├── dashylife-plugin/ # MCP server and client configuration
├── scripts/          # VM MCP update script and systemd units
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
└── turbo.json
```

---

## Getting Started

### Prerequisites

- **Node.js** 22 or higher
- **pnpm** 9.0.0, as pinned in `package.json`
- **Docker** and **docker-compose** (optional, for containerized deployment)

### Installation

```bash
# Clone the repository
git clone https://github.com/yuri4417/dashylife
cd dashylife

# Install all dependencies across the monorepo
corepack enable
pnpm install --frozen-lockfile
```

### Verifying changes locally

After installing the workspace dependencies, run the same checks as the GitHub Actions CI workflow from the repository root:

```bash
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

CI also installs the standalone MCP plugin separately and runs its protocol tests:

```bash
pnpm --dir dashylife-plugin install --ignore-workspace --frozen-lockfile
pnpm --dir dashylife-plugin test:protocol
```

### Running Locally (Development)

```bash
# Start all services (API, Web) in development mode
pnpm run dev
```

This will start:

- **API** — `http://localhost:3000`
- **Web** — `http://localhost:5173` (Vite dev server)

### Access from the local network

The Vite dev server binds to all interfaces (`host: true`), so the web app is reachable from other devices (e.g. phones) on the same network. The API already listens on `0.0.0.0:3000`, and `/api` requests are proxied by Vite, so no extra config is needed.

```bash
# Find your machine's LAN IP
hostname -I
```

Then open `http://<LAN-IP>:5173` on the other device (e.g. `http://192.168.1.10:5173`).

### Running Individual Services

```bash
# Start the API server
cd packages/api
pnpm run dev

# Start the web app
cd apps/web
pnpm run dev
```

---

## Docker Deployment

DashyLife can be deployed as a complete stack using Docker Compose, ideal for any Linux server.

```bash
# Build and start all services
docker compose up -d --build

```

This deploys:

- **API** within the Compose network (with persistent SQLite data via `./data`)
- **Web** on host port `8081` (served through Nginx, which proxies `/api`)

To stop:

```bash
docker compose down
```

## MCP and AI clients

DashyLife includes an MCP server that lets a compatible AI client manage tasks,
routine activities and categories, and games. The server uses the official MCP TypeScript SDK and runs as a local
Node.js process over `stdio`. It calls the DashyLife API over HTTP. The MCP can
be used with ChatGPT or another MCP host, including a host using a local model;
the host must be able to start the process and reach the DashyLife API.

The server exposes 17 tools:

- Tasks: `list_todos`, `create_todo`, `update_todo`, `delete_todo`. Creation and updates support optional `startTime` and `endTime` in `HH:mm` format; both must be supplied together, equal times are invalid, and an end earlier than the start means the event ends the next day. Weekly `repetition` can include `weekdays` (0 = Sunday, 6 = Saturday) and requires a due date when weekdays are selected.
- Routine categories: `list_routine_categories`, `create_routine_category`, `update_routine_category`, `delete_routine_category`. Deleting a category leaves its activities uncategorized.
- Routine activities: `list_routine_activities`, `create_routine_activity`, `update_routine_activity`, `update_routine_occurrence`, `delete_routine_activity`. Listing requires a start and end date; series updates affect the series; `update_routine_occurrence` edits a single linked occurrence using its `originalDate`; deletion supports `occurrence`, `future`, or `series` scope.
- Games: `list_games`, `create_game`, `update_game`, `delete_game`.

See [the plugin README](dashylife-plugin/README.md) for setup, parameters, and tests.

### Activation and keys

1. Set a long, random `DASHYLIFE_ADMIN_KEY` in the private `.env` file beside
   `docker-compose.yml`, then recreate the API service. This master key manages
   MCP access; it is distinct from the MCP key.
2. In **Configurações → Acesso MCP**, enter the master key and activate the
   MCP. It is disabled by default. Activation generates an MCP key that is
   displayed only once.
3. Supply that key to the MCP process as `DASHYLIFE_MCP_API_KEY`, and set
   `DASHYLIFE_URL` to the base URL reachable from that process. For a process
   running on the Docker host with the default Compose configuration, the URL
   is `http://127.0.0.1:8081`.
4. If the MCP key is lost, rotate it in Settings and update the client or
   tunnel configuration. Rotation invalidates the old key; disabling MCP
   revokes it. Do not commit keys or include them in plugin archives.

Every request to the dedicated MCP API requires a valid Bearer key while MCP
is enabled. The existing web API endpoints remain separate and are not
protected by this MCP key. The Settings log viewer shows tool names, times,
status, duration, and technical errors for calls that reach the tool handler;
it keeps up to 10,000 entries without recording arguments or keys. Requests
rejected before the handler, such as invalid authentication, are not included
in that action log. Local transport errors are written to `stderr`.

### Local MCP client

Install the plugin dependencies as described in
[dashylife-plugin/README.md](dashylife-plugin/README.md). Configure the MCP host
to launch `node server/index.js` from the `dashylife-plugin` directory, with
the two environment variables above. For a separate machine, use the VM's
reachable address for `DASHYLIFE_URL`. A private LAN address is not directly
reachable by a cloud-hosted client.

### ChatGPT through Secure MCP Tunnel

For remote ChatGPT access, OpenAI's Secure MCP Tunnel can run a client in the
homelab and forward requests to the local `stdio` server. Create a tunnel in
[OpenAI Platform](https://platform.openai.com/settings/organization/tunnels),
associate it with the intended ChatGPT workspace, and run the official
[`tunnel-client`](https://github.com/openai/tunnel-client) on a host that can
reach DashyLife. It needs its own OpenAI runtime key with tunnel Read and Use
permissions, separate from the DashyLife MCP key. Keep both credentials
private and account for their expiration and rotation.

In ChatGPT, add a custom MCP server, select **Túnel**, and select the tunnel.
The current VM setup authenticates from the MCP process to the DashyLife API
using the MCP key. The tunnel client must remain running for discovery and tool
calls. Availability and supported actions depend on the ChatGPT surface and
account; see the [OpenAI tunnel guide](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels).

### Updating the VM MCP

The provided `scripts/update-mcp-vm.sh` and systemd user units can synchronize
the MCP on a VM already configured with a tunnel. The installed timer checks
the committed `dashylife-plugin` tree in `~/docker/dashylife` every minute;
it stages the source in `~/.local/share/dashylife-tunnel`, installs production
dependencies, restarts `dashylife-tunnel.service`, and checks tunnel readiness.
On a failed readiness check it attempts to restore the previous copy. The
updater does not fetch Git changes or deploy the application API, and it does
not wait for the API deployment: coordinate those steps when both change.
Changes to the updater script itself must also be installed on the VM.

After changing tool names, descriptions, parameters, or annotations, open
**Configurações → Plugins → DashyLife Homelab → Atualizar ferramentas** in
ChatGPT and test in a new conversation. The timer does not refresh ChatGPT's
tool list automatically. Check the VM services and logs with:

```bash
systemctl --user status dashylife-mcp-update.timer dashylife-tunnel.service
journalctl --user -u dashylife-mcp-update.service -n 50 --no-pager
journalctl --user -u dashylife-tunnel.service -n 50 --no-pager
```

---

## 📝 Scripts

| Command          | Description                            |
| ---------------- | -------------------------------------- |
| `pnpm dev`       | Start all services in development mode |
| `pnpm build`     | Build all packages and apps            |
| `pnpm lint`      | Lint all packages                      |
| `pnpm format`    | Format all files with Prettier         |
| `pnpm typecheck` | Type-check all packages                |
| `pnpm test`      | Run API and MCP route regression tests |

---
