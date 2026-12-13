# Daily sports news automation

The automation collects recent RSS headlines for the sports in `bolimlar/`, keeps items from a curated list of publishers, and asks Gemini to draft short Russian and English summaries. It does not republish full source articles. For images it searches Wikimedia Commons and only accepts public-domain, CC0, CC BY, or CC BY-SA files, recording the file page, artist, and license for attribution.

Each scheduled run opens a GitHub Pull Request that updates `content/news.json`. Review the source links, translations, facts, and image attribution, then merge the PR to publish. If no suitable recent story is found for a sport, the automation skips it rather than inventing a news item.

## One-time setup

1. Create a GitHub repository and upload the website folder, including `.github/workflows/`, `scripts/`, and `content/`.
2. In the repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:
   - Name: `GEMINI_API_KEY`
   - Value: your Gemini API key.
3. Enable GitHub Actions and allow Actions to create pull requests:
   **Settings → Actions → General → Workflow permissions → Read and write permissions**, and enable **Allow GitHub Actions to create and approve pull requests**.
4. Enable GitHub Pages in **Settings → Pages**, using the default branch and the repository root.
5. Run **Actions → Prepare daily sports news → Run workflow** once to verify setup. Later runs are scheduled daily at 06:20 UTC.

The workflow only prepares a review PR; it does not publish articles until an editor merges it. Keep the API key in GitHub Secrets and never add it to website files.

## Local preview

The public news feed is loaded from `content/news.json` when the site is served over HTTP(S). For a local `file://` preview, the page continues to show locally authored browser-storage articles; browser security prevents fetching the JSON file directly.
