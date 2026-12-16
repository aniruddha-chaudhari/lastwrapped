# Deploying GitHub Wrapped

## Requirements
- Node.js 20+
- GitHub OAuth app credentials (see `.env.example`)

## Local development
1. Install dependencies: `npm install`
2. Copy .env.example to .env.local and fill in the GitHub OAuth values.
3. Start the app: `npm run dev`
4. Open `http://localhost:3000`.

## Vercel
Import this repository into Vercel, configure the environment variables from `.env.example`, and deploy. Do not commit real credentials or tokens.