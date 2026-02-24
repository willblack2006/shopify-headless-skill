import type {
  Cart,
  Connection,
  Product,
  ShopifyFetchOptions,
  ShopifyResponse,
  UserError,
} from './types';
import {
  GET_CART_QUERY,
  GET_PRODUCT_BY_HANDLE_QUERY,
  GET_PRODUCTS_QUERY,
} from './queries';
import {
  CART_CREATE_MUTATION,
  CART_LINES_ADD_MUTATION,
  CART_LINES_REMOVE_MUTATION,
  CART_LINES_UPDATE_MUTATION,
} from './mutations';

export const TAGS = {
  products: 'products',
  collections: 'collections',
  cart: 'cart',
} as const;

const API_VERSION = '2025-01';

function getEndpoint(): string {
  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  if (!domain) throw new Error('SHOPIFY_STORE_DOMAIN is not set');
  return `https://${domain}/api/${API_VERSION}/graphql.json`;
}

function getPrivateToken(): string {
  const token = process.env.SHOPIFY_STOREFRONT_PRIVATE_TOKEN;
  if (!token) throw new Error('SHOPIFY_STOREFRONT_PRIVATE_TOKEN is not set');
  return token;
}

function throwOnUserErrors(errors: UserError[], context: string): void {
  if (errors.length > 0) {
    throw new Error(`${context}: ${errors.map((e) => e.message).join('; ')}`);
  }
}

export async function shopifyFetch<T>({
  query,
  variables,
  tags,
  cache,
  buyerIP,
}: ShopifyFetchOptions): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Shopify-Storefront-Private-Token': getPrivateToken(),
  };

  if (buyerIP) {
    headers['Shopify-Storefront-Buyer-IP'] = buyerIP;
  }

  const fetchOptions: RequestInit =
    cache === 'no-store'
      ? { cache: 'no-store' }
      : { next: { tags: tags ?? [] } };

  const res = await fetch(getEndpoint(), {
    method: 'POST',
    headers,
    body: JSON.stringify({ query, variables }),
    ...fetchOptions,
  });

  if (!res.ok) {
    throw new Error(`Shopify API responded with ${res.status} ${res.statusText}`);
  }

  const json: ShopifyResponse<T> = await res.json();

  if (json.errors?.length) {
    throw new Error(json.errors.map((e) => e.message).join('; '));
  }

  return json.data;
}

export function flattenConnection<T>(connection: Connection<T>): T[] {
  return connection.edges.map((edge) => edge.node);
}

export function formatMoney(amount: string, currencyCode: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currencyCode,
  }).format(parseFloat(amount));
}

// Products

export async function getProducts(options: {
  first?: number;
  after?: string;
  sortKey?: string;
  reverse?: boolean;
  buyerIP?: string | null;
} = {}): Promise<{ products: Connection<Product> }> {
  const { first = 20, after, sortKey, reverse, buyerIP } = options;
  return shopifyFetch<{ products: Connection<Product> }>({
    query: GET_PRODUCTS_QUERY,
    variables: { first, after, sortKey, reverse },
    tags: [TAGS.products],
    buyerIP,
  });
}

export async function getProductByHandle(
  handle: string,
  buyerIP?: string | null,
): Promise<Product | null> {
  const data = await shopifyFetch<{ product: Product | null }>({
    query: GET_PRODUCT_BY_HANDLE_QUERY,
    variables: { handle },
    tags: [TAGS.products, `product-${handle}`],
    buyerIP,
  });
  return data.product;
}

// Cart

export async function getCart(
  cartId: string,
  buyerIP?: string | null,
): Promise<Cart | null> {
  const data = await shopifyFetch<{ cart: Cart | null }>({
    query: GET_CART_QUERY,
    variables: { cartId },
    cache: 'no-store',
    buyerIP,
  });
  return data.cart;
}

export async function createCart(buyerIP?: string | null): Promise<Cart> {
  const data = await shopifyFetch<{
    cartCreate: { cart: Cart; userErrors: UserError[] };
  }>({
    query: CART_CREATE_MUTATION,
    variables: { input: {} },
    cache: 'no-store',
    buyerIP,
  });
  throwOnUserErrors(data.cartCreate.userErrors, 'cartCreate');
  return data.cartCreate.cart;
}

export async function addCartLines(
  cartId: string,
  lines: Array<{ merchandiseId: string; quantity: number }>,
  buyerIP?: string | null,
): Promise<Cart> {
  const data = await shopifyFetch<{
    cartLinesAdd: { cart: Cart; userErrors: UserError[] };
  }>({
    query: CART_LINES_ADD_MUTATION,
    variables: { cartId, lines },
    cache: 'no-store',
    buyerIP,
  });
  throwOnUserErrors(data.cartLinesAdd.userErrors, 'cartLinesAdd');
  return data.cartLinesAdd.cart;
}

export async function updateCartLines(
  cartId: string,
  lines: Array<{ id: string; quantity: number }>,
  buyerIP?: string | null,
): Promise<Cart> {
  const data = await shopifyFetch<{
    cartLinesUpdate: { cart: Cart; userErrors: UserError[] };
  }>({
    query: CART_LINES_UPDATE_MUTATION,
    variables: { cartId, lines },
    cache: 'no-store',
    buyerIP,
  });
  throwOnUserErrors(data.cartLinesUpdate.userErrors, 'cartLinesUpdate');
  return data.cartLinesUpdate.cart;
}

export async function removeCartLines(
  cartId: string,
  lineIds: string[],
  buyerIP?: string | null,
): Promise<Cart> {
  const data = await shopifyFetch<{
    cartLinesRemove: { cart: Cart; userErrors: UserError[] };
  }>({
    query: CART_LINES_REMOVE_MUTATION,
    variables: { cartId, lineIds },
    cache: 'no-store',
    buyerIP,
  });
  throwOnUserErrors(data.cartLinesRemove.userErrors, 'cartLinesRemove');
  return data.cartLinesRemove.cart;
}
