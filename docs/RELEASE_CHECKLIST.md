# Release checklist

**ECHO is not hosted anywhere.** Publishing needs a separate plan and the owner's permission. This list replaces the November version, which described an older interface and is in Git at `4319ecb`.

## What must stay true

- A landscape shows at once, with no sound or permission needed.
- The browser asks before a tab is shared. ECHO does not read or show the video that comes with it.
- Nothing is recorded, uploaded or stored, and there are no analytics.
- Tab sharing needs a secure page: HTTPS, or localhost during development.
- No promise of system audio or support for any streaming service.
- Everything works from the keyboard. Reduced motion is respected.
- The audio lab and other development pages are not part of the production build.

## Checked automatically

APP04 ran in headless Brave on Linux on 2026-11-26, when there were four landscapes. Sharing was simulated. These passed:

- File playback and analysis go on in a hidden tab.
- A share that ends is reported, and Disconnect works from every state.
- Reduced motion held Bloom, Lavender Peaks and Crimson Horizon still. All three have been changed since.
- On an emulated phone, a message says that tab sharing is unavailable and local files work.

Two notes from that run:

- A forced browser freeze pauses the file. The status is right, and Play resumes.
- Sharing a tab without sound says "enable Share tab audio". That may mislead people in Firefox and Safari, where tab audio is expected not to work.

Run the current checks in [VERIFICATION.md](VERIFICATION.md) again before a release.

## Owner's manual checks

None of these has a recorded result for the current app. The owner confirmed tab sharing and file playback in Brave on 2026-11-16, with the first Bloom. Fill in what you actually saw. Use only audio you are allowed to use.

| # | Where | Steps | Expected | Result |
|---|---|---|---|---|
| 1 | Chrome or Brave, normal window | Share a tab playing music, with **Share tab audio** on | Status *Receiving*, the tab is audible, the landscape reacts | |
| 2 | Same | Click **Stop sharing** in the browser's bar | A message says sharing ended and offers a retry | |
| 3 | Same | Share a tab, use another app for 30 s, come back | Still connected, reacts again within a second or two | |
| 4 | Same | Play a file and switch landscapes quickly 10 times | The music keeps playing | |
| 5 | Edge | Same as 1 and 2 | Same as 1 and 2 | |
| 6 | Firefox | Play a file, then try **Share a tab** | The file plays and landscapes show. No tab audio is expected. Note the exact message | |
| 7 | Safari on a Mac | Same as 6 | Same as 6 | |
| 8 | Android phone | Open a file, play, open Options, pause | Message that sharing is unavailable, touch works, the picture is smooth | |
| 9 | iPhone or iPad | Same as 8 | Same as 8 | |
| 10 | Linux with the Orca screen reader | Tab through the controls, share and cancel, open a bad file | Controls have names, changes and failures are spoken | |
| 11 | Chrome with Slow 4G | Reload, then visit every landscape | Bloom first, perhaps a short loading message, no errors | |
| 12 | Any | Turn on reduced motion and reload | Landscapes hold still, controls work | |

## Before publishing

- Finish the reviews listed in [ROADMAP.md](ROADMAP.md) under "Waiting for the owner".
- Do the manual checks above.
- Test on weaker graphics cards and at least one phone.
- Build and test from a clean checkout.
- Decide on a license for the code, and confirm the rights for anything not made for ECHO.
- Decide whether to add a warning about flashing light in the app. The main README has one.
- Choose a host with HTTPS. Nothing is set up.
