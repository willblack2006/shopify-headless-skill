# Conventions

Strict rules. No exceptions without documented justification.

---

## Folder and File Structure

```
shopify/
  storefront.ts     # All Storefront API access — fetch function + data helpers
  queries.ts        # GraphQL query strings and fragments
  mutations.ts      # GraphQL mutation strings
  types.ts          # All Shopify TypeScript types

app/
  page.tsx                         # Home — product grid (Server Component)
  products/[handle]/page.tsx       # Product detail (Server Component)
  cart/page.tsx                    # Cart (Server Component)
  actions/
    cart.ts                        # 'use server' — all cart mutations
  api/
    revalidate/route.ts            # POST — Shopify webhook handler

components/
  ProductCard.tsx                  # Presentational only (no 'use client')
  AddToCart.tsx                    # 'use client' — calls Server Action
  CartDrawer.tsx                   # 'use client' — calls Server Actions
```

Rules:
- `shopify/` is the only directory that imports from the Storefront API
- Pages never import from each other
- Components never call `shopifyFetch` directly — they receive data as props or call Server Actions
- Server Actions live exclusively in `app/actions/`
- No barrel `index.ts` files — import directly from the source file

---

## Data Fetching Rules

- Every Shopify fetch goes through `shopifyFetch` in `shopify/storefront.ts`
- Public helper functions (`getProducts`, `getProductByHandle`, `getCart`, etc.) are exported from `storefront.ts` and used in Server Components
- Pass `buyerIP` extracted from `x-forwarded-for` to every public helper — propagate it into `shopifyFetch` as the `Shopify-Storefront-Buyer-IP` header
- Queries use `next: { tags: [...] }` for caching — use constants from `TAGS`
- Mutations always set `cache: 'no-store'`
- GraphQL fragments are defined in `queries.ts` and composed into full queries using string interpolation
- `flattenConnection` is used on every connection — no inline `edges.map(e => e.node)`

---

## Server vs Client Component Rules

**Server Components:**
- All pages (`app/**/*.tsx`)
- `ProductCard.tsx`
- `generateStaticParams` and `generateMetadata` are always in Server Component page files
- Shopify data fetching always happens in Server Components

**Client Components (`'use client'`):**
- `AddToCart.tsx`
- `CartDrawer.tsx`
- Any component with click handlers, `useState`, `useEffect`, `useTransition`, or `useOptimistic`

**Rules:**
- Never call `shopifyFetch` inside a Client Component
- Never import Server Actions into Server Components — Server Actions are called by Client Components only
- Fetch data in the nearest Server Component ancestor and pass as props to Client Components
- Never use `useEffect` to fetch Shopify data

---

## Cart State Rules

- `cartId` is stored in an HTTP-only cookie named `cartId`
- Cookie settings: `httpOnly: true`, `secure: true` (production only), `sameSite: 'lax'`, `path: '/'`, `maxAge: 604800` (7 days)
- Cart creation, line addition, line update, and line removal are all `'use server'` actions in `app/actions/cart.ts`
- Never store `cartId` in `localStorage`, `sessionStorage`, or React state
- Server Actions always call `revalidateTag(TAGS.cart)` after a successful mutation
- Server Actions return `{ error?: string }` — all mutation errors are caught and returned, never thrown to the client
- Forward buyer IP in all Server Actions that call Storefront API mutations

---

## Checkout Flow Rules

- Checkout is always initiated by redirecting to `cart.checkoutUrl` — never use `checkoutCreate`
- The `checkoutUrl` is a Shopify-hosted checkout URL — do not attempt to build a custom checkout UI
- Never show tax estimates from cart data — `totalTaxAmount` is deprecated in 2025-01; taxes are only shown at Shopify checkout
- The checkout button is an `<a href={cart.checkoutUrl}>` anchor tag — not a `<button>` with a client-side redirect
- If the store has a custom checkout domain, replace the `myshopify.com` portion in `checkoutUrl` with the custom domain before rendering

---

## Security Rules

- `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` must never appear in any value prefixed with `NEXT_PUBLIC_`
- Never add the Admin API token to the frontend project — this is a critical security violation
- The revalidation webhook route validates the Shopify HMAC signature before processing any payload or calling `revalidateTag`
- Cart cookie is `httpOnly` — JavaScript cannot read it in the browser
- Never log environment variable values in server output or error responses
- Never expose internal Shopify global IDs (e.g., `gid://shopify/Product/123`) in public URLs — use handles

---

## Styling Rules

- Tailwind CSS only — no CSS-in-JS, no CSS modules, no styled-components
- No custom CSS files except for Tailwind's base `globals.css`
- No inline `style` attributes — use Tailwind classes exclusively
- Images use Next.js `<Image>` component with explicit `width` and `height` from the Shopify image object
- Aspect ratios are enforced with `aspect-square`, `aspect-video` etc. — no fixed pixel heights on image containers
- Loading states use `disabled` + `pointer-events-none` + `opacity-60` patterns — no spinner libraries
- Error states render inline near the triggering element — no third-party toast libraries in base implementation
