#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:-http://localhost:3000}"
ROUTES=(
  "/"
  "/quiz"
  "/quiz/2"
  "/poll"
  "/stats"
  "/classement"
  "/about"
  "/info"
  "/help"
  "/intro"
  "/matrix"
  "/coffee"
  "/whoami"
  "/42"
  "/credits"
)

echo "Testing terminal routes on ${BASE_URL}..."

for route in "${ROUTES[@]}"; do
  hdr_file="$(mktemp)"
  body_file="$(mktemp)"

  meta="$(curl -sL --max-time 10 -D "$hdr_file" -o "$body_file" -w "%{http_code} %{time_total}" "${BASE_URL}${route}")"
  status="${meta%% *}"
  elapsed="${meta##* }"

  if [ "$status" != "200" ]; then
    echo "FAIL ${route}: expected HTTP 200, got ${status}"
    rm -f "$hdr_file" "$body_file"
    exit 1
  fi

  if ! grep -qi "^content-type: *text/plain" "$hdr_file"; then
    echo "FAIL ${route}: Content-Type is not text/plain"
    rm -f "$hdr_file" "$body_file"
    exit 1
  fi

  if grep -Eqi "<html|<!doctype|<div|<body" "$body_file"; then
    echo "FAIL ${route}: HTML tag detected in terminal response"
    rm -f "$hdr_file" "$body_file"
    exit 1
  fi

  max_cols="$(node -e '
    const fs = require("fs");
    const { visibleLength } = require("./src/ui");
    const text = fs.readFileSync(process.argv[1], "utf8");
    let max = 0;
    for (const line of text.split("\n")) {
      const clean = line.replace(/\r/g, "");
      const len = visibleLength(clean);
      if (len > max) max = len;
    }
    console.log(max);
  ' "$body_file")"

  if [ "$max_cols" -gt 80 ]; then
    echo "FAIL ${route}: max visible width ${max_cols} > 80"
    rm -f "$hdr_file" "$body_file"
    exit 1
  fi

  under_10s="$(node -e "console.log(Number(process.argv[1]) < 10 ? 'ok' : 'slow')" "$elapsed")"
  if [ "$under_10s" != "ok" ]; then
    echo "FAIL ${route}: response time ${elapsed}s >= 10s"
    rm -f "$hdr_file" "$body_file"
    exit 1
  fi

  echo "PASS ${route} (200, text/plain, ${max_cols} cols, ${elapsed}s)"
  rm -f "$hdr_file" "$body_file"
done

echo "All ${#ROUTES[@]} terminal routes passed!"
