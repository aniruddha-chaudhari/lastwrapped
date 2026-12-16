# LastWrapped

A year-in-review experience for your GitHub activity, built with next.js.

## Requirements

- Node.js 20 or newer
- A GitHub OAuth App

## Setup
1. Install dependencies with `npm install`.
2. Copy .env.example to .env.local.
3. Create a GitHub OAuth App and set its callback URL to `http://localhost:3000/` for local development.
4. Add the OAuth app credentials to `.env.local`.
5. Run `npm run dev` and open `http://localhost:3000`.