import shopProducts from '../_data/shop-products.json';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const sessionId = new URL(request.url).searchParams.get('session_id');

  if (!sessionId || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
    return json({ error: 'Missing or invalid order reference.' }, 400);
  }

  const stripeRes = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });

  if (!stripeRes.ok) {
    return json({ error: 'Order not found.' }, 404);
  }

  const session = await stripeRes.json();

  if (session.payment_status !== 'paid') {
    return json({ error: 'This order has not been paid yet.' }, 402);
  }

  const slug = session.metadata?.slug;
  const product = slug ? shopProducts[slug] : undefined;
  if (!product || !product.downloadUrl) {
    return json({ error: "We couldn't find your download. Please contact us with your receipt." }, 404);
  }

  return json({ slug, downloadUrl: product.downloadUrl });
}
