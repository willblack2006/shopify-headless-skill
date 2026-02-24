# Claude Code Skill — Shopify Headless

A Claude Code skill for building production-grade Shopify headless ecommerce sites with Next.js App Router.

---

## What This Repo Is

This is a **Claude Code skill** — a structured set of rules, conventions, and working code examples that Claude Code reads to produce correct, consistent Shopify headless storefronts.

When imported, Claude Code will:

- Follow the architecture defined in `SKILL.md` and `CONVENTIONS.md`
- Use the build workflow defined in `PROMPTS.md`
- Produce code aligned with the patterns in `shopify/`, `components/`, and `app/`

The example code in this repo is production-ready and reflects current Shopify Storefront API best practices (API version `2025-01`).

---

## Stack

- **Next.js 15** — App Router, Server Components, Server Actions
- **TypeScript** — strict mode
- **Tailwind CSS** — utility-only, no CSS-in-JS
- **Shopify Storefront API 2025-01** — GraphQL, private token, tag-based caching
- **Vercel** — deployment target

---

## Required Environment Variables

Create `.env.local` in the root of your Next.js project:

```bash
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxx
SHOPIFY_REVALIDATION_SECRET=<random 32+ character string>
```

**Getting your tokens:**

1. Go to Shopify Admin → Settings → Apps and sales channels → Develop apps
2. Create a new app
3. Under "Configuration", grant Storefront API access scopes:
   - `unauthenticated_read_product_listings`
   - `unauthenticated_read_product_inventory`
   - `unauthenticated_write_checkouts`
   - `unauthenticated_read_checkouts`
4. Install the app
5. Copy the **Storefront API private access token** — this is `SHOPIFY_STOREFRONT_PRIVATE_TOKEN`

**`SHOPIFY_REVALIDATION_SECRET`** — a random string you generate. Use it when registering Shopify webhooks (`products/update`, `collections/update`) pointing to `https://your-domain.com/api/revalidate`.

**Security:** Never use `NEXT_PUBLIC_SHOPIFY_STOREFRONT_PRIVATE_TOKEN`. The private token must remain server-only. Never add your Admin API token to this project.

---

## How to Import This Skill into Claude Code

### Option 1 — Import from GitHub (recommended)

In your project directory, run:

```bash
claude /import https://github.com/willblack2006/shopify-headless-skill
```

Claude Code will read `SKILL.md`, `CONVENTIONS.md`, and `PROMPTS.md` and apply them to your project.

### Option 2 — Manual import

Clone this repo and copy the skill files into your project's `.claude/skills/` directory:

```bash
git clone https://github.com/willblack2006/shopify-headless-skill /tmp/shopify-skill
cp -r /tmp/shopify-skill/.  your-project/.claude/skills/shopify-headless/
```

Then reference it in your project's `CLAUDE.md`:

```markdown
## Skills

- Apply rules from `.claude/skills/shopify-headless/SKILL.md`
- Follow conventions from `.claude/skills/shopify-headless/CONVENTIONS.md`
- Use the workflow from `.claude/skills/shopify-headless/PROMPTS.md`
```

### Option 3 — Use as a reference

Copy `SKILL.md`, `CONVENTIONS.md`, and `PROMPTS.md` into your project root or `CLAUDE.md`. Claude Code will read them automatically.

---

## Project Structure

```
shopify/
  storefront.ts           # All Storefront API access — single entry point
  queries.ts              # GraphQL query strings
  mutations.ts            # GraphQL mutation strings
  types.ts                # TypeScript types for all Shopify data shapes

components/
  ProductCard.tsx         # Server-compatible presentational component
  AddToCart.tsx           # Client Component — calls addItem Server Action
  CartDrawer.tsx          # Client Component — cart line management

app/
  page.tsx                # Home page — product grid (Server Component)
  products/[handle]/
    page.tsx              # Product detail (Server Component + generateMetadata)
  cart/
    page.tsx              # Cart page (Server Component)
  actions/
    cart.ts               # Server Actions — addItem, updateItem, removeItem
  api/
    revalidate/
      route.ts            # Shopify webhook handler — HMAC-validated ISR
```

---

## Key Architectural Decisions

| Decision | Rationale |
|---|---|
| Private Storefront token, server-only | Higher rate limit capacity; keeps token out of client bundles |
| HTTP-only cookie for cart ID | Works in Server Components; no hydration mismatch; secure |
| `cartCreate` + `checkoutUrl` | `checkoutCreate` is deprecated and removed in 2025-04 |
| Tag-based cache invalidation | Webhook triggers precise revalidation without full redeploy |
| `Shopify-Storefront-Buyer-IP` header | Prevents server IP from being throttled as a single source |
| No tax display on cart | `totalTaxAmount` deprecated in 2025-01; taxes shown at Shopify checkout only |

---

## Shopify Webhook Setup

In Shopify Admin → Settings → Notifications → Webhooks, register:

| Event | URL |
|---|---|
| Product created | `https://your-domain.com/api/revalidate` |
| Product updated | `https://your-domain.com/api/revalidate` |
| Product deleted | `https://your-domain.com/api/revalidate` |
| Collection updated | `https://your-domain.com/api/revalidate` |

Set format to **JSON**. Use the value of `SHOPIFY_REVALIDATION_SECRET` as the webhook secret.
