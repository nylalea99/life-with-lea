function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}

async function verifyStripeSignature(payload, signatureHeader, secret) {
  const parts = Object.fromEntries(
    signatureHeader.split(',').map(entry => {
      const [key, value] = entry.split('=');
      return [key, value];
    })
  );
  if (!parts.t || !parts.v1) return false;

  const signedPayload = `${parts.t}.${payload}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expected = [...new Uint8Array(signatureBuffer)].map(b => b.toString(16).padStart(2, '0')).join('');

  return timingSafeEqual(expected, parts.v1);
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const payload = await request.text();
  const signatureHeader = request.headers.get('stripe-signature');

  if (!signatureHeader || !(await verifyStripeSignature(payload, signatureHeader, env.STRIPE_WEBHOOK_SECRET))) {
    return new Response('Invalid signature', { status: 400 });
  }

  const event = JSON.parse(payload);

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    await env.DB.prepare(
      `INSERT INTO orders (stripe_session_id, email, slug, amount_total, currency, status)
       VALUES (?, ?, ?, ?, ?, 'paid')
       ON CONFLICT(stripe_session_id) DO UPDATE SET status = 'paid'`
    )
      .bind(
        session.id,
        session.customer_details?.email ?? null,
        session.metadata?.slug ?? null,
        session.amount_total ?? null,
        session.currency ?? null
      )
      .run();
  }

  return new Response('ok', { status: 200 });
}
