#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
skill="$HOME/.agents/skills/poteto-mode"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export HOME="$tmp"
mkdir -p "$HOME/.agents/skills"
ln -s "$skill" "$HOME/.agents/skills/poteto-mode"
./install.sh
./install.sh
cd "$tmp"
git init -q repo
git -C repo -c user.name=test -c user.email=test@example.com commit -qm test --allow-empty
git -C repo worktree add -q -b example ../example
git -C repo worktree add -q -b example2 ../example2
audit() { "$HOME/.local/bin/omp-pstack-audit" -b HEAD repo >report; }
check() { awk -v suffix="/$1" -v expected="$2" '$9 ~ suffix"$" && $8==expected {ok=1} END{exit !ok}' report; }
audit
check example safe
folder="$HOME/.omp/agent/sessions/-example"
mkdir -p "$folder"
printf '{"type":"title"}\n{"type":"session","cwd":"%s/example"}\n' "$(pwd -P)" >"$folder/test.jsonl"
audit
check example verify-recent-chat
check example2 safe
touch -t 202001011200 "$folder/test.jsonl"
audit
check example safe
printf '{"type":"session","cwd":"%s/repo"}\n{"path":"%s/example2/test"}\n' "$(pwd -P)" "$(pwd -P)" >"$folder/main.jsonl"
audit
check example safe
check example2 verify-recent-chat
echo test >example2/file
git -C example2 add file
audit
check example2 hold-wip
echo PASS
