# Verbiome

<img src="icons/brand/wordmark-original.png" alt="Verbiome" width="380">

**A Personal Language Learning Environment.**

Read real text. Build your own language assets. Practise, review, and use them over time.

[中文](README.md) · [Configuration](CONFIGURATION.md) · [UI preview](docs/public/REVIEW.html) · [Privacy](PRIVACY.md) · [Contributing](CONTRIBUTING.md)

Current source release: **v1.0.42, prerelease candidate**. Chrome Manifest V3; Chrome 116 or later. On-device translation and voice capabilities also depend on your browser and operating system.

## What it does

- Select words, expressions, or passages on ordinary web pages. Use the bundled offline dictionary, listen, and save them with their context.
- Save articles, annotate source ranges, and practise cloze exercises and retelling.
- Recall expressions before revealing answers. Save your own sentences, retelling, and review history.
- Organize expressions, articles, notes, and learning records in a local workspace, with exports and backups.
- Optionally connect your own compatible AI provider for explanations and analysis.
- Choose learning contexts, import professional glossaries, and use system voices or an optional local speech service.

The extension includes its dictionary and NLP resources. End users do not need npm, an account, or a Verbiome relay server. Learning data stays in the local browser. AI requests you explicitly initiate go directly to your configured provider; see [PRIVACY.md](PRIVACY.md).

## Install

1. Download and extract an installation archive, or use GitHub's **Code → Download ZIP** to obtain the source.
2. Open `chrome://extensions` in desktop Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the directory directly containing `manifest.json`.
4. Refresh an existing HTTP(S) article tab, select English text, and save an expression or open the learning side panel.
5. Open the learning workspace to browse saved material and start a review.

All runtime resources are checked in. No build step is needed for installation.

For upgrades, export a learning backup first, replace files inside the original installation directory, and reload. Preserve the original path and extension ID; do not uninstall first.

## Optional AI

In **AI Settings**, enter a full Chat Completions URL, model ID, and your own API Key. Save the candidate connection, then test and enable it. The test makes one real provider request and may incur provider charges.

Credentials are stored in extension-origin IndexedDB and excluded from learning backups. Never commit real credentials, private reading material, or personal backups.

## Develop

Node.js 22+ and Python 3.12+:

```sh
npm ci --ignore-scripts
npm test
npm run package
```

After changing NLP sources, run `npm run build:nlp`. After changing original brand assets, run `npm run build:brand`.

Packaging produces installation archives, a Chrome Web Store upload archive, public source, and SHA-256 checksums in `dist/`. It does not publish automatically.

Tests exercise production modules with simulated browser APIs and sample data, including migration, dictionary concurrency, UI contracts, and credential isolation. Device translation, audio, your chosen AI provider, and upgrades require device-specific acceptance; see [the manual guide](docs/public/MANUAL_ACCEPTANCE.md).

## License

Original project code is available under the [MIT License](LICENSE). Copyright © 2026 ARSHU (王淑仪). Third-party dictionaries, models, and components retain their own notices and licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Contributions are welcome under the same license. See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).
