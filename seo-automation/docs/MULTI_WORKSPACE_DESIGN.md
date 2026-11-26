# Multi-workspace SEO tool (design)

One SEO tool, many clients. Each **workspace** is a business (ZeOrbit, Fragranzy, …) with its own team logins, content, and publish targets.

## Concepts

| Term | Meaning |
|------|---------|
| **Workspace** | Client business: name, site URL, Shopify/WordPress/ZeOrbit publish settings |
| **Member** | User account linked to a workspace (`owner`, `editor`, `viewer`) |
| **Active workspace** | The workspace selected in the UI; drives publish + project context |

## Access model

```
User (admin, srinithi, …)
  └── member of 1..N workspaces
        └── role: owner | editor | viewer
```

- **Admin** platform user: can see all workspaces, create workspaces, assign members.
- **Member** user: only workspaces they belong to (e.g. Srinithi → Fragranzy only).
- **Owner / editor**: generate content, publish, edit integrations.
- **Viewer**: read stats and drafts (optional, phase 2).

## Data isolation

| Data | Scoped by |
|------|-----------|
| Pages / blogs | `workspace_id` + legacy `owner_email` |
| Publish (Shopify/WP/ZeOrbit) | workspace integration fields |
| Stats (`write-stats`) | active workspace |
| Leads / CRM | `workspace_id` (phase 2) |

Default workspace on migrate: **ZeOrbit** (`slug=zeorbit`).

## API

| Method | Path | Purpose |
|--------|------|---------|
| GET | `/api/workspaces` | Workspaces for current user |
| POST | `/api/workspaces` | Create (admin) |
| GET | `/api/workspaces/{id}` | Detail + integration flags (no raw secrets) |
| PATCH | `/api/workspaces/{id}` | Update profile + integrations |
| POST | `/api/workspaces/{id}/members` | Add user to workspace (admin) |

**Header:** `X-Workspace-Id: <id>` on content/publish requests.

## UI

1. **Workspace switcher** (sidebar): pick client; stores `seo_workspace_id`.
2. **Workspaces** page (`/workspaces`): list, create, connect Shopify/WordPress.
3. **Custom Plugin** → gradually replaced by per-workspace **Integrations** tab on Workspaces.

## Shopify client flow (Fragranzy)

1. Create workspace **Fragranzy**, website `www.fragranzy.com`.
2. Store admin: `fragranzy.myshopify.com` + `shpat_…` on workspace.
3. Assign Srinithi as **editor** on that workspace only.
4. She logs in → switcher → Fragranzy → Generate Blog → publish **Shopify** (uses Fragranzy token only).

## Rollout phases

1. **Now:** workspaces table, members, switcher, per-workspace publish credentials.
2. **Next:** `workspace_id` on all pages; migrate existing rows to `zeorbit`.
3. **Next:** per-workspace leads, invites, encrypted tokens.