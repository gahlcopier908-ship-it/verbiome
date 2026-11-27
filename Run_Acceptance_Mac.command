#!/bin/bash
set -eu
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null || ! command -v npm >/dev/null; then
  echo '请先安装 Node.js 22 或以上版本，再重新运行。'
  exit 2
fi
npm ci --ignore-scripts --no-audit --no-fund
npm run acceptance -- --install-browser
