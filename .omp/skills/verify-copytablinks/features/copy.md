# Copy selected links

Copy the URLs of highlighted tabs in tab order and optionally close them.

## Sub-features

- `copy-toolbar` starts the copy from the extension button.
- `copy-menu` starts the copy from the button's menu.
- `copy-join` puts the configured separator between URLs on the clipboard.
- `copy-close` closes the selected tabs after copying.

## How to get to it (user POV)

Shift-click the last tab in a range. Click **Copy selected tab links** or right-click the action and choose **Copy selected tabs' links**.

## Driving it with Chromium

Preconditions: Use an isolated test browser with its own clipboard and toolbar. Set the newline and closing options as in Launch. Open local fixture URLs `http://127.0.0.1/one` and `http://127.0.0.1/two` beside an unselected blank tab.

- **Toolbar.** Select the two fixture tabs in order and click the button. Paste into an isolated text field. Require the two URLs on separate lines and only the blank tab left.
- **Menu.** Reopen both URLs and repeat with the context menu. Save the pasted text and remaining tab list for each action under `$proof`.

## Gotchas

The headless options URL exposes neither the action menu nor a clipboard destination. Report both paths as blocked without the isolated toolbar and clipboard. The stored preferences are separate evidence.
