export type Money = {
  amount: string;
  currencyCode: string;
};

export type ShopifyImage = {
  url: string;
  altText: string | null;
  width: number;
  height: number;
};

export type SelectedOption = {
  name: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  title: string;
  availableForSale: boolean;
  quantityAvailable: number | null;
  selectedOptions: SelectedOption[];
  price: Money;
  compareAtPrice: Money | null;
};

export type ProductOption = {
  name: string;
  values: string[];
};

export type Product = {
  id: string;
  title: string;
  handle: string;
  description: string;
  descriptionHtml: string;
  featuredImage: ShopifyImage | null;
  images: Connection<ShopifyImage>;
  options: ProductOption[];
  variants: Connection<ProductVariant>;
  priceRange: {
    minVariantPrice: Money;
    maxVariantPrice: Money;
  };
  seo: {
    title: string | null;
    description: string | null;
  };
};

export type CartLineMerchandise = {
  id: string;
  title: string;
  selectedOptions: SelectedOption[];
  price: Money;
  product: {
    title: string;
    handle: string;
    featuredImage: ShopifyImage | null;
  };
};

export type CartLineItem = {
  id: string;
  quantity: number;
  merchandise: CartLineMerchandise;
  cost: {
    totalAmount: Money;
  };
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  lines: Connection<CartLineItem>;
  cost: {
    subtotalAmount: Money;
    totalAmount: Money;
  };
};

export type Connection<T> = {
  edges: Array<{ node: T }>;
  pageInfo?: {
    hasNextPage: boolean;
    hasPreviousPage: boolean;
    startCursor: string | null;
    endCursor: string | null;
  };
};

export type ShopifyFetchOptions = {
  query: string;
  variables?: Record<string, unknown>;
  tags?: string[];
  cache?: RequestCache;
  buyerIP?: string | null;
};

export type ShopifyResponse<T> = {
  data: T;
  errors?: Array<{ message: string }>;
};

export type UserError = {
  field: string[] | null;
  message: string;
};
