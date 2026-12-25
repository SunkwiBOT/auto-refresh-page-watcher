<p align="center">
  <img src="src/assets/icon.svg" width="112" height="112" alt="Auto Refresh & Page Watcher logo">
</p>

<h1 align="center">Auto Refresh & Page Watcher</h1>

<p align="center">
  <strong>Refresh pages on a timer, and get an alert when a word appears or the page changes.</strong><br>
  A free browser extension for Chrome, Brave, Edge and Firefox.
</p>

<p align="center">
  <a href="#install"><img src="https://img.shields.io/badge/Chrome%20%7C%20Brave%20%7C%20Edge-133%2B-F5A524" alt="Chrome, Brave and Edge 133 or later"></a>
  <a href="#install"><img src="https://img.shields.io/badge/Firefox-140%2B-F5A524" alt="Firefox 140 or later"></a>
  <img src="https://img.shields.io/badge/languages-30-F5A524" alt="30 languages">
  <a href="PRIVACY.md"><img src="https://img.shields.io/badge/tracking-none-F5A524" alt="No tracking"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-F5A524" alt="MIT license"></a>
  <img src="https://komarev.com/ghpvc/?username=SunkwiBOT-auto-refresh-page-watcher&label=views&color=F5A524&style=flat" alt="Views">
</p>

<p align="center">
  <a href="#install"><strong>Install</strong></a> •
  <a href="PRIVACY.md">Privacy policy</a> •
  <a href="https://github.com/SunkwiBOT/auto-refresh-page-watcher/issues/new">Report a bug</a>
</p>

<p align="center">
  <img src="docs/media/presentation.avif" alt="A timer started on a shop page, the page refreshed, then an alert: the word “In stock” appeared">
</p>

> [!NOTE]
> Everything stays in your browser: no account, no server, no tracking. The extension's own pages are not allowed to connect to any address.
>
> Refreshing a page needs no access to its site. Watching it, clicking in it, showing the countdown on it and noticing that you use it do: the extension asks at the first start, for this site or for all of them. See the [privacy policy](PRIVACY.md).

## Features

<table>
<tr><th>Feature</th><th>In action</th></tr>
<tr>
<td><strong>Timer</strong><br>A fixed duration, from one second to almost 100 hours, or a random one between two bounds, drawn again for each refresh. It counts from the moment the page has loaded.</td>
<td width="400"><img src="docs/media/timer.avif" width="400" alt="A duration chosen, the timer started, the countdown on the icon and on the page"></td>
</tr>
<tr>
<td colspan="2"><strong>Countdown</strong><br>Always on the icon. On the page too, as a small badge that you can move, with pause and stop, or as a thin bar, or not at all.</td>
</tr>
<tr>
<td><strong>Word alert</strong><br>When a word or a phrase appears, or disappears: a notification, a sound, and the window brought to the front if you want. A word that appears is highlighted in the page. Then the timer stops, or goes on.</td>
<td width="400"><img src="docs/media/word-alert.avif" width="400" alt="The page refreshed, the word “In stock” highlighted and a notification shown"></td>
</tr>
<tr>
<td><strong>Page changes</strong><br>An alert when the text is no longer the same, in the whole page or in one area that you choose with the mouse. In a chosen area, a new picture counts too.</td>
<td width="400"><img src="docs/media/watch-area.avif" width="400" alt="The price of a page chosen as the area to watch, then an alert when it changes"></td>
</tr>
<tr>
<td><strong>Automatic click</strong><br>Presses the button or the link you choose, at each refresh or on an alert, and only on the page where you chose it.</td>
<td width="400"><img src="docs/media/automatic-click.avif" width="400" alt="A button chosen in the page, then pressed after a refresh"></td>
</tr>
<tr>
<td><strong>Pause while you use the page</strong><br>A click or a key pauses the countdown, which resumes after 30 seconds without any. It can stop the timer instead, or do nothing.</td>
<td width="400"><img src="docs/media/pause-on-use.avif" width="400" alt="A form being filled in: the countdown pauses, then resumes"></td>
</tr>
<tr>
<td><strong>Wait when there is a problem</strong><br>An error page, a captcha, a page that gives no answer for about a minute, or a refresh that leads to another page, to sign in for example: the timer waits for you and alerts you. A captcha is never solved for you.</td>
<td width="400"><img src="docs/media/error-page.avif" width="400" alt="An error page after a refresh: the timer waits, then is resumed"></td>
</tr>
<tr>
<td><strong>Every tab</strong><br>The list of the tabs that refresh, each with its own timer. "Start on every tab" starts those of the window at once, each with its own settings but the duration of the page you are on. "Stop all" stops everything; from a normal window, the timers of private windows go on.</td>
<td width="400"><img src="docs/media/every-tab.avif" width="400" alt="Every tab of a window started at once, then listed with their countdowns"></td>
</tr>
<tr>
<td colspan="2"><strong>Schedule</strong><br>Only on the days and at the hours you choose, on the clock of your computer. The end can be on the next day.</td>
</tr>
<tr>
<td colspan="2"><strong>Limit</strong><br>Stop after a number of refreshes. There is no hidden maximum.</td>
</tr>
<tr>
<td colspan="2"><strong>Start by itself</strong><br>The timer starts with its settings when you open an address you chose, on a site you allow. Never in a private window.</td>
</tr>
<tr>
<td colspan="2"><strong>Alert log</strong><br>The last 200 alerts, with their time, and the text before and after a change.</td>
</tr>
<tr>
<td colspan="2"><strong>Your way</strong><br>Refresh without the cache. A keyboard shortcut to start and stop, Alt+Shift+S at first. Light and dark. 30 languages.</td>
</tr>
</table>

