# URL separators

Choose a newline between copied addresses.

## Sub-features

- `separator-initial` starts with a space.
- `separator-newline` displays an escaped newline.

## How to get to it (user POV)

Open extension options and edit **Separator between URLs**.

## Driving it with Playwright

Preconditions: Launch opens `src/options.html` in the loaded extension.

- **Enter.** Fill `#separator` with the two characters `\n`. Click **Save**. Reload and require that spelling in the textbox.

- **Check storage.** Require `jq -e '.separator == "\n" and .closeAfterCopy' "$proof/verify-proof/stored.json"` after cleanup.

## Gotchas

The field displays an escape, not a line break.
