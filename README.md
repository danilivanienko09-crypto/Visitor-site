# Visitor-site — Telegram visit notifications

Cloudflare Worker that sends a Telegram message when someone opens the Katya website.

## Files
- `worker.js` — request handler and Telegram notification.
- `wrangler.jsonc` — Cloudflare Wrangler configuration.

## Required Cloudflare variables
In **Workers & Pages → visitor-site → Settings → Variables and Secrets**, configure Production:
- Secret `TELEGRAM_BOT_TOKEN`: the token from BotFather.
- Variable `TELEGRAM_CHAT_ID`: your Telegram chat ID.

Do not put the bot token in website JavaScript or in this repository.

## Deploy from this repository
Connect this GitHub repository to the Cloudflare Worker `visitor-site` using Workers & Pages → visitor-site → Settings → Builds. The Wrangler configuration uses `worker.js` as the entry point. Trigger a deployment after connecting the repository.

Worker URL: https://visitor-site.danilivanienko09.workers.dev

The website repository `danilivanienko09-crypto/Katya` now sends a visit event to this URL on page load.

The notification contains the page path, referrer (if present), and Moscow time. The implementation does not intentionally send visitor IP addresses, exact location, or device fingerprints.

Allowed website origin: `https://danilivanienko09-crypto.github.io`.

A new commit triggers the Cloudflare Workers build and deployment from the `main` branch.
