# Build Workflow

Instructions Claude Code follows when building a Shopify headless site. Execute in order. No step is optional.

---

## Step 1 — Gather Requirements

Ask the user the following questions before writing any code. Collect all answers before proceeding.

**Required questions:**

1. What is your Shopify store domain? (format: `your-store.myshopify.com`)
2. Do you have a private Storefront API token? If not, instruct: go to Shopify Admin → Settings → Apps → Develop apps → Create an app → configure Storefront API scopes → install → copy the private token.
3. What is your store's primary locale and currency? (e.g., `en-US`, `USD`)
4. How many products does the catalog have? (affects `generateStaticParams` pagination strategy)
5. Does the store use product variants? (e.g., size, color) — determines variant selector complexity
6. Is customer authentication required? (if yes, use Customer Account API — separate implementation)
7. What is the deployment target? (default: Vercel — affects environment variable setup)

Do not begin implementation until all seven questions are answered.

---

## Step 2 — Bootstrap Project

If no Next.js project exists, run:

```bash
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
```

Create `.env.local` with:

```bash
SHOPIFY_STORE_DOMAIN=<user-provided>
SHOPIFY_STOREFRONT_PRIVATE_TOKEN=<user-provided>
SHOPIFY_REVALIDATION_SECRET=<generate a random 32-char string>
```

Verify `tsconfig.json` has `"strict": true`. Enable it if not present.

---

## Step 3 — Implement Shopify Types

Create `shopify/types.ts` first. All other Shopify files depend on it.

Required types:
- `Money` — `{ amount: string; currencyCode: string }`
- `ShopifyImage` — `{ url: string; altText: string | null; width: number; height: number }`
- `SelectedOption` — `{ name: string; value: string }`
- `ProductVariant` — full variant shape including `availableForSale`, `quantityAvailable`, `selectedOptions`, `price`, `compareAtPrice`
- `ProductOption` — `{ name: string; values: string[] }`
- `Product` — full product shape including `variants`, `options`, `images`, `priceRange`, `seo`
- `CartLineMerchandise` — variant fields on a cart line
- `CartLineItem` — `{ id, quantity, merchandise, cost }`
- `Cart` — `{ id, checkoutUrl, totalQuantity, lines, cost }`
- `Connection<T>` — `{ edges: Array<{ node: T }>; pageInfo?: { hasNextPage, endCursor } }`
- `ShopifyFetchOptions` — `{ query, variables?, tags?, cache? }`
- `ShopifyResponse<T>` — `{ data: T; errors?: Array<{ message: string }> }`
- `UserError` — `{ field: string[] | null; message: string }`
- `TAGS` constant — `{ products, collections, cart }`

---

## Step 4 — Implement GraphQL Operations

### Required Queries (`shopify/queries.ts`)

**Fragment — `ProductVariant`:**
- `id`, `title`, `availableForSale`, `quantityAvailable`, `selectedOptions { name value }`, `price { amount currencyCode }`, `compareAtPrice { amount currencyCode }`

**Fragment — `ProductDetails`:**
- Composes `ProductVariant` fragment
- `id`, `title`, `handle`, `description`, `descriptionHtml`, `featuredImage`, `images(first: 10)`, `options { name values }`, `priceRange`, `seo { title description }`, `variants(first: 250)`

**`GET_PRODUCTS_QUERY`:**
- Variables: `$first: Int!`, `$after: String`, `$sortKey: ProductSortKeys`, `$reverse: Boolean`
- Fields: `id`, `title`, `handle`, `featuredImage`, `priceRange.minVariantPrice`, `variants(first: 1)` for availability check
- Include `pageInfo { hasNextPage endCursor }`

**`GET_PRODUCT_BY_HANDLE_QUERY`:**
- Variable: `$handle: String!`
- Use `ProductDetails` fragment

**`GET_CART_QUERY`:**
- Variable: `$cartId: ID!`
- Fields: `id`, `checkoutUrl`, `totalQuantity`, `lines(first: 100)` with full merchandise inline fragment `... on ProductVariant`, `cost { subtotalAmount, totalAmount }` — do NOT include `totalTaxAmount`

### Required Mutations (`shopify/mutations.ts`)

**`CART_CREATE_MUTATION`:**
- Variable: `$input: CartInput!`
- Return: full `Cart` shape + `userErrors { field message }`

**`CART_LINES_ADD_MUTATION`:**
- Variables: `$cartId: ID!`, `$lines: [CartLineInput!]!`
- Return: full `Cart` shape + `userErrors { field message }`

**`CART_LINES_UPDATE_MUTATION`:**
- Variables: `$cartId: ID!`, `$lines: [CartLineUpdateInput!]!`
- Return: updated `Cart` shape + `userErrors { field message }`

**`CART_LINES_REMOVE_MUTATION`:**
- Variables: `$cartId: ID!`, `$lineIds: [ID!]!`
- Return: updated `Cart` shape + `userErrors { field message }`

---

## Step 5 — Implement Storefront API Client

Create `shopify/storefront.ts`:

1. Validate `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` at call time — throw descriptive errors if missing
2. Endpoint: `https://${SHOPIFY_STORE_DOMAIN}/api/2025-01/graphql.json`
3. `shopifyFetch<T>` must:
   - Accept `{ query, variables, tags, cache, buyerIP }`
   - Set `Shopify-Storefront-Private-Token` header
   - Set `Shopify-Storefront-Buyer-IP` header when `buyerIP` is provided
   - Apply `next: { tags }` for cacheable queries
   - Apply `cache: 'no-store'` for mutations
   - Throw on non-OK HTTP status
   - Throw on GraphQL `errors` array
