#!/bin/sh
# Renders the share images in public/og/ with headless Chrome. Run from the repo root after changing a title.
set -e
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
T="file://$(pwd)/scripts/og-template.html"
enc() { python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$1"; }
shot() {
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1200,630 --virtual-time-budget=2000 \
    --screenshot="public/og/$1.png" "$T?kicker=$(enc "$2")&title=$(enc "$3")&sub=$(enc "$4")" >/dev/null 2>&1
  echo "public/og/$1.png"
}
shot home "danolaleye.com" "I build AI agent systems and make them safe to run." "Senior software engineer in Ottawa. Six years shipping production systems, front end and back end."
shot ai-software-factory "Case study" "An AI software factory for a dev team" "Coding agents take tickets and hand back tested, reviewed pull requests. They never merge, and they never touch production."
shot mcp-approval-queue "Case study" "Letting Claude manage staff training for a 52-store franchise" "An MCP server where AI can read what it needs, and every change it wants to make waits for an admin."
shot database-reads "Case study" "Finding why a website platform read 2 billion database rows a day" "Fixed the queries, then made sure it can't creep back."
