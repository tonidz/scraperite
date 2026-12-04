import Stripe from 'stripe'

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is not set in environment variables')
}

if (process.env.SCRAPERITE_LOCAL_SMTP === "true" &&
    !/^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY)) {
  throw new Error("Local inbox testing requires a Stripe test key");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2023-10-16',
  typescript: true,
})