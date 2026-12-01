# DistractionTax: Chrome Web Store submission

Every Developer Dashboard field, in dashboard order, with the value to enter.
Paths are relative to this folder. Run `bun run package` from the repo root
first. It writes the upload zip here.

## 0. One-time account setup

- [ ] Register a developer account at
      <https://chrome.google.com/webstore/devconsole> and pay the one-time $5 fee.
- [ ] Verify the contact email.
- [ ] Declare trader or non-trader status. Under the EU Digital Services Act,
      a free hobby project is usually non-trader.

## 1. Package

| Field  | Value                                                |
| ------ | ---------------------------------------------------- |
| Upload | `distractiontax-v0.1.1.zip` (from `bun run package`) |

Chrome reads these from the zip's `manifest.json`:

| Field             | Value                                                                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Name              | `DistractionTax`                                                                                                                         |
| Summary (132 max) | `Block distracting sites and unlock them by studying Spanish vocab words. Ten right answers unlock a site for five minutes.` (122 chars) |
| Version           | `0.1.1`                                                                                                                                  |
| Icon              | `icons/icon-128.png`, also as `../../packages/distractiontax/src/icons/icon-128.png`                                                     |

## 2. Store listing

**Description**

```text
DistractionTax blocks the sites you waste time on and makes you study to get back in. Open YouTube, Instagram, Hacker News, or any site you add, and you get ten Spanish vocab words instead. Get all ten right and that site unlocks for five minutes.

Each word comes with five English meanings. Pick the right one with a click or the keys 1 to 5. Press P or click the speaker to hear the word in your browser's built-in voice.

A wrong answer shows the right one and swaps in a new word. Your count stays where it was.

When the five minutes are up, the site locks again. Any open tab on it reloads into the challenge, even in the middle of a video. There is no snooze and no skip.

You edit the list of blocked sites on the options page. Type a site, like reddit.com, and Chrome asks you to allow access to that one site. Each site covers its subdomains. Changes apply right away.

What's inside
• About 2,000 of the most common Spanish words, with English meanings from Wiktionary.
• Anki mode, off by default. If you study with Anki and the AnkiConnect add-on, you can unlock a site with ten reviews from your own decks instead. Anki shows and schedules the cards, and DistractionTax counts the reviews.

Private
No account, no server, no analytics. Your list and settings stay in your browser. Anki mode talks only to Anki on your own computer.

Source code: https://github.com/lukefernandez/distractiontax
```

| Field              | Value                                                                                                                                                                                                                                                                                             |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Category           | Well-being                                                                                                                                                                                                                                                                                        |
| Language           | English                                                                                                                                                                                                                                                                                           |
| Store icon         | `../../packages/distractiontax/src/icons/icon-128.png` (128x128)                                                                                                                                                                                                                                  |
| Global promo video | PENDING: Luke uploads `assets/promo-video.mp4` (same file as `lukefernandez.io/public/projects/distractiontax.mp4`, 1280x720, 20.8 s, no audio) to YouTube as Unlisted (or Public), title "DistractionTax: block sites, unlock them by studying Spanish vocab", then pastes the YouTube URL here. |
| Screenshot 1       | `assets/screenshots/1-challenge.png` (1280x800)                                                                                                                                                                                                                                                   |
| Screenshot 2       | `assets/screenshots/2-correct.png` (1280x800)                                                                                                                                                                                                                                                     |
| Screenshot 3       | `assets/screenshots/3-unlocked.png` (1280x800)                                                                                                                                                                                                                                                    |
| Screenshot 4       | `assets/screenshots/4-blocklist.png` (1280x800)                                                                                                                                                                                                                                                   |
| Screenshot 5       | `assets/screenshots/5-anki.png` (1280x800)                                                                                                                                                                                                                                                        |
| Small promo tile   | `assets/promo-small-440x280.png` (440x280)                                                                                                                                                                                                                                                        |
| Marquee promo tile | `assets/promo-marquee-1400x560.png` (1400x560, optional)                                                                                                                                                                                                                                          |
| Official URL       | Leave empty (needs a site verified in Search Console)                                                                                                                                                                                                                                             |
| Homepage URL       | `https://github.com/lukefernandez/distractiontax`                                                                                                                                                                                                                                                 |
| Support URL        | `https://github.com/lukefernandez/distractiontax/issues`                                                                                                                                                                                                                                          |
| Mature content     | No                                                                                                                                                                                                                                                                                                |

The screenshots are real captures of the packaged extension in Chromium, framed in a browser window with a caption by `store/tools/shots.mjs`.

