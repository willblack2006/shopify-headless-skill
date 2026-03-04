# 🛍️ Shopify Headless Skill for Claude Code

> A production-grade Claude Code skill that teaches Claude exactly how to build Shopify headless storefronts — correctly, every time.

---

## What This Is

This is a **[Claude Code skill](https://github.com/anthropics/claude-code)** — a structured knowledge package that programs Claude with opinionated architecture, strict conventions, and working reference code for building headless Shopify stores on Next.js 15.

When you import this skill into a project, Claude Code gains deep, verified knowledge of:

- The **Shopify Storefront API 2025-01** — which mutations are live, which are deprecated, and which will break in production if you use them
- **Next.js 15 App Router** patterns — Server Components, Server Actions, `generateStaticParams`, `generateMetadata`, ISR via tag-based cache invalidation
- **Security constraints** that are easy to get wrong — private token handling, HTTP-only cart cookies, HMAC webhook validation, buyer IP forwarding
- A full **9-step build workflow** Claude follows automatically, from project bootstrap through final verification checklist

In short: instead of Claude making educated guesses about how to wire a Shopify cart to a Next.js Server Action, it follows a battle-tested blueprint. The result is production-ready code on the first pass.

### Why it matters

Shopify's headless story has historically been messy — deprecated APIs, confusing token types, hydration pitfalls, and a moving target on what "correct" looks like. This skill encodes solutions to all of that:

- `checkoutCreate` was **removed in 2025-04** — this skill uses `cartCreate` + `cart.checkoutUrl` exclusively
- `totalTaxAmount` was **deprecated in 2025-01** — this skill never requests it
- Private Storefront tokens exposed via `NEXT_PUBLIC_` prefixes are a **common security mistake** — this skill explicitly forbids it
- Storing `cartId` in `localStorage` causes **hydration mismatches** in Server Components — this skill uses HTTP-only cookies via Server Actions

---

## 🧱 Stack

| Layer | Choice |
|---|---|
| Framework | **Next.js 15** — App Router, Server Components, Server Actions |
| Language | **TypeScript** — strict mode, zero `any` in the data layer |
| Styling | **Tailwind CSS** — utility-only, no CSS-in-JS |
| Shopify API | **Storefront API 2025-01** — GraphQL, private token, tag-based caching |
| Deployment | **Vercel** — ISR, edge-compatible, zero config |
| Cart persistence | **HTTP-only cookie** — set via Server Actions, readable server-side only |

---

## 📁 Project Structure

When Claude builds your storefront, it produces this layout:

```
shopify/
  storefront.ts           # Single entry point for all Storefront API access
  queries.ts              # GraphQL query strings and reusable fragments
  mutations.ts            # GraphQL mutation strings
  types.ts                # TypeScript types for every Shopify data shape

components/
  ProductCard.tsx         # Server Component — presentational, no client code
  AddToCart.tsx           # Client Component — useTransition + Server Action
  CartDrawer.tsx          # Client Component — quantity controls, checkout link

app/
  page.tsx                # Home page — server-rendered product grid
  products/[handle]/
    page.tsx              # Product detail — generateStaticParams + generateMetadata
  cart/
    page.tsx              # Cart — force-dynamic, reads cookie, renders line items
  actions/
    cart.ts               # 'use server' — addItem, updateItem, removeItem
  api/
    revalidate/
      route.ts            # Shopify webhook handler — HMAC-validated ISR
```

---

## 🔑 Key Architectural Decisions

| Decision | Why |
|---|---|
| Private Storefront token, server-only | Higher rate limits; token never ships in client bundle |
| HTTP-only cookie for `cartId` | Accessible in Server Components; no hydration mismatch; secure by default |
| `cartCreate` + `cart.checkoutUrl` | `checkoutCreate` is removed after 2025-04 |
| Tag-based ISR cache invalidation | Shopify webhooks trigger precise revalidation — no full redeploy needed |
| `Shopify-Storefront-Buyer-IP` header | Prevents Shopify from throttling your server IP as bot traffic |
| No tax on cart | `totalTaxAmount` deprecated in 2025-01; taxes shown only at Shopify checkout |
| `generateStaticParams` on product pages | Pages pre-built at deploy time; ISR handles new products automatically |

---

## ⚡ Import into Your Project

### Option 1 — Ask Claude Code to install it (recommended)

Open Claude Code in your project directory and say:

```
Install the skill from https://github.com/willblack2006/shopify-headless-skill
```

Claude Code will clone the repo, copy the skill files into your project, and wire them up automatically.

### Option 2 — Manual import

```bash
git clone https://github.com/willblack2006/shopify-headless-skill /tmp/shopify-skill
cp -r /tmp/shopify-skill/. your-project/.claude/skills/shopify-headless/
```

Then reference it in your project's `CLAUDE.md`:

```markdown
## Skills

- Apply rules from `.claude/skills/shopify-headless/SKILL.md`
- Follow conventions from `.claude/skills/shopify-headless/CONVENTIONS.md`
- Use the workflow from `.claude/skills/shopify-headless/PROMPTS.md`
```

### Option 3 — Copy skill files directly

Copy `SKILL.md`, `CONVENTIONS.md`, and `PROMPTS.md` into your project root. Claude Code reads them automatically.

---

## 🛠️ Setup Guide

### Prerequisites

- Node.js 20+
- A Shopify store (development store works fine)
- Claude Code installed: `npm install -g @anthropic-ai/claude-code`

### Step 1 — Create your Shopify app and get your token

1. Go to **Shopify Admin → Settings → Apps and sales channels → Develop apps**
2. Click **Create an app**, give it a name (e.g. `Headless Frontend`)
3. Go to **Configuration → Storefront API access scopes** and enable:
   - `unauthenticated_read_product_listings`
   - `unauthenticated_read_product_inventory`
   - `unauthenticated_write_checkouts`
   - `unauthenticated_read_checkouts`
4. Click **Save**, then **Install app**
5. Go to **API credentials** and copy the **Storefront API private access token** — this starts with `shpat_`

> ⚠️ **Private vs public token:** Always use the **private** access token. It has higher rate limits and must never be sent to the browser. Do not use the public storefront token for this stack.

### Step 2 — Bootstrap your Next.js project

```bash
npx create-next-app@latest my-store --typescript --tailwind --app --no-src-dir --import-alias "@/*"
cd my-store
```

### Step 3 — Create your environment file

Create `.env.local` in the project root:

```bash
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=shpat_xxxxxxxxxxxxxxxxxxxx
SHOPIFY_REVALIDATION_SECRET=<random 32+ character string>
```

**Notes:**
- `SHOPIFY_STORE_DOMAIN` — no `https://`, no trailing slash
- `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` — server-only, **never** prefix with `NEXT_PUBLIC_`
- `SHOPIFY_REVALIDATION_SECRET` — generate with `openssl rand -hex 32` or any random string generator

### Step 4 — Import the skill and build

Open Claude Code in your project directory and say:

```
Install the skill from https://github.com/willblack2006/shopify-headless-skill
```

Then prompt Claude:

```
Build a complete Shopify headless storefront for my-store.myshopify.com
```

Claude will run through the 9-step build workflow: gathering requirements, scaffolding the data layer, implementing cart Server Actions, building pages, and running the verification checklist before declaring it done.

### Step 5 — Set up Shopify webhooks (for live revalidation)

In **Shopify Admin → Settings → Notifications → Webhooks**, register the following pointing to your deployed URL:

| Event | URL |
|---|---|
| `products/create` | `https://your-domain.com/api/revalidate` |
| `products/update` | `https://your-domain.com/api/revalidate` |
| `products/delete` | `https://your-domain.com/api/revalidate` |
| `collections/update` | `https://your-domain.com/api/revalidate` |

Set format to **JSON**. Use the value of `SHOPIFY_REVALIDATION_SECRET` as the webhook secret.

When a product is updated in Shopify, the webhook fires, the route validates the HMAC signature, and `revalidateTag` clears only the affected cached pages — no redeploy required.

### Step 6 — Deploy to Vercel

```bash
npx vercel
```

Add the three environment variables from `.env.local` to your Vercel project settings, then redeploy.

---

## 🔧 Troubleshooting

### `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` is undefined at runtime

**Cause:** The variable is missing from `.env.local` or from Vercel's environment variables.

**Fix:**
- Locally: ensure `.env.local` exists and the variable is spelled correctly (no typos, no extra spaces)
- On Vercel: go to Project Settings → Environment Variables and add the variable, then trigger a redeploy
- Never use `NEXT_PUBLIC_` prefix — that would expose the token in the client bundle and is a security issue, not a fix

---

### Cart mutations fail silently or return `userErrors`

**Cause:** The `cartId` cookie was truncated or the cart has expired on Shopify's side (carts expire after ~10 days of inactivity).

**Fix:**
- Make sure the full Shopify cart ID — including the `?key=` suffix — is preserved when setting the cookie. Truncating it breaks mutations
- If `userErrors` is non-empty, surface the `.message` field to the user
- If the cart returns null from `getCart`, create a new one and update the cookie

---

### Product pages are not updating after a Shopify product edit

**Cause:** Webhooks are not configured, the HMAC validation is failing, or the revalidation route is returning a non-200 response.

**Fix:**
1. Check Shopify Admin → Settings → Notifications → Webhooks — look at the recent delivery log for your webhook
2. If you see `401 Unauthorized`, your `SHOPIFY_REVALIDATION_SECRET` doesn't match what was set when you registered the webhook
3. If you see a 500 error, check your Vercel function logs for the `/api/revalidate` route
4. Confirm the webhook format is set to **JSON** (not XML)

---

### Hydration mismatch errors in the browser console

**Cause:** Cart state is being stored in `localStorage` or `useState` in a component that also renders server-side.

**Fix:** This skill uses HTTP-only cookies for `cartId` — never touch `localStorage` for cart state. If you see this error, check that no code is reading or writing `localStorage` in components that render on the server.

---

### `checkoutCreate` mutation returns a 404 or deprecation error

**Cause:** `checkoutCreate` was removed from the Storefront API in April 2025.

**Fix:** Use `cartCreate` to create a cart and redirect to `cart.checkoutUrl` for checkout. This skill does not use `checkoutCreate` anywhere — if you see it in generated code, re-import the skill and regenerate.

---

### TypeScript errors in `shopify/` directory

**Cause:** A type annotation is using `any` or a field was added without updating `shopify/types.ts`.

**Fix:** All Shopify response shapes must be explicitly typed in `shopify/types.ts`. The `shopify/` directory must compile with zero errors under `strict: true`. Run `npx tsc --noEmit` to see all type errors.

---

### Shopify is rate-limiting requests from your server

**Cause:** The `Shopify-Storefront-Buyer-IP` header is not being sent, so Shopify sees all traffic as coming from your server's single IP.

**Fix:** Every call to `shopifyFetch` in a request context must include `buyerIP` extracted from the `x-forwarded-for` header. This is handled automatically if you follow the patterns in `SKILL.md` — trace back any fetch that's missing the `buyerIP` argument.

---

## 📋 Skill Files

| File | Purpose |
|---|---|
| `SKILL.md` | Architecture rules, non-negotiables, implementation patterns |
| `CONVENTIONS.md` | Strict folder structure, data fetching rules, styling rules |
| `PROMPTS.md` | 9-step build workflow Claude follows from scaffold to verification |
| `shopify/types.ts` | TypeScript types for all Shopify data shapes |
| `shopify/queries.ts` | GraphQL queries with reusable fragments |
| `shopify/mutations.ts` | GraphQL cart mutations |
| `shopify/storefront.ts` | Storefront API client — single fetch entry point |
| `components/` | ProductCard, AddToCart, CartDrawer |
| `app/` | Home, product detail, cart, Server Actions, revalidation webhook |

---

## 🔐 Security Checklist

Before going to production, confirm:

- [ ] `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` has no `NEXT_PUBLIC_` prefix anywhere
- [ ] Admin API token is not present in the project
- [ ] `cartId` cookie is `httpOnly: true`
- [ ] Revalidation route validates HMAC before processing any payload
- [ ] Shopify global IDs (`gid://shopify/...`) are not exposed in public URLs — use handles

---

## 📄 License

MIT
