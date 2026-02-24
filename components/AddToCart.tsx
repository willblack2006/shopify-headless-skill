'use client';

import { useTransition } from 'react';
import { addItem } from '@/app/actions/cart';
import type { ProductVariant } from '@/shopify/types';

type AddToCartProps = {
  variant: Pick<ProductVariant, 'id' | 'availableForSale'> | null;
};

export function AddToCart({ variant }: AddToCartProps) {
  const [isPending, startTransition] = useTransition();

  const isDisabled = !variant || !variant.availableForSale || isPending;

  function handleClick() {
    if (!variant || !variant.availableForSale) return;
    startTransition(async () => {
      const result = await addItem(variant.id);
      if (result.error) {
        // Replace with a toast notification in production
        alert(result.error);
      }
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={isDisabled}
      className="w-full rounded-lg bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500"
    >
      {isPending
        ? 'Adding...'
        : !variant
          ? 'Select a variant'
          : !variant.availableForSale
            ? 'Out of stock'
            : 'Add to cart'}
    </button>
  );
}
