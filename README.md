# Betteradmin
## Fixing Microsofts Admin Center experience since Microsoft wont
Betteradmin is a lightweight browser extension that removes or reorganizes Copilot/Agents UI elements in Microsoft 365 and the Microsoft Admin Center to reduce clutter for admin users.


**Supported sites**

- Office.com / Microsoft 365: `m365.cloud.microsoft` — removes Copilot/chat UI elements and optional badge.
- Admin Center: `admin.microsoft.com` and `admin.cloud.microsoft` — provides options to reorganize or remove Copilot/Agents and to use monochrome icons.

**Installation (Firefox) (Will Update as soon as its in the Store)**

1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on** and select `manifest.json` from this extension folder.

To package/distribute, create an XPI and follow Firefox Add-on distribution steps.

**Options / Configuration**

- Open the extension Options page to configure behavior (toggles, Copilot options, admin name patterns).
- Files: see [options.html](options.html) and [options.js](options.js) for available settings and UI.

Key configurable features (see `options.html`):

- Remove Copilot elements (m365.cloud.microsoft)
- Add Admin Center quick button
- Reorganize or remove Copilot/Agents in Admin Center
- Use monochrome Copilot icons
- Admin name pattern list (case-insensitive)
- Enable on-screen badge and console logging

**How it works (developer notes)**

- Logic and selectors are in [content.js](content.js).
- Extension permissions: `storage` (see `manifest.json`).

**Privacy**

This extension stores only local settings using the browser's storage API. It does not send data to external servers.

**Contributing**

PRs and issues welcome.