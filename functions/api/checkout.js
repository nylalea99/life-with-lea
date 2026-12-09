import shopProducts from '../_data/shop-products.json';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;

  let slug;
  try {
    const body = await request.json();
    slug = body.slug;
  } catch {
    return json({ error: 'Invalid request body.' }, 400);
  }

  const product = typeof slug === 'string' ? shopProducts[slug] : undefined;
  if (!product || product.type !== 'digital' || !product.stripePriceId) {
    return json({ error: 'Product not found.' }, 404);
  }

  const origin = new URL(request.url).origin;
  const params = new URLSearchParams({
    mode: 'payment',
    'line_items[0][price]': product.stripePriceId,
    'line_items[0][quantity]': '1',
    success_url: `${origin}/shop/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/shop/${slug}`,
    'metadata[slug]': slug,
  });

  const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: params.toString(),
  });

  const session = await stripeRes.json();
  if (!stripeRes.ok) {
    console.error('Stripe checkout session creation failed', JSON.stringify(session));
    return json({ error: session.error?.message || 'Could not start checkout.' }, 400);
  }

  return json({ url: session.url });
}
