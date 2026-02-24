import Image from 'next/image';
import Link from 'next/link';
import { formatMoney } from '@/shopify/storefront';
import type { Product } from '@/shopify/types';

type ProductCardProps = {
  product: Pick<Product, 'handle' | 'title' | 'featuredImage' | 'priceRange'>;
};

export function ProductCard({ product }: ProductCardProps) {
  const { handle, title, featuredImage, priceRange } = product;
  const price = priceRange.minVariantPrice;

  return (
    <Link href={`/products/${handle}`} className="group block">
      <div className="aspect-square overflow-hidden rounded-lg bg-gray-100">
        {featuredImage ? (
          <Image
            src={featuredImage.url}
            alt={featuredImage.altText ?? title}
            width={featuredImage.width}
            height={featuredImage.height}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">
            No image
          </div>
        )}
      </div>
      <div className="mt-3 space-y-1">
        <h3 className="line-clamp-2 text-sm font-medium text-gray-900">{title}</h3>
        <p className="text-sm text-gray-600">
          {formatMoney(price.amount, price.currencyCode)}
        </p>
      </div>
    </Link>
  );
}
