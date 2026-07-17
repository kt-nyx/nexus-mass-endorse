# Nexus Mods Mass Endorse

A userscript that endorses **every mod in your Nexus Mods download history** in one click — across all games, or filtered to a single game. A quick way to show support for the authors whose mods you've actually downloaded.

It adds an **Endorse all mods** / **Abstain all** control row directly into the native *My Content → Download History* header.

## Why

Nexus only lets you endorse mods you've downloaded, and there's no built-in "endorse everything" button. Doing it by hand across hundreds of mods is tedious. This script reads your download history and endorses each unique mod for you.

## Features

- **Works from your download history** — the authoritative list of mods you're actually allowed to endorse.
- **All games at once**, or filter to a single game (e.g. `baldursgate3`) via the game-domain box.
- **Endorse or abstain** (un-endorse) in bulk.
- **No API key** — it uses your logged-in browser session.
- **Adjustable delay** between requests and a **Stop** button, with automatic back-off if Nexus rate-limits you.
- **On-page progress log** so you can watch it work.

## Install

1. Install a userscript manager: [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install the script — either:
   - **From Greasyfork (recommended):** [Nexus Mods Mass Endorse](https://greasyfork.org/en/scripts/587428-nexus-mods-mass-endorse) → click **Install**.
   - **From GitHub:** open the raw script and your manager will offer to install it — [`nexus-mass-endorse.user.js`](https://raw.githubusercontent.com/kt-nyx/nexus-mass-endorse/main/nexus-mass-endorse.user.js).
   - *(or)* create a new script in your manager and paste the contents of [`nexus-mass-endorse.user.js`](nexus-mass-endorse.user.js).

Updates are delivered automatically — via Greasyfork, or the script's `@updateURL` for GitHub installs.

## Usage

1. Make sure you're **logged in** to Nexus Mods.
2. Go to **[My Content → Download History](https://www.nexusmods.com/users/myaccount?tab=download+history)**.
3. A control row appears below the *Blocked users / Analytics / My profile* buttons:
   - Leave **Game domain** blank to endorse every game, or type a domain like `baldursgate3` to limit it.
      - You can get this from the game's nexus link, e.g. "https://www.nexusmods.com/games/**baldursgate3**" for Baldur's Gate 3
   - Adjust **Delay (ms)** if you like (default `750`).
   - Click **Endorse all mods** (or **Abstain all** to reverse). Watch the progress log; hit **Stop** anytime.

## How it works

- Reads your download history from Nexus's internal `GetDownloadHistory` endpoint (same-origin, uses your session cookie).
- Each history row already contains the mod's **UID**, which is fed directly into the Nexus **v2 GraphQL API** mutations `createModEndorsement` / `abstainFromModEndorsement`.
- Duplicate files of the same mod are de-duplicated so each mod is endorsed once.

## Notes & caveats

- You must be **logged in**; the script acts as you, with no API key.
- It relies on Nexus's internal download-history endpoint and their v2 GraphQL API. If Nexus changes either, the script may need to update.
- Endorsements are per-mod and reversible with **Abstain all** or manually un-endorsing yourself.
- Be reasonable with the delay to avoid rate-limiting (the script waits and retries on HTTP 429).

## Credits

This script builds on earlier community "Nexus Endorsement Manager" userscripts:

- **[Nexus Endorsement Manager](https://gist.github.com/pointfeev/aa70c3d600698df40141c3a79ad9bf59)** by [pointfeev](https://github.com/pointfeev) — the original, which established the approach of reading your download history and endorsing each mod through the site.
- **[Nexus Endorsement Manager – Fork](https://gist.github.com/wefalltomorrow/42095f51e9558b44edef39277930ca6d)** by [wefalltomorrow](https://github.com/wefalltomorrow) — an updated fork that added skipping already-endorsed mods and adjustable throttling.

This version is a ground-up rewrite that endorses via the Nexus **v2 GraphQL API** (`createModEndorsement` / `abstainFromModEndorsement`) instead of the older internal endpoint, and integrates its controls into the native page header.

## License

[MIT](LICENSE)
