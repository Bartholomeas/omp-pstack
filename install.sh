#!/bin/sh
set -eu
cd "$(dirname "$0")"
root=$(pwd -P)
mkdir -p "$HOME/.omp/agent/extensions" "$HOME/.local/bin"
link() {
  if [ -L "$2" ] && [ "$(readlink "$2")" = "$1" ]; then return; fi
  ln -s "$1" "$2"
}
link "$root/scripts/worktree-audit" "$HOME/.local/bin/omp-pstack-audit"
link "$root/extensions/pstack.ts" "$HOME/.omp/agent/extensions/pstack.ts"
