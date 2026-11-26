#!/bin/bash
# Usage: bash e2e/run.sh journey.py   (needs: npm run build, python3 + `pip install playwright` + `playwright install chromium`)
# Starts the production server on :3100, runs one Playwright script, stops the server.
cd "$(dirname "$0")/.."
pkill -f "[n]ext-server" 2>/dev/null; pkill -f "[n]ext start" 2>/dev/null; sleep 2
mkdir -p /tmp/listeasy-shots
setsid nohup npx next start -p 3100 > /tmp/next.log 2>&1 &
for i in $(seq 1 30); do curl -s -o /dev/null localhost:3100/ && break; sleep 1; done
python3 "e2e/$1"; code=$?
pkill -f "[n]ext-server" 2>/dev/null; pkill -f "[n]ext start" 2>/dev/null
exit $code