The popup says why a timer waits, or why it stopped by itself.

## Limits

- **The browser has to run.** Nothing is refreshed while it is closed or the computer sleeps. When the browser starts again, only the timers set to start by themselves do, once their tab is loaded.
- **Keeping the computer awake** is possible in Chrome, Brave and Edge, not in Firefox. It applies while a timer counts, not while it is paused, waits for you or is outside its hours. The screen can still turn off.
- **Some texts are not seen**: those inside a frame, and those in the closed-off parts (shadow DOM) that some sites build. A click or a key inside a frame does not pause the timer either.
- **Words** are found whatever their capitals, and inside longer words too: "art" is found in "start". What is on the page when the timer starts never alerts, nor what comes in the first 10 seconds after that page has loaded.
- **"Word disappears" and "Page changes"** are told about 10 seconds after the page has loaded, once it is surely drawn. With a shorter timer, they are told when two loads in a row show the same thing. After you click or press a key in the page, they wait for the next load, so that what you do yourself does not alert.
- **Long pages**: a change after the first 30,000 characters is noticed, but the log does not show its text.
- **A chosen area or button** belongs to the page where you chose it. On another page of the site, nothing is watched in its place and nothing is clicked, and the popup says so.
- **Captchas**: only the common ones are recognized. An error or a captcha that was already there at the start does not hold the timer.
- **Automatic click**: some sites ignore a click that does not come from a real mouse.
- **Refresh only, without access**: the browser can hide the address of the page. In Firefox, it does after the first refresh, and the timer goes on even if you go to another site in that tab. In Chrome, Brave and Edge, going to another subdomain ends the timer.
- **Hidden address**: such a page, like a file of your computer, can only be refreshed. It cannot start by itself, and its settings are forgotten when its tab closes.
- **Pages of the browser**, its settings or its extension store for example, are closed to extensions. "Start on every tab" cannot tell them apart in Firefox.
- **Firefox 140** does not open the popup again after you choose something in the page: click the icon.

## Permissions

| Permission | Why |
|---|---|
| `activeTab` | Read the address of the page you open the extension on, and let you choose an area or a button there |
| `scripting` | Show the countdown, read the text and click, on the sites you allow |
| `alarms` | Refresh on time, even when the browser has put the extension to sleep |
| `storage` | Keep your settings, those of your pages, the alert log and the timers that wait on this device, and the other timers in memory |
| `offscreen` | Play the sound of an alert (Chromium) |
| `power` | Keep the computer awake, if you turn it on (Chromium) |
| `notifications` | Show the alerts; asked together with the access to a site, or from "Watch the page", not at installation |
| Access to sites | Asked when needed, for one site and its subdomains or for all; can be removed in the settings |

## Install

Chrome, Brave and Edge 133 or later, Firefox 140 or later. [Build the extension](#build), then load it:

- **Chrome, Brave, Edge**: open `chrome://extensions`, turn on the developer mode, choose "Load unpacked", then the folder `.output/chrome-mv3`.
- **Firefox**: open `about:debugging#/runtime/this-firefox`, choose "Load Temporary Add-on", then `manifest.json` in `.output/firefox-mv3`. Firefox removes it when it closes.

<details>
<summary><a name="build"></a><strong>Build</strong></summary>

Requires Node 24 and [Bun](https://bun.sh) 1.4.5.

```sh
bun install --frozen-lockfile
bun run build          # Chrome, Brave, Edge: .output/chrome-mv3
bun run build:firefox  # Firefox: .output/firefox-mv3
bun run zip            # the packages of both, and the source archive
```

</details>

## License

[MIT](LICENSE). Each package also holds the licenses of the components it contains, in `THIRD-PARTY-LICENSES.txt`.
