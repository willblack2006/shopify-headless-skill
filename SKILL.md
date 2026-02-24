# Shopify Headless Skill

## Purpose

Enable fast, correct creation of production-grade Shopify headless ecommerce sites using Next.js App Router and the Shopify Storefront API.

This skill defines the architecture, conventions, and implementation patterns Claude Code follows when building Shopify headless storefronts. Every file produced must conform to this document.

---

## Default Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS |
| Shopify API | Storefront API 2025-01 (GraphQL) |
| Deployment target | Vercel |
| Cart persistence | HTTP-only cookie via Server Actions |
| Auth | Not included by default — add Customer Account API if required |

---

## Non-Negotiables

### API Version
- Always pin `2025-01` in the endpoint URL: `https://{domain}/api/2025-01/graphql.json`
- Never use `unstable` in production
- The `checkoutCreate` mutation is dead after 2025-04 — never use it. Use `cartCreate` + `cart.checkoutUrl`
- Never request `totalTaxAmount` from cart cost — deprecated in 2025-01. Taxes are shown only at checkout

### Token Handling
- Use the private Storefront token (`SHOPIFY_STOREFRONT_PRIVATE_TOKEN`) on the server only
- Never prefix it with `NEXT_PUBLIC_` — this exposes it in the client bundle
- Never add the Admin API token to a frontend project under any circumstance
- The Admin API has full write access; exposure is a critical security incident

### Request Headers
- Every server-side Storefront API request must include `Shopify-Storefront-Buyer-IP` with the buyer's real IP
- Without this header, Shopify sees all requests from your server IP and will throttle and flag as bot traffic
- Extract buyer IP from `x-forwarded-for` request header

### Data Layer
- All Storefront API calls go through `shopify/storefront.ts` — no direct fetch calls in pages or components
- All mutations check `userErrors` in the response — never ignore this field
- Mutations always use `cache: 'no-store'`
- Cacheable queries use `next: { tags: [...] }` with semantic tag constants from `TAGS`

### Cart
- Store `cartId` in an HTTP-only cookie via Server Actions — never `localStorage`
- `localStorage` is inaccessible server-side and causes hydration mismatches in Server Components
- Preserve the full Shopify cart ID string including the `?key=` suffix — truncating it causes mutation failures
- All cart mutations run in `'use server'` Server Actions in `app/actions/cart.ts`

### Architecture
- Server Components fetch all data and pass it as props
- Client Components handle only interactivity — click handlers, UI state, optimistic updates
- Never call Shopify APIs from client-side `useEffect`

---

## Required Environment Variables

```bash
# .env.local
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com       # No https://, no trailing slash
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=shpat_xxxx         # Server-only. Never NEXT_PUBLIC_
SHOPIFY_REVALIDATION_SECRET=random_secret_here      # For HMAC webhook validation
```

---

## Required Site Deliverables

Every headless site built with this skill must include:

1. **Home page** — product grid fetched server-side, paginated if catalog exceeds 20 products
2. **Product detail page** — images, variant selector, add-to-cart, price, HTML description, `generateMetadata`
3. **Cart page** — server-rendered line items, quantity display, subtotal, checkout button redirecting to `cart.checkoutUrl`
4. **Cart Server Actions** — `addItem`, `updateItem`, `removeItem` in `app/actions/cart.ts`
5. **Revalidation webhook route** — `app/api/revalidate/route.ts` for tag-based ISR invalidation
6. **`shopify/storefront.ts`** — single entry point for all Storefront API access
7. **TypeScript types** — all Shopify response shapes explicitly typed in `shopify/types.ts`

---

## Implementation Patterns

### Storefront Fetch

```typescript
const data = await shopifyFetch<{ products: Connection<Product> }>({
  query: GET_PRODUCTS_QUERY,
  variables: { first: 20 },
  tags: [TAGS.products],
  buyerIP,
});
```

### Server Action (Cart)

```typescript
'use server';
export async function addItem(merchandiseId: string): Promise<{ error?: string }> {
  try {
    const cartId = await getOrCreateCart();
    await addCartLines(cartId, [{ merchandiseId, quantity: 1 }]);
    revalidateTag(TAGS.cart);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to add item' };
  }
}
```

### Static Generation with ISR

```typescript
export const revalidate = false;        // No time-based revalidation
export const dynamicParams = true;      // ISR: build on first request if not pre-built

export async function generateStaticParams() {
  const { products } = await getProducts({ first: 250 });
  return flattenConnection(products).map((p) => ({ handle: p.handle }));
}
```

### Tag-Based Cache Invalidation (Webhook)

```typescript
// app/api/revalidate/route.ts
const topic = req.headers.get('x-shopify-topic');
if (topic?.startsWith('products/')) revalidateTag(TAGS.products);
if (topic?.startsWith('collections/')) revalidateTag(TAGS.collections);
```

---

## Performance Rules

- Tag all product queries with `TAGS.products`, per-product queries additionally with `product-${handle}`
- Tag cart queries with `TAGS.cart`
- Use `generateStaticParams` for all product and collection pages
- For catalogs over 250 SKUs, paginate using `pageInfo.hasNextPage` and `endCursor`
- Set `export const revalidate = false` on statically generated pages — rely on webhooks for invalidation
- Set `export const dynamicParams = true` for ISR on pages not yet pre-built
- Cart page uses `export const dynamic = 'force-dynamic'` — it reads cookies, cannot be cached

## Security Rules

- HTTP-only cookie for `cartId` with `secure: true` in production, `sameSite: 'lax'`
- Private token in server-only env var — no `NEXT_PUBLIC_` prefix
- Validate Shopify HMAC signature on every revalidation webhook request before calling `revalidateTag`
- Never log or surface `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` in error messages or responses

---

## Quality Bar

- Zero TypeScript errors (`strict: true`)
- All mutations handle `userErrors` — never silently ignore cart or checkout errors
- All product and collection pages have `generateMetadata`
- No `any` types in the Shopify data layer (`shopify/` directory)
- All Shopify response shapes are typed in `shopify/types.ts`
- `flattenConnection` used consistently — no manual `edges.map(e => e.node)` in pages or components
- No placeholder data, no mock functions, no TODO comments in shipped code
