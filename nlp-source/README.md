# Rebuild the local NLP worker

Current release preparation: Verbiome 1.0.37. The original V1.0.22 worker provenance and all licenses are retained. Package inputs are pinned and package-lock.json fixes transitive dependencies.

From repository root run npm run build:nlp; it installs this lockfile, bundles the source with esbuild0.25.12 targeting Chrome116 and validates identical SHA256 against the preserved worker. The extension runs the bundled local code without npm or runtime model downloads. Sources read text received by postMessage and return local analysis; they do not access credentials or send provider requests.
