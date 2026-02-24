import { headers } from 'next/headers';
import { getProducts, flattenConnection } from '@/shopify/storefront';
import { ProductCard } from '@/components/ProductCard';

export const revalidate = false;
export const dynamicParams = true;

export default async function HomePage() {
  const headerStore = await headers();
  const buyerIP =
    headerStore.get('x-forwarded-for')?.split(',')[0].trim() ?? null;

  const { products } = await getProducts({ first: 20, buyerIP });
  const productList = flattenConnection(products);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="mb-8 text-3xl font-bold text-gray-900">Products</h1>
      {productList.length === 0 ? (
        <p className="text-gray-500">No products found.</p>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {productList.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
