<p align="center">
  <a href="https://readme-studio-app.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: light)" srcset="docs/cards/header-light.svg">
      <img src="docs/cards/header-emerald.svg" width="100%" alt="README Studio. Type your username, drag the cards you like and publish in one click.">
    </picture>
  </a>
</p>

<p align="center">
  README Studio is a free GitHub profile README generator.<br>
  Type your username and get a page with animated cards, ready to publish. You do not need to write any code.
</p>

<p align="center">
  <a href="https://readme-studio-app.vercel.app">
    <img src="docs/cards/button.svg" height="46" alt="Create your README">
  </a>
</p>

<p align="center">
  <img src="docs/demo.webp" width="100%" alt="A username is typed and a finished README appears. Then the theme changes, a card is dragged to another place and a job is filled in.">
</p>

## How it works

1. **Type your username.** The page comes filled in with your pinned repositories, languages, contributions and links.
2. **Make it yours.** Drag the cards around, change any text and pick a theme. What you see is what your profile will show.
3. **Publish.** One click saves it to your profile repository. If you would rather do it by hand, download a zip.

After that, the numbers take care of themselves: a GitHub Action in your own repository redraws the cards every day.

## The cards

There are eleven, and you can use as many as you like. These come straight from your GitHub:

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/projects-1-light.svg">
    <img src="docs/cards/projects-1-emerald.svg" width="49%" alt="Project card with a description, topics and stars">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/projects-2-light.svg">
    <img src="docs/cards/projects-2-emerald.svg" width="49%" alt="Another project card, in a second color">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/heatmap-light.svg">
    <img src="docs/cards/heatmap-emerald.svg" width="100%" alt="The contributions of the last year as a 3D city">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/stats-light.svg">
    <img src="docs/cards/stats-emerald.svg" width="100%" alt="Contributions, repositories and stars">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/languages-light.svg">
    <img src="docs/cards/languages-emerald.svg" width="100%" alt="The most used languages">
  </picture>
</p>

<details>
<summary><b>See the ones you fill in yourself</b></summary>
<br>
<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/work-light.svg">
    <img src="docs/cards/work-emerald.svg" width="100%" alt="Jobs on a timeline">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/steps-light.svg">
    <img src="docs/cards/steps-emerald.svg" width="100%" alt="How you work, step by step">
  </picture>
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/cards/stack-light.svg">
    <img src="docs/cards/stack-emerald.svg" width="100%" alt="Your tools, in groups">
  </picture>
</p>
</details>

The header, the links, the about card and the footer complete the set. [See all of them on the site](https://readme-studio-app.vercel.app/cards).

## Six themes

<p align="center">
  <img src="docs/cards/header-emerald.svg" width="32%" alt="Emerald theme">
  <img src="docs/cards/header-violet.svg" width="32%" alt="Violet theme">
  <img src="docs/cards/header-ocean.svg" width="32%" alt="Ocean theme">
  <img src="docs/cards/header-crimson.svg" width="32%" alt="Crimson theme">
  <img src="docs/cards/header-amber.svg" width="32%" alt="Amber theme">
  <img src="docs/cards/header-light.svg" width="32%" alt="Light theme">
</p>

## Questions

New to profile READMEs? Start with [how to create one](https://readme-studio-app.vercel.app/guide).

<details>
<summary><b>I already have a README. Will I lose it?</b></summary>
<br>

No. The site asks first, and you choose between replacing it and putting the cards above it. Either way, the old version stays in the history of your repository.

</details>

<details>
<summary><b>What can it access in my account?</b></summary>
<br>

Only the repositories you choose, and your profile repository is enough. There it can write files and workflows, which is how the README and the daily update get in. You can [remove it](https://github.com/settings/installations) whenever you want, or skip it altogether and download the zip.

</details>

<details>
<summary><b>What happens to my profile if the site goes offline?</b></summary>
<br>

Nothing. The cards are files in your own repository, and the daily update runs there too.

</details>

<details>
<summary><b>Can I change it later?</b></summary>
<br>

Yes. Your browser keeps the draft. On another computer, press "Open a saved page" and choose the `profile.config.json` of your profile repository.

</details>

<details>
<summary><b>Can I write my own text around the cards?</b></summary>
<br>

Yes. The update only touches what is between the two `readme-studio` comments in your README. Everything outside them is yours.

</details>

<details>
<summary><b>Are my private repositories counted?</b></summary>
<br>

Not at first, because the update only reads public data. To count them, save a personal token as a secret and follow the comment in `.github/workflows/readme-studio.yml`.

</details>

## Take part

Found a problem or want a new card? [Open an issue](https://github.com/lucasadsr/readme-studio/issues/new). To run the project or change the code, start with [CONTRIBUTING.md](CONTRIBUTING.md).

Made by [@lucasadsr](https://github.com/lucasadsr) under the [MIT license](LICENSE). Not affiliated with GitHub.
