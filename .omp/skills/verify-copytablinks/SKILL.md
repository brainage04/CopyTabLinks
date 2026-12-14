---
name: verify-copytablinks
description: Verify CopyTabLinks extension options, separator encoding and closing preferences.
---

# CopyTabLinks verification

## Doctor

Run `nomad-heavy --status` and `test -x .omp/skills/verify-copytablinks/drive && test ! -e verify-proof && test ! -e dist` in a fresh disposable checkout. Require an eligible node with Nix and Node 24. Use a separate checkout for each run. Repeat after errors.

## Launch

```bash
root=~/agent-work/"${TASK:?set TASK to the task name}"/verify/CopyTabLinks
mkdir -p "$root"
proof=$(mktemp -d "$root/separator-close-save.XXXXXX")
nomad-heavy --mem 2G --checkout "$PWD" --fetch verify-proof -- nix shell nixpkgs#chromium -c .omp/skills/verify-copytablinks/drive >"$proof/run.log" 2>&1
```

Look for `Reopened: newline, close enabled`. The helper installs Playwright Core in scratch and starts sandboxed headless Chromium with a fresh profile.

## Drive

Open the options URL derived from the unpacked service worker. Save a newline and enable closing, then reload. Read `skill://verify-copytablinks/features/README.md` for individual checks.

## Evidence

Require exit zero and `Verified CopyTabLinks` in the log. Check `options.png` and `options.aria` for the checked box and literal `\n`. The toolbar and action menu are unavailable here. This does not verify clipboard writes or tab closure.

## Cleanup

The helper closes Chromium and removes its temporary dependencies. Move even partial output with `mv verify-proof "$proof/"`. Check `test -s "$proof"/verify-proof/*.aria` and inspect each image there before discarding the checkout.
