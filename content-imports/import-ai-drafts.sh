#!/usr/bin/env bash
# Posts each draft in a JSON array to the CMS AI drafts inbox.
# Usage: CONTENT_PIPELINE_SECRET=... ./import-ai-drafts.sh file.json [base_url]
set -euo pipefail
FILE="$1"; BASE="${2:-http://localhost:3000}"
n=$(node -e 'console.log(require(process.argv[1]).length)' "$(cd "$(dirname "$FILE")" && pwd)/$(basename "$FILE")")
for i in $(seq 0 $((n-1))); do
  node -e 'const a=require(process.argv[1]);process.stdout.write(JSON.stringify(a[+process.argv[2]]))' "$(cd "$(dirname "$FILE")" && pwd)/$(basename "$FILE")" "$i" > /tmp/draft.json
  printf '%s: ' "$i"
  curl -sS -w ' [%{http_code}]\n' -X POST "$BASE/api/v1/internal/ai-drafts" \
    -H "Authorization: Bearer $CONTENT_PIPELINE_SECRET" -H 'Content-Type: application/json' --data-binary @/tmp/draft.json
done
