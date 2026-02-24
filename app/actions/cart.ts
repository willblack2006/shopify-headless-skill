'use server';

import { cookies, headers } from 'next/headers';
import { revalidateTag } from 'next/cache';
import {
  addCartLines,
  createCart,
  removeCartLines,
  updateCartLines,
  TAGS,
} from '@/shopify/storefront';

const CART_COOKIE_NAME = 'cartId';

const CART_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 60 * 60 * 24 * 7, // 7 days
};

async function getBuyerIP(): Promise<string | null> {
  const headerStore = await headers();
  const forwarded = headerStore.get('x-forwarded-for');
  return forwarded ? forwarded.split(',')[0].trim() : null;
}

async function getOrCreateCart(): Promise<string> {
  const cookieStore = await cookies();
  const existingId = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (existingId) return existingId;

  const buyerIP = await getBuyerIP();
  const cart = await createCart(buyerIP);
  cookieStore.set(CART_COOKIE_NAME, cart.id, CART_COOKIE_OPTIONS);
  return cart.id;
}

export async function addItem(merchandiseId: string): Promise<{ error?: string }> {
  try {
    const [cartId, buyerIP] = await Promise.all([getOrCreateCart(), getBuyerIP()]);
    await addCartLines(cartId, [{ merchandiseId, quantity: 1 }], buyerIP);
    revalidateTag(TAGS.cart);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to add item to cart' };
  }
}

export async function updateItem(
  lineId: string,
  quantity: number,
): Promise<{ error?: string }> {
  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!cartId) return { error: 'Cart not found' };

    const buyerIP = await getBuyerIP();
    if (quantity === 0) {
      await removeCartLines(cartId, [lineId], buyerIP);
    } else {
      await updateCartLines(cartId, [{ id: lineId, quantity }], buyerIP);
    }
    revalidateTag(TAGS.cart);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to update cart item' };
  }
}

export async function removeItem(lineId: string): Promise<{ error?: string }> {
  try {
    const cookieStore = await cookies();
    const cartId = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!cartId) return { error: 'Cart not found' };

    const buyerIP = await getBuyerIP();
    await removeCartLines(cartId, [lineId], buyerIP);
    revalidateTag(TAGS.cart);
    return {};
  } catch (err) {
    return { error: err instanceof Error ? err.message : 'Failed to remove cart item' };
  }
}
