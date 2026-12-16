# Deploying GitHub Wrapped

This folder is the whole app. It replaces whatever the site runs now.

## Steps

1. Open the GitHub repo that the Vercel project deploys from
   (Vercel: project > Settings > Git shows which one).
2. Delete the old app files in that repo and copy in everything from this folder.
   Keep the repo's `.git` folder. `node_modules` and `.next` are not included; Vercel builds them.
3. Commit and push to the branch Vercel deploys (usually `main`).
4. In Vercel > Settings > Environment Variables, make sure `GITHUB_TOKEN` is set
   (a GitHub personal access token, no permissions needed). It's optional but strongly
   recommended: without it GitHub's anonymous limits break lookups.
5. Vercel redeploys on push. If it doesn't, press Redeploy.

Framework preset: Next.js. Build command, output folder and Node version can stay on Vercel's defaults.

## How to check it's the new code

- The home page is dark, says "Your year, told loud.", has a `github.com/username` box,
  and red lava-lamp blobs moving on the right.
- Typing a GitHub username and pressing "Wrap my year" plays the year as a short story
  (tap or arrow keys to move through it).
- Typing `demo` plays a sample story without calling GitHub.

If you still see a page titled "Your recent activity", Vercel is building a different repo or branch.

## Local check (optional)

    npm install
    npm run build
    npm start        # http://localhost:3000
