#!/usr/bin/env bash
# Counts search-engine and AI-crawler requests in Nginx access logs.
#
# Usage (on the VPS):  bash scripts/ai-crawler-report.sh [/var/log/nginx/access.log*]
# Reads plain and .gz rotated logs in the default "combined" format.
# ChatGPT-User, Perplexity-User and Claude-User are live fetches triggered by a
# person asking that assistant a question, so they are the closest signal of
# AI answers that use the site.
set -euo pipefail

LOGS=("${@:-/var/log/nginx/access.log}")
if [ "$#" -eq 0 ]; then LOGS=(/var/log/nginx/access.log*); fi

BOTS='GPTBot|OAI-SearchBot|ChatGPT-User|PerplexityBot|Perplexity-User|ClaudeBot|Claude-SearchBot|Claude-User|Google-Extended|Googlebot|bingbot|Applebot|CCBot|Bytespider|Amazonbot|DuckAssistBot|meta-externalagent'

read_logs() {
  for f in "${LOGS[@]}"; do
    [ -f "$f" ] || continue
    case "$f" in *.gz) zcat "$f" ;; *) cat "$f" ;; esac
  done
}

AI_BOTS='GPTBot|OAI-SearchBot|ChatGPT-User|PerplexityBot|Perplexity-User|ClaudeBot|Claude-SearchBot|Claude-User'

# One line per crawler request: "<day> <bot> <path> <status>" (first matching bot name wins).
classified() {
  read_logs | awk -v re="$BOTS" '
    BEGIN { n = split(re, names, "|") }
    {
      ua = tolower($0); bot = "";
      for (i = 1; i <= n; i++) if (index(ua, tolower(names[i]))) { bot = names[i]; break }
      if (bot == "") next;
      match($0, /\[[0-9]+\/[A-Za-z]+\/[0-9]+/); day = substr($0, RSTART + 1, RLENGTH - 1);
      print day, bot, $7, $9
    }'
}

DATA=$(classified)

echo "== Requests by crawler (all days in the logs) =="
echo "$DATA" | awk 'NF {print $2}' | sort | uniq -c | sort -rn

echo
echo "== Requests by crawler per day =="
echo "$DATA" | awk 'NF {print $1, $2}' | sort | uniq -c | sort -k2,2 -k1,1rn | head -100

echo
echo "== Top URLs fetched by AI assistants and AI crawlers =="
echo "$DATA" | grep -E " ($AI_BOTS) " | awk '{print $3, $4}' | sort | uniq -c | sort -rn | head -40
