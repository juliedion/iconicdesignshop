# Iconic Design Shop

Responsive apparel and promo-goods storefront using a same-origin Node API proxy for Shopify Storefront API requests. Shopify is the source of truth for products, collections, images, prices, variants, inventory availability, carts, and hosted checkout. Products created in Ninja POD sync to Shopify; orders placed through Shopify checkout are then available to Ninja POD for fulfillment through its Shopify app.

## Requirements

- Node.js 20 or newer
- A Shopify store with the Ninja POD app installed
- A Storefront API token with product/collection read and cart permissions (prefer a private token for the server)

## Run locally

Copy `.env.example` to `.env`, then set the Shopify values in `.env`. Never commit `.env`, upload it in a static archive, or use a Shopify Admin API token here.

```sh
cp .env.example .env
npm run start:local
```

Open `http://localhost:3000`. If the server environment is not configured, the site deliberately uses its sample catalog and demo-only cart. Demo checkout never places an order.

## Server environment

- `SHOPIFY_STORE_DOMAIN`: the store's `*.myshopify.com` hostname
- `SHOPIFY_STOREFRONT_PRIVATE_TOKEN`: preferred private Storefront token; stored only in the Node process environment and sent with Shopify's private-token header
- `SHOPIFY_STOREFRONT_ACCESS_TOKEN`: optional public Storefront token fallback, also stored only in the Node process environment
- `SHOPIFY_API_VERSION`: Storefront API version (defaults to `2026-10`)
- `PORT`: listening port supplied by the host (defaults to `3000`)

`server.js` only serves an explicit allowlist of public storefront assets. Its same-origin `/api` routes construct Shopify GraphQL operations on the server; the browser cannot submit arbitrary GraphQL and never receives the API token. The supported routes are `/api/status`, `/api/catalog`, and `/api/cart` (GET, POST, PATCH, DELETE).

## Shopify and Ninja POD setup

1. Install the [Ninja POD Shopify app](https://apps.shopify.com/ninja-pod), then create or sync products and publish them to the sales channel used by the Storefront API.
2. Create/configure Storefront API access for published products, collections, and cart operations. Put the `*.myshopify.com` hostname and preferably a private Storefront token in server environment variables. Never use an Admin API token.
3. Keep product data and collection membership in Shopify/Ninja POD. The storefront reads Shopify's paginated products and collections rather than maintaining a second catalog.
4. Shopify's `checkoutUrl` sends customers to Shopify-hosted checkout. Run a real test order and confirm Ninja POD receives it before advertising the store as live.

## Hosting

The app must run as a Node.js service for the private-token proxy. Configure the host to run `npm start`, provide the environment variables in its server-side environment settings, and serve the app over HTTPS. Do not copy secrets into `index.html`, `app.js`, `.env.example`, or the Bluehost ZIP. Confirm the hosting plan supports a persistent Node.js app; if it only serves static files, host the Node API on a compatible Node/serverless platform and point the storefront to that same-origin proxy via the hosting provider's routing setup.

Run the local proxy tests with `npm test`.