**Asset check.** `bun test` runs `scripts/store-assets.test.ts`, which checks these files against the Chrome Web Store specs. The store icon must be a 128x128 RGBA PNG with 96x96 artwork inside 16px of transparent padding. There must be exactly five screenshots, each a 1280x800 PNG with no alpha channel. The promo tiles must be 440x280 and 1400x560 PNGs with no alpha. The summary above must match the manifest and its character count.

## 3. Privacy practices

**Single purpose**

```text
DistractionTax blocks the distracting sites on the user's list and unlocks one for five minutes when the user studies Spanish vocab words. The list starts with YouTube, Instagram, and Hacker News, and the user edits it on the options page. Ten right answers unlock the site. Anki mode is an optional, off-by-default way to unlock it with ten Anki reviews instead.
```

**Permission justifications**

| Permission                                                                          | Justification                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storage`                                                                           | Keeps the user's list of blocked sites, the end time of each site's five-minute unlock, and the Anki mode on/off setting, all on the device.                                                                                                                                                                                       |
| `declarativeNetRequest`                                                             | Redirects top-level visits to the sites on the user's list to the extension's bundled vocab page. The redirect carries the site and the address the user was headed to, so the page can name the site and return there once it is unlocked. Rules are generated locally from the list and removed while that site is unlocked.     |
| `alarms`                                                                            | Restores a site's redirect rule when its five-minute unlock ends, even if the service worker was stopped in the meantime.                                                                                                                                                                                                          |
| Host `*://*.youtube.com/*`, `*://*.instagram.com/*`, `*://*.news.ycombinator.com/*` | The sites a fresh install blocks. A redirect rule needs host access to its site, and an open tab on a blocked site reloads into the vocab page when its unlock ends. No other sites are requested at install.                                                                                                                      |
| Optional host `*://*/*`                                                             | Requested one site at a time, only when the user adds that site on the options page and only after clicking Add, for the same redirect and reload. Chrome shows its own prompt naming the site. If the user denies it, the site is not added. Removing an added site gives the access back. Local and IP addresses can't be added. |
| Host `http://127.0.0.1:8765/*`                                                      | AnkiConnect, a local server run by the Anki add-on on the user's own computer. It is used only when the user turns on Anki mode, to check due cards and count reviews. Nothing leaves the computer.                                                                                                                                |

**Remote code**

- [x] No, I am not using remote code.

Evidence: all JavaScript is bundled in the zip. The bundles contain no
`eval`, `new Function`, `importScripts`, or dynamic `import()`. The only
network request goes to AnkiConnect on `127.0.0.1`.

**Data usage**, what the extension collects (Google counts data handled
only on the device):

| Category                            | Check?  | Why                                                                                                                                                                                                 |
| ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Personally identifiable information | No      |                                                                                                                                                                                                     |
| Health information                  | No      |                                                                                                                                                                                                     |
| Financial and payment information   | No      |                                                                                                                                                                                                     |
| Authentication information          | No      |                                                                                                                                                                                                     |
| Personal communications             | No      |                                                                                                                                                                                                     |
| Location                            | No      |                                                                                                                                                                                                     |
| Web history                         | **Yes** | It keeps the user's list of sites and the end time of each site's window. A redirected visit carries the address you were headed to inside the Challenge page's URL. All of it stays on the device. |
| User activity                       | No      | Challenge answers are not recorded. Anki review counts are read and not stored.                                                                                                                     |
| Website content                     | No      |                                                                                                                                                                                                     |

**Certifications** (check all three):

- [x] I do not sell or transfer user data to third parties, outside of the approved use cases.
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes.

**Privacy policy URL**

```text
https://github.com/lukefernandez/distractiontax/blob/main/PRIVACY.md
```

## 4. Distribution

| Field      | Value                                  |
| ---------- | -------------------------------------- |
| Payments   | Free                                   |
| Visibility | Public (or Unlisted for a soft launch) |
| Regions    | All regions                            |

## 5. Test instructions

| Field    | Value       |
| -------- | ----------- |
| Username | Leave empty |
| Password | Leave empty |

**Additional instructions**

```text
No account or setup is needed. After installing, open https://www.youtube.com/. The extension redirects to its vocab page. Pick the English meaning of each Spanish word, with a click or the keys 1 to 5. Ten right answers unlock youtube.com for five minutes. After that the site is blocked again, and an open YouTube tab reloads into the vocab page. To add a site, open the options page, type a domain such as example.com, and click Add. Chrome asks to allow access to that one site. After you allow it, visiting the site shows the vocab page. Remove it and the site loads normally. Anki mode (off by default, on the same page) needs the Anki desktop app with the AnkiConnect add-on. Without Anki, turning it on shows a prompt with a button that starts the Spanish words.
```

## 6. Submit

- [ ] Review the preview, then click "Submit for review". Choosing to
      publish manually after approval gives you control of the launch moment.
