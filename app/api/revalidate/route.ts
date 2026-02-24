import { createHmac, timingSafeEqual } from 'crypto';
import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { TAGS } from '@/shopify/storefront';

function validateHmac(body: string, signature: string | null): boolean {
  const secret = process.env.SHOPIFY_REVALIDATION_SECRET;
  if (!secret || !signature) return false;

  const digest = createHmac('sha256', secret).update(body).digest('base64');
  try {
    return timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text();
  const signature = req.headers.get('x-shopify-hmac-sha256');

  if (!validateHmac(body, signature)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const topic = req.headers.get('x-shopify-topic') ?? '';

  if (topic.startsWith('products/')) {
    revalidateTag(TAGS.products);
  }

  if (topic.startsWith('collections/')) {
    revalidateTag(TAGS.collections);
  }

  return NextResponse.json({ revalidated: true, now: Date.now() });
}
