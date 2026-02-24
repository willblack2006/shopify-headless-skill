export const PRODUCT_VARIANT_FRAGMENT = `#graphql
  fragment ProductVariant on ProductVariant {
    id
    title
    availableForSale
    quantityAvailable
    selectedOptions { name value }
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
  }
`;

export const PRODUCT_DETAILS_FRAGMENT = `#graphql
  fragment ProductDetails on Product {
    id
    title
    handle
    description
    descriptionHtml
    featuredImage { url altText width height }
    images(first: 10) {
      edges { node { url altText width height } }
    }
    options { name values }
    priceRange {
      minVariantPrice { amount currencyCode }
      maxVariantPrice { amount currencyCode }
    }
    seo { title description }
    variants(first: 250) {
      edges { node { ...ProductVariant } }
    }
  }
`;

export const GET_PRODUCTS_QUERY = `#graphql
  query getProducts(
    $first: Int!
    $after: String
    $sortKey: ProductSortKeys
    $reverse: Boolean
  ) {
    products(first: $first, after: $after, sortKey: $sortKey, reverse: $reverse) {
      edges {
        node {
          id
          title
          handle
          featuredImage { url altText width height }
          priceRange {
            minVariantPrice { amount currencyCode }
          }
          variants(first: 1) {
            edges { node { id availableForSale } }
          }
        }
      }
      pageInfo {
        hasNextPage
        endCursor
      }
    }
  }
`;

export const GET_PRODUCT_BY_HANDLE_QUERY = `#graphql
  ${PRODUCT_VARIANT_FRAGMENT}
  ${PRODUCT_DETAILS_FRAGMENT}
  query getProductByHandle($handle: String!) {
    product(handle: $handle) {
      ...ProductDetails
    }
  }
`;

export const GET_CART_QUERY = `#graphql
  query getCart($cartId: ID!) {
    cart(id: $cartId) {
      id
      checkoutUrl
      totalQuantity
      lines(first: 100) {
        edges {
          node {
            id
            quantity
            merchandise {
              ... on ProductVariant {
                id
                title
                selectedOptions { name value }
                price { amount currencyCode }
                product {
                  title
                  handle
                  featuredImage { url altText width height }
                }
              }
            }
            cost {
              totalAmount { amount currencyCode }
            }
          }
        }
      }
      cost {
        subtotalAmount { amount currencyCode }
        totalAmount { amount currencyCode }
      }
    }
  }
`;
