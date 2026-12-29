# README Studio

Builds animated GitHub profile READMEs from presets. Cards are SVG files that live in the user's own repository, so they do not depend on a stats service being online.

- `packages/engine`: config + GitHub data → SVG cards and README. Pure TypeScript, the same code for the preview and the GitHub Action.
- `apps/web`: the editor. Type a username, drag blocks, edit texts, then publish to the profile repository or download a zip. The draft stays in the browser.
- `packages/action`: GitHub Action that redraws the cards every day inside the profile repository.
- `examples`: complete configs, including blocks GitHub cannot fill in (experience, workflow, stack).

## Run it

```powershell
pnpm install
$env:GITHUB_TOKEN = gh auth token   # or create apps/web/.env.local from .env.example
pnpm dev
```

`pnpm test` and `pnpm typecheck` cover all packages.

## The Action

It reads `profile.config.json`, redraws the cards and commits what changed. In `README.md` it only replaces the part between the `readme-studio` markers, and it never touches a README without them.

GitHub runs `packages/action/dist` straight from the repository, so **run `pnpm build:action` and commit the result** after changing the action or the engine. A test fails when you forget.

Profiles run `lucasadsr/readme-studio/packages/action@v1`, so nothing reaches them until the tag moves: `git tag -f v1 && git push -f origin v1`. A fork sets `NEXT_PUBLIC_ACTION_REF` to its own copy.

By default only public data is counted. For private repositories, the user saves a personal token as a secret and follows the comment in the exported workflow.

## Publish to GitHub

The button needs a [GitHub App](https://github.com/settings/apps/new) and appears once its three `GITHUB_APP_*` values are set (see `apps/web/.env.example`). Settings of the app:

- Callback URL: `<site>/api/github/callback`. Add one per address, such as `http://localhost:3000/api/github/callback`.
- "Request user authorization (OAuth) during installation" on, webhook off, installable on any account.
- Repository permissions: Contents and Workflows, both "Read and write".

People install the app on their profile repository once. After that a click publishes: the server draws the cards again from the config and writes everything in one commit. It never writes files sent by the browser. The token lives in an encrypted cookie for up to 8 hours and is not stored anywhere else. A README without our markers is only replaced, or kept below the cards, after the person chooses.

`apps/web/test/fake-github.ts` stands in for GitHub in the tests. To try the button without touching a real repository, serve it and point `GITHUB_WEB_URL` and `GITHUB_API_URL` at it.

## Host it

The site runs on Vercel with `apps/web` as the root directory, and every push to `main` deploys it. It needs `GITHUB_TOKEN` and the three `GITHUB_APP_*` values. The token only reads public data: create it with no scopes, and never reuse the one from `gh`.

In the GitHub App, put the callback of the public address first. After an installation GitHub always uses the first one.

## Add a block type

1. Describe it in `packages/engine/src/config.ts` and draw it in `packages/engine/src/blocks`.
2. Connect it in `render.ts`, and in `presets.ts` if it needs starting content.
3. Give it a name and icon in `apps/web/src/lib/blocks.ts` and a form in `apps/web/src/lib/forms.ts`.

TypeScript points out steps 2 and 3 if you forget them.

## License

[MIT](LICENSE). Not affiliated with GitHub.
