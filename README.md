# Green Coffee OS

A polished, responsive front-end concept for running a modern coffee shop. It turns the selectable scope in `GreenCoffeeGamesFeatures` into a coherent staff and customer demo.

## What is included

- Live QR and staff-entered order board with New → Preparing → Ready → Served workflow
- Barista/KDS display mode, order details, guest notes, payments, and receipts
- Menu manager with the 53-entry real café catalogue, exact DT prices, availability, stock, product-appropriate modifiers, allergens, and featured products
- Editable venue-accurate floor map with add, remove, and drag controls, plus standard and PC tables, kitchen, service counter, Kids Park, entrances, table sessions, and staff acceptance
- Customer CRM, profiles, preferences, receipt history, loyalty points, rewards wallet, birthdays, referrals, and VIP tiers
- Simulated loyalty flow where served customer orders earn points, reward progress updates, points can be redeemed, and recent loyalty activity stays saved in the browser
- WhatsApp/email/push campaigns, customer segments, coupons, feedback QR, and ratings
- Revenue, order, product, QR-scan, customer-behaviour, and peak-hour analytics
- A dedicated Games / Kids Park / Football Events experience with a 5 DT per-child park access item and capacity check-in preview
- Website studio, public customer menu preview, light/dark themes, and clearly labelled concepts for payments, staff roles, audit, backups, deployment, and support
- Demo authentication with focused owner, manager, barista, and customer experiences
- No-login bilingual English/French guest menu at `#table`; scanning a table QR starts the simulated on-site session and customer-submitted orders wait for staff acceptance
- Served orders remain in history instead of disappearing from shared demo data
- Six optimized representative menu photographs shared across admin, analytics, login, and customer ordering

See [FEATURE_MAP.md](./FEATURE_MAP.md) for the full source-feature mapping and [CLIENT_FEATURE_COMPARISON.md](./CLIENT_FEATURE_COMPARISON.md) for the simple client-facing feature notes.

## Demo accounts

| Actor | Email | Password | Default experience |
|---|---|---|---|
| Owner — Sofiene | `sofiene@greencoffee.tn` | `GreenOwner26!` | Full platform overview |
| Manager — Malek | `malek@greencoffee.tn` | `GreenManager26!` | Operations and growth |
| Barista — Aya | `aya@greencoffee.tn` | `GreenBarista26!` | Barista/KDS order board |
| Customer — Mariem | `mariem@greencoffee.tn` | `GreenGuest26!` | Customer menu, orders and rewards |

The login screen can fill any account automatically. See [DEMO_ACCOUNTS.md](./DEMO_ACCOUNTS.md) for the full permission matrix and [IMAGE_ASSETS.md](./IMAGE_ASSETS.md) for generated asset provenance.

## Run locally

Requires Node.js 20.19+ (or Node.js 22.12+).

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal. Navigation also supports hashes, for example:

```text
http://localhost:5173/#orders
http://localhost:5173/#floor
http://localhost:5173/#table
http://localhost:5173/#experiences
```

## Production build

```bash
npm run build
npm run preview
```

The deployable output is written to `dist/`.

## Demo behaviour

This project is a high-fidelity interactive front-end prototype. The signed-in account ID and the current device's verified table are stored in `sessionStorage`; no password is stored in the session. Shared shop data such as orders, menu availability, table states, floor positions, loyalty activity, and theme is stored in browser `localStorage` so switching demo actors keeps the same café state.

For the client walkthrough, sign in as Mariem, place a table order, then switch to a manager/barista flow and move the order through service. When a customer order is marked Served, the demo credits 10 loyalty points per TND, saves the new balance, and shows the activity when the customer returns. Anonymous table guests can order but do not automatically receive loyalty points.

The bundled login, roles, loyalty, and table-session checks are demo-only. A live release must create opaque table sessions server-side, validate them on every order, require staff acceptance of customer-submitted tickets, and enforce idle/absolute expiry, revocation, rate limits, duplicate-order protection, and an audit trail. Strict remote-order prevention additionally needs a rotating proof or another reliable on-site check; a photographed permanent QR alone cannot prove presence. Real authentication, authorization, tenant isolation, database storage, real-time sockets, messaging, payment providers, receipts, uploads, and production loyalty accounting require backend services and provider credentials.

## Stack

- React 19
- Vite 8
- Lucide icons
- Plain CSS design system (no UI framework)