4. Export `TAGS` constant
5. Export `flattenConnection<T>(connection: Connection<T>): T[]`
6. Export `formatMoney(amount: string, currencyCode: string): string` using `Intl.NumberFormat`
7. Export: `getProducts`, `getProductByHandle`, `getCart`, `createCart`, `addCartLines`, `updateCartLines`, `removeCartLines`
8. All cart mutation helpers must throw if `userErrors.length > 0`

---

## Step 6 — Implement Cart Server Actions

Create `app/actions/cart.ts` with `'use server'` directive at top.

Required functions:
- `addItem(merchandiseId: string): Promise<{ error?: string }>`
- `updateItem(lineId: string, quantity: number): Promise<{ error?: string }>`
- `removeItem(lineId: string): Promise<{ error?: string }>`

Internal helpers:
- `getBuyerIP()` — reads `x-forwarded-for` from `headers()`, returns first IP
- `getOrCreateCart()` — reads `cartId` cookie; if missing, calls `createCart()` and sets cookie

Cookie settings:
- Name: `cartId`
- `httpOnly: true`, `secure: process.env.NODE_ENV === 'production'`, `sameSite: 'lax'`, `path: '/'`, `maxAge: 604800`

Every action catches errors and returns `{ error: string }` — never rethrow to client.
Every successful mutation calls `revalidateTag(TAGS.cart)`.

---

## Step 7 — Implement Components

### `components/ProductCard.tsx`
- No `'use client'` directive
- Props: `{ product: Pick<Product, 'handle' | 'title' | 'featuredImage' | 'priceRange'> }`
- Renders: `<Link href={/products/${handle}}>`, Next.js `<Image>`, title, formatted price
- No state, no event handlers

### `components/AddToCart.tsx`
- `'use client'` directive
- Props: `{ variant: Pick<ProductVariant, 'id' | 'availableForSale'> | null }`
- Uses `useTransition` — `startTransition(async () => await addItem(variant.id))`
- Button text states: "Add to cart" | "Adding..." | "Out of stock" | "Select a variant"
- Disabled when: `isPending`, `!variant`, `!variant.availableForSale`

### `components/CartDrawer.tsx`
- `'use client'` directive
- Props: `{ cart: Cart | null }`
- Renders line items with quantity controls calling `updateItem` and `removeItem`
- Shows subtotal from `cart.cost.subtotalAmount`
- Checkout button is `<a href={cart.checkoutUrl}>` — not a client-side navigate
- "Taxes and shipping calculated at checkout." — no tax amount displayed
- Empty state: "Your cart is empty."
- Wrap in `pointer-events-none opacity-60` while `isPending`

---

## Step 8 — Implement Pages

### `app/page.tsx`
- Server Component — no `'use client'`
- Extract buyer IP from `headers()` → `x-forwarded-for`
- Call `getProducts({ first: 20, buyerIP })`
- Call `flattenConnection(products)` before mapping
- Render grid: `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`
- `export const revalidate = false`
- `export const dynamicParams = true`

### `app/products/[handle]/page.tsx`
- Server Component
- `params` is `Promise<{ handle: string }>` in Next.js 15 — always `await params`
- `generateStaticParams`: call `getProducts({ first: 250 })`, return `[{ handle }]` for each
- `generateMetadata`: call `getProductByHandle(handle)`, return `{ title, description, openGraph }`
- `notFound()` if product is null
- Render: images, title, price, options, `<AddToCart variant={firstAvailableVariant} />`
- `firstAvailableVariant`: find first variant where `availableForSale === true`; fall back to `variants[0]`
- `export const revalidate = false`
- `export const dynamicParams = true`

### `app/cart/page.tsx`
- Server Component
- `export const dynamic = 'force-dynamic'`
- Read `cartId` from `cookies()`
- If no `cartId`, render empty cart state with link to home
- Call `getCart(cartId, buyerIP)` — if returns null, render empty state
- Render line items table, order summary with subtotal and total, checkout anchor tag
- Checkout button: `<a href={cart.checkoutUrl}>Proceed to checkout</a>`
- "Taxes and shipping calculated at checkout." text next to summary

### `app/api/revalidate/route.ts`
- Export `async function POST(req: NextRequest)`
- Validate HMAC: compute `HMAC-SHA256` of raw request body using `SHOPIFY_REVALIDATION_SECRET`, compare to `x-shopify-hmac-sha256` header using timing-safe comparison
- Return 401 if HMAC is invalid
- Read `x-shopify-topic` header
- Call `revalidateTag(TAGS.products)` if topic starts with `products/`
- Call `revalidateTag(TAGS.collections)` if topic starts with `collections/`
- Return `NextResponse.json({ revalidated: true, now: Date.now() })`

---

## Step 9 — Verification Checklist

Before declaring the build complete, verify:

- [ ] `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` are in `.env.local`
- [ ] No `NEXT_PUBLIC_SHOPIFY_STOREFRONT_PRIVATE_TOKEN` exists anywhere
- [ ] All cart mutations go through `app/actions/cart.ts`
- [ ] `checkoutUrl` is used for checkout — `checkoutCreate` does not exist in the codebase
- [ ] `totalTaxAmount` is not requested or displayed anywhere
- [ ] `userErrors` is checked in all mutation helpers in `storefront.ts`
- [ ] `Shopify-Storefront-Buyer-IP` is passed in `shopifyFetch` when `buyerIP` is provided
- [ ] `cartId` cookie is `httpOnly`
- [ ] Revalidation route validates HMAC before processing
- [ ] `generateMetadata` is exported from all product pages
- [ ] `generateStaticParams` is exported from all product pages
- [ ] `flattenConnection` is used everywhere — no raw `edges.map(e => e.node)` in pages/components
- [ ] Zero TypeScript errors in strict mode
- [ ] No `any` types in `shopify/` directory
