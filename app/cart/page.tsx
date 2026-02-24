import { cookies, headers } from 'next/headers';
import Link from 'next/link';
import { getCart, flattenConnection, formatMoney } from '@/shopify/storefront';

export const dynamic = 'force-dynamic';

export default async function CartPage() {
  const cookieStore = await cookies();
  const cartId = cookieStore.get('cartId')?.value;

  const headerStore = await headers();
  const buyerIP =
    headerStore.get('x-forwarded-for')?.split(',')[0].trim() ?? null;

  const cart = cartId ? await getCart(cartId, buyerIP) : null;
  const lines = cart ? flattenConnection(cart.lines) : [];

  if (!cart || lines.length === 0) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-gray-900">Your cart is empty</h1>
        <p className="mt-4 text-sm text-gray-500">
          Add some products to get started.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-lg bg-black px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-gray-800"
        >
          Continue shopping
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-2xl font-bold text-gray-900">Cart</h1>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-3">
        {/* Line items */}
        <div className="lg:col-span-2">
          <ul className="divide-y divide-gray-200">
            {lines.map((line) => (
              <li key={line.id} className="flex gap-4 py-6">
                {line.merchandise.product.featuredImage && (
                  <div className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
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
                    <Link
                      href={`/products/${line.merchandise.product.handle}`}
                      className="text-sm font-medium text-gray-900 hover:underline"
                    >
                      {line.merchandise.product.title}
                    </Link>
                    {line.merchandise.title !== 'Default Title' && (
                      <p className="mt-0.5 text-xs text-gray-500">
                        {line.merchandise.title}
                      </p>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">Qty: {line.quantity}</p>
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
        </div>

        {/* Order summary */}
        <div className="h-fit rounded-xl border border-gray-200 p-6">
          <h2 className="text-lg font-medium text-gray-900">Order summary</h2>
          <div className="mt-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">
                {formatMoney(
                  cart.cost.subtotalAmount.amount,
                  cart.cost.subtotalAmount.currencyCode,
                )}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Total</span>
              <span className="font-medium">
                {formatMoney(
                  cart.cost.totalAmount.amount,
                  cart.cost.totalAmount.currencyCode,
                )}
              </span>
            </div>
            <p className="text-xs text-gray-400">
              Taxes and shipping calculated at checkout.
            </p>
          </div>
          <a
            href={cart.checkoutUrl}
            className="mt-6 block w-full rounded-lg bg-black py-3 text-center text-sm font-medium text-white transition-colors hover:bg-gray-800"
          >
            Proceed to checkout
          </a>
        </div>
      </div>
    </main>
  );
}
