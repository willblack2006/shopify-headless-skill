import { notFound } from 'next/navigation';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import Image from 'next/image';
import {
  getProductByHandle,
  getProducts,
  flattenConnection,
  formatMoney,
} from '@/shopify/storefront';
import { AddToCart } from '@/components/AddToCart';

export const revalidate = false;
export const dynamicParams = true;

type Props = {
  params: Promise<{ handle: string }>;
};

export async function generateStaticParams() {
  const { products } = await getProducts({ first: 250 });
  return flattenConnection(products).map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const product = await getProductByHandle(handle);
  if (!product) return {};

  return {
    title: product.seo.title ?? product.title,
    description: product.seo.description ?? product.description,
    openGraph: product.featuredImage
      ? { images: [{ url: product.featuredImage.url }] }
      : undefined,
  };
}

export default async function ProductPage({ params }: Props) {
  const { handle } = await params;

  const headerStore = await headers();
  const buyerIP =
    headerStore.get('x-forwarded-for')?.split(',')[0].trim() ?? null;

  const product = await getProductByHandle(handle, buyerIP);
  if (!product) notFound();

  const variants = flattenConnection(product.variants);
  const images = flattenConnection(product.images);
  const firstAvailableVariant =
    variants.find((v) => v.availableForSale) ?? variants[0] ?? null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
        {/* Images */}
        <div className="space-y-4">
          {images.length > 0 ? (
            <div className="aspect-square overflow-hidden rounded-xl bg-gray-100">
              <Image
                src={images[0].url}
                alt={images[0].altText ?? product.title}
                width={images[0].width}
                height={images[0].height}
                className="h-full w-full object-cover"
                priority
              />
            </div>
          ) : (
            <div className="aspect-square rounded-xl bg-gray-100" />
          )}
          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.slice(1).map((image, i) => (
                <div
                  key={i}
                  className="aspect-square overflow-hidden rounded-lg bg-gray-100"
                >
                  <Image
                    src={image.url}
                    alt={image.altText ?? product.title}
                    width={image.width}
                    height={image.height}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{product.title}</h1>
            <p className="mt-2 text-2xl font-medium text-gray-700">
              {formatMoney(
                product.priceRange.minVariantPrice.amount,
                product.priceRange.minVariantPrice.currencyCode,
              )}
            </p>
          </div>

          {product.options
            .filter((o) => !(o.values.length === 1 && o.values[0] === 'Default Title'))
            .map((option) => (
              <div key={option.name}>
                <p className="mb-2 text-sm font-medium text-gray-900">
                  {option.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  {option.values.map((value) => (
                    <span
                      key={value}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm"
                    >
                      {value}
                    </span>
                  ))}
                </div>
              </div>
            ))}

          <AddToCart variant={firstAvailableVariant} />

          {product.descriptionHtml && (
            <div
              className="prose prose-sm max-w-none text-gray-600"
              dangerouslySetInnerHTML={{ __html: product.descriptionHtml }}
            />
          )}
        </div>
      </div>
    </main>
  );
}
