# HN Exchange

A fast and reliable USDT exchange platform. Built with Node.js + Express serving a single-page HTML/CSS/JS frontend.

## Architecture

- **Runtime**: Node.js 20
- **Framework**: Express 5
- **Frontend**: Vanilla HTML/CSS/JS in `public/`
- **Port**: 5000 (0.0.0.0)

## Key Files

- `server.js` — Express server with `/api/rates`, `/api/exchange`, `/api/transactions`, `/api/stats` endpoints
- `public/index.html` — Main page
- `public/style.css` — Styles (dark theme)
- `public/app.js` — Client-side logic

## Running

```
node server.js
```

## Features

- Live exchange rates (USDT ↔ USD, EUR, GBP, BTC, ETH, BNB, NGN, PKR, INR)
- Instant exchange with 0.1% fee
- Transaction history
- Live stats panel
