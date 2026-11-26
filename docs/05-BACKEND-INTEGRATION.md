# 05 · Backend integration

The demo keeps state in the browser behind **one seam**. To go multi-user, replace that seam; the UI, scoring, analytics and matching modules do not change because they are pure functions over records.

## What must exist server-side
| Concern | Demo today | Production requirement |
|---|---|---|
| Identity | One shared account, signed cookie (`lib/demo-auth.ts`) | Real IdP (e.g. Auth.js / Clerk / Cognito); roles `owner`, `advisor`; per-advisor lead visibility |
| Leads, notes, activity | `redux/slices/crmSlice.ts` + localStorage | `leads`, `lead_notes`, `lead_activity` tables; append-only activity |
| Viewings | same | `viewings` table with a **unique (agent_id, scheduled_at) where status in (Pending, Confirmed)** constraint — the UI prevents double-booking, the DB must guarantee it |
| Inventory | seed + overrides in `inventorySlice` | `properties`, `property_images`; soft-delete for “archived” |
| Buyer briefs | `BuyerBrief` on the lead | JSON column or `buyer_briefs` table |
| Views/engagement | per-browser counter | event table (`property_view`) with bot filtering |
| Notifications | derived “needs attention” queue | push/email/WhatsApp Business API for new leads and SLA breaches |
| Images | allow-listed URLs | object storage + signed upload URL; keep `next/image` `remotePatterns` in sync |

## Suggested endpoints
```
POST /api/leads                   create-or-merge by (phone, propertyId)   ← useBuyerActions.submitInquiry
POST /api/leads/brief             structured Buyer Match lead              ← submitBrief
POST /api/viewings                409 if slot taken                        ← requestViewing
PATCH /api/leads/:id              status, priority, followUp               ← crmSlice reducers
POST  /api/leads/:id/notes
PATCH /api/viewings/:id           confirm | decline | reschedule | cancel
GET/POST/PATCH/DELETE /api/properties
GET   /api/analytics/*            or compute from the same tables with lib/crm/analytics.ts
```
Rules the server must re-enforce (the client currently does them): phone validation (`BD_PHONE_REGEX`), duplicate-lead merge, slot conflict, status transitions that stamp `firstResponseAt`, 1-hour notice for viewings, Friday off-days.

## Migration path (smallest steps first)
1. Keep Redux as a client cache. Replace `savePersisted`/`loadPersisted` with API calls; keep `hydrateAll` as “load from server”.
2. Move `useBuyerActions` bodies to route handlers (they already mirror the server logic and return the same shapes).
3. Replace `lib/demo-auth.ts` with the IdP; keep `proxy.ts` + the layout check.
4. Swap `data/seed-crm.ts` for real rows; delete the “Reset demo data” control.

## Security checklist before real data
Set `DEMO_AUTH_SECRET` or remove demo auth · shared rate limiting · CSRF protection for cookie-authenticated mutations (SameSite=Lax is a mitigation, not a full answer) · server-side authorization on every `/api` route (the proxy only guards pages) · PII retention policy for phone numbers · audit log for status changes.
