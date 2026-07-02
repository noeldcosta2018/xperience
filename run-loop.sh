#!/usr/bin/env bash
# Optional unattended runner. Supervised builds should use /next-task interactively.
# Verify flag names with `claude --help`; they move between versions.
set -euo pipefail
MAX=${1:-8}
for i in $(seq 1 "$MAX"); do
  echo "──────── iteration $i ────────"
  OUT=$(cat loop/prompt.md | claude -p --permission-mode acceptEdits 2>&1) || true
  echo "$OUT"
  if echo "$OUT" | grep -q "PHASE-COMPLETE:"; then
    echo "Phase complete. Stopping for review."
    break
  fi
done
