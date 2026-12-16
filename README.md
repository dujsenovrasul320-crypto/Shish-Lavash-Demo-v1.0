# Shish Lavash — demo website

Restaurant menu and ordering demo based on the menu image supplied in the conversation.

## Local run
1. Install Node.js 22.
2. Run `npm install`.
3. Set environment variables (see below).
4. Run `npm start` and open `http://localhost:3000`.

## Render deployment
- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Node version: 22.x

Environment variables to add in Render:
- `NODE_ENV` = `production`
- `SESSION_SECRET` = a long random secret
- `ADMIN_USERNAME` = your chosen admin login
- `ADMIN_PASSWORD` = a strong admin password
- `WHATSAPP_NUMBER` = business WhatsApp number in international format, digits only (example format: 77001234567)

Open `/admin` to manage products and orders. The first admin account is created from `ADMIN_USERNAME` and `ADMIN_PASSWORD` on first server start. Do not publish real credentials in GitHub.

## Notes
- The initial 15 products and prices are transcribed from the user's supplied Shish Lavash menu photo.
- Product emoji artwork is temporary until real product photos are uploaded in `/admin`.
- The provided menu image is kept in `public/images/menu-reference.webp` for reference.
- This is a demonstration project. Confirm the restaurant's official contact details, WhatsApp number, branches, delivery rules and all menu details with the owner before launch.
- Render's local filesystem may be ephemeral unless a persistent disk is configured; use persistent storage for SQLite and uploaded images before production use.
