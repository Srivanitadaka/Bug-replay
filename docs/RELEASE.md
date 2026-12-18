# Bug Replay v0.1.0

## Release notes

- The shop cart has ten switchable bugs for demonstrating how a report becomes a regression test.
- The recorder saves the actions and the reporter's expected result as local JSON. The viewer opens the report and exports a Playwright test.
- Reports mask private edits. A masked edit blocks test export, and replay supports the demo cart.

To check the production site locally, run `npm.cmd run build`, then `npm.cmd run test:e2e -- --config=playwright.pages.config.ts`.

## Enable GitHub Pages

1. In [Bug-replay → Settings → Pages](https://github.com/Srivanitadaka/Bug-replay/settings/pages), set **Build and deployment → Source** to **GitHub Actions**.
2. Merge the Ship changes into `main`. The push starts **Deploy Bug Replay to GitHub Pages**. If the workflow is already on `main`, open **Actions → Deploy Bug Replay to GitHub Pages → Run workflow**, select `main`, and click **Run workflow**.
3. Open the run and wait for **deploy** to succeed. Open its deployment URL and click **Add Notebook** to check that the total changes to $10.00. The expected URL is [https://srivanitadaka.github.io/Bug-replay/](https://srivanitadaka.github.io/Bug-replay/).

See the [GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Publish the GitHub release

1. After checking the deployment, open [Bug-replay → Releases](https://github.com/Srivanitadaka/Bug-replay/releases) and click **Draft a new release**.
2. Under **Choose a tag**, enter `v0.1.0`, select **Create new tag**, and set **Target** to `main` with the Ship changes merged. If the tag already exists, verify that it points to the intended release commit before selecting it.
3. Set the title to `Bug Replay v0.1.0` and paste the release notes above into the description.
4. Click **Publish release**.

See the [GitHub release guide](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository).
