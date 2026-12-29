export const WORKFLOW_FILE = ".github/workflows/readme-studio.yml";

/** Where the published Action lives. A fork points to its own copy. */
const value = process.env.NEXT_PUBLIC_ACTION_REF?.trim() || "lucasadsr/readme-studio/packages/action@v1";
export const ACTION_REF = /^[\w.-]+\/[\w./-]+@[\w./-]+$/.test(value) ? value : null;

/** Spreads the daily runs, so that not every profile asks GitHub for data at the same minute. */
function dailyTime(username: string): string {
  let hash = 0;
  for (const ch of username.toLowerCase()) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return `${hash % 60} ${3 + (Math.floor(hash / 60) % 6)} * * *`;
}

export const buildWorkflow = (username: string, actionRef: string) => `name: Update profile README

on:
  schedule:
    - cron: "${dailyTime(username)}" # once a day, in UTC
  push:
    paths: [profile.config.json]
  workflow_dispatch:

permissions:
  contents: write

concurrency: readme-studio

jobs:
  update:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: ${actionRef}
        # To count private repositories too, save a personal token as a secret and use:
        # with:
        #   token: \${{ secrets.METRICS_TOKEN }}
        #   include-private: true
`;
