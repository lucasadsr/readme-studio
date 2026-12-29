# Working on README Studio

## Run it

You need Node 22 or newer and pnpm.

1. Install the packages with `pnpm install`.
2. Copy `apps/web/.env.example` to `apps/web/.env` and fill in `GITHUB_TOKEN`. A token without scopes is enough.
3. Start the editor with `pnpm dev` and open http://localhost:3000.

Before sending a change, run `pnpm typecheck` and `pnpm test`. Both cover all packages.

## Where things are

| Folder | What it does |
| --- | --- |
| `packages/engine` | Turns a config and GitHub data into SVG cards and a README. The preview and the Action run the same code. |
| `packages/action` | The GitHub Action that redraws the cards every day inside a profile repository. |
| `apps/web` | The editor, in Next.js. The draft stays in the browser. |
| `examples` | Complete configs, including the cards GitHub cannot fill in. |
| `docs` | The pictures of the README. |

## Add a card

1. Describe it in `packages/engine/src/config.ts` and draw it in `packages/engine/src/blocks`.
2. Connect it in `render.ts`, and in `presets.ts` if it needs starting content.
3. Give it a name and a hint in `apps/web/src/lib/blocks.ts`, and a form in `apps/web/src/lib/forms.ts`.
4. Add an example to `apps/web/src/lib/sample.ts` and describe it in `apps/web/src/lib/gallery.ts`, which makes the `/cards` page.

TypeScript points out steps 2 and 3 if you forget them, and a test points out step 4. If the look of the cards changes, `pnpm build:docs` redraws the pictures of the README.

## The Action

It reads `profile.config.json`, redraws the cards and commits what changed. In `README.md` it only replaces the part between the `readme-studio` markers, and it never touches a README without them.

GitHub runs `packages/action/dist` straight from the repository, so **run `pnpm build:action` and commit the result** after changing the action or the engine. A test fails when you forget.

Profiles run `lucasadsr/readme-studio/packages/action@v1`, so nothing reaches them until the tag moves: `git tag -f v1 && git push -f origin v1`. After adding a card or a theme, move the tag before the site goes out, or the daily update refuses the profiles that use it. A fork sets `NEXT_PUBLIC_ACTION_REF` to its own copy.

## Publish to GitHub

The button needs a [GitHub App](https://github.com/settings/apps/new) and appears once its three `GITHUB_APP_*` values are set (see `apps/web/.env.example`). Settings of the app:

- Callback URL: `<site>/api/github/callback`. Add one per address, with the public one first, because after an installation GitHub always uses the first.
- "Request user authorization (OAuth) during installation" on, webhook off, installable on any account.
- Repository permissions: Contents and Workflows, both "Read and write".

The server draws the cards again from the config and writes everything in one commit. It never writes files sent by the browser. The token lives in an encrypted cookie for up to 8 hours and is not stored anywhere else.

`apps/web/test/fake-github.ts` stands in for GitHub in the tests. To try the button without touching a real repository, serve it and point `GITHUB_WEB_URL` and `GITHUB_API_URL` at it.

## Host it

The site runs on Vercel with `apps/web` as the root directory, and every push to `main` deploys it. It needs `GITHUB_TOKEN` and the three `GITHUB_APP_*` values. The token only reads public data: create it with no scopes, and never reuse the one from `gh`.

The pages are made during the build, so deploy again after changing the `GITHUB_APP_*` values.

## Search engines

- The start screen is part of the HTML. It must not depend on the browser in its first render, or the page arrives empty. `apps/web/test/start.test.tsx` watches over this.
- Titles, descriptions and addresses come from `metadata` in `layout.tsx` and in each page. A new page also goes in `apps/web/src/app/sitemap.ts`.
- The public address comes from Vercel (`apps/web/src/lib/site.ts`), so a custom domain needs no change in the code. It does need its own callback URL in the GitHub App, and drafts saved under the old address stay there.
