'use client';

import { useTransition } from 'react';
import { updateItem, removeItem } from '@/app/actions/cart';
import { flattenConnection, formatMoney } from '@/shopify/storefront';
import type { Cart } from '@/shopify/types';

type CartDrawerProps = {
  cart: Cart | null;
};

export function CartDrawer({ cart }: CartDrawerProps) {
  const [isPending, startTransition] = useTransition();

  const lines = cart ? flattenConnection(cart.lines) : [];

  function handleQuantityChange(lineId: string, quantity: number) {
    startTransition(async () => {
      const result = await updateItem(lineId, quantity);
      if (result.error) {
        alert(result.error);
      }
    });
  }

  function handleRemove(lineId: string) {
    startTransition(async () => {
      const result = await removeItem(lineId);
      if (result.error) {
        alert(result.error);
      }
    });
  }

  if (lines.length === 0) {
    return (
      <div className="flex h-40 items-center justify-center">
        <p className="text-sm text-gray-500">Your cart is empty.</p>
      </div>
    );
  }

  return (
    <div className={isPending ? 'pointer-events-none opacity-60' : ''}>
      <ul className="divide-y divide-gray-200">
        {lines.map((line) => (
          <li key={line.id} className="flex gap-4 py-4">
            {line.merchandise.product.featuredImage && (
              <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                <img
                  src={line.merchandise.product.featuredImage.url}
                  alt={
                    line.merchandise.product.featuredImage.altText ??
                    line.merchandise.product.title
                  }
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="flex flex-1 flex-col justify-between">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {line.merchandise.product.title}
                </p>
                {line.merchandise.title !== 'Default Title' && (
                  <p className="mt-0.5 text-xs text-gray-500">
                    {line.merchandise.title}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleQuantityChange(line.id, line.quantity - 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-gray-300 text-sm hover:border-gray-400"
                    aria-label="Decrease quantity"
                  >
                    −
                  </button>
                  <span className="w-4 text-center text-sm">{line.quantity}</span>
                  <button
                    onClick={() => handleQuantityChange(line.id, line.quantity + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded border border-gray-300 text-sm hover:border-gray-400"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <button
                  onClick={() => handleRemove(line.id)}
                  className="text-xs text-gray-400 hover:text-red-500"
                >
                  Remove
                </button>
              </div>
            </div>

            <p className="text-sm font-medium text-gray-900">
              {formatMoney(
                line.cost.totalAmount.amount,
                line.cost.totalAmount.currencyCode,
              )}
            </p>
          </li>
        ))}
      </ul>

      {cart && (
        <div className="mt-6 space-y-4 border-t border-gray-200 pt-6">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Subtotal</span>
            <span className="font-medium">
              {formatMoney(
                cart.cost.subtotalAmount.amount,
                cart.cost.subtotalAmount.currencyCode,
              )}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Taxes and shipping calculated at checkout.
          </p>
          <a
            href={cart.checkoutUrl}
            className="block w-full rounded-lg bg-black py-3 text-center text-sm font-medium text-white transition-colors hover:bg-gray-800"
          >
            Proceed to checkout
          </a>
        </div>
      )}
    </div>
  );
}
