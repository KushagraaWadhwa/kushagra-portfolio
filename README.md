# Kushagra Wadhwa

Personal portfolio for software engineering, AI and open source work.

## Preview

Run `node scripts/check.mjs` from the repository root with Node.js 22 or newer. Serve the static site with `python -m http.server 8000 --bind 127.0.0.1 --directory dist` and visit [localhost](http://127.0.0.1:8000).

## Vercel

Import this repository from GitHub. Use the repository root and the `main` production branch. The included [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json) selects the Other preset, validates the site with Node.js, and serves only `dist/`. No environment variables or package installation are needed.

## Maintenance

Edit `dist/index.html` and `dist/style.css` for content and layout. The dialogs and toolkit are in `dist/app.js`, the illustrations in `dist/graphics.js`, and the portrait transition in `dist/portrait.js`.

Keep original documents outside the repository. Only public copies belong in `dist/assets/`. Check the certificate previews and PDF downloads for private identifiers before replacing them. Preserve the license files alongside the fonts.
