# Closing preferences

Choose whether to close tabs after copying.

## Sub-features

- `close-initial` starts unchecked.
- `close-enabled` keeps the check after reload.

## How to get to it (user POV)

Open **Options** and select **Close tabs after copy**.

## Driving it with Playwright

Preconditions: Launch opens `src/options.html` in the loaded extension.

- **Enable.** Check `#closeAfterCopy`, click **Save** and reload. Require a checked box in the options snapshot.

## Gotchas

The checked preference does not prove the toolbar action ran.
