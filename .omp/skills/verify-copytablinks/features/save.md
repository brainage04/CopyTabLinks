# Saving options

Save both changes together and check them in a fresh document.

## Sub-features

- `save-feedback` shows confirmation.
- `save-reload` restores both choices.

## How to get to it (user POV)

Click **Save** on the options page.

## Driving it with Playwright

Preconditions: Edit both controls first.

- **Save.** Click `#save`. Require `Saved.` before reloading.
- **Reopen.** Check `options.aria` for the separator and checked state.

## Gotchas

Confirmation is transient. Observe it before the reload.
