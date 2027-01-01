<div align="center">

<img src="public/favicon.svg" alt="EchoPort logo" width="120" height="120">

# EchoPort

**A real-time localhost port scanner for developers.**<br>
See which dev services are running on your machine, with no setup. Ten terminals on ten ports, one dashboard.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![GitHub stars](https://img.shields.io/github/stars/obrenoalvim/echoport?style=flat&logo=github&color=38bdf8)](https://github.com/obrenoalvim/echoport/stargazers)
[![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)](#stack)
[![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)](#stack)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](#stack)

**English** · [Português](README.pt-BR.md)

[Why](#why) · [Quick start](#quick-start) · [Scan modes](#scan-modes) · [How it works](#how-it-works) · [FAQ](#faq)

<img src=".github/social-preview.png" alt="echoport: What is running on localhost?" width="860">

</div>

---

A real-time localhost port scanner. See which dev services are running on your machine, no setup required.

## Why

Ten terminals open, each on a different port, and you've already lost track of which is which. EchoPort scans localhost and shows you what's alive right now.

## Quick start

```bash
git clone https://github.com/obrenoalvim/echoport.git
cd echoport
npm install
npm run dev
```

Opens at http://localhost:5173.

Running the app requires Node.js 20.19 or newer. The tests (`npm test`) require Node.js 22.18 or newer.

## Scan modes

- **Default**: 8 essential ports (3000, 4200, 4321, 5173, 8000, 8080, 8888, 9000)
- **Common**: ~50 ports and variations (React, Vite, Django, Rails, Storybook...)
- **All**: sweeps all 65,535 ports

## How it works

The Default and Common modes, and the ports you add by hand, are checked by the Vite server on your machine. It opens a TCP connection to `127.0.0.1` and `::1` and reports which ports accept it. The check sends no HTTP request, so slow servers show up, and ports the browser refuses (such as 6666) are still detected. For each port that is online, the Vite server fetches `http://localhost:<port>/` once and reads the page's `<title>`, which the card shows under the port number. The full sweep (All mode) starts with the local server too: it finds which ports accept a TCP connection, 400 at a time. The browser then confirms only those open ports with an HTTP request, with a 2-second timeout each. Without that local server, as in a static build, the browser checks every port and no titles are shown. Nothing leaves your machine.

The Default and Common modes check 50 ports at a time. The full sweep checks 400 at a time and updates the list after each batch. Auto-refresh is on by default and rescans every 5 seconds, and you can change the interval. While the tab is hidden, auto-refresh pauses and resumes when you come back. EchoPort hides its own port from the list.

## Noise filtering

Some Windows services (SSDP, WSDAPI, WinRM, Delivery Optimization) answer HTTP requests and show up as false positives on full scans. EchoPort filters the known ones by default (ports 2869, 5357, 5985, 5986, 7680 and 10243). Add a port manually if you want to see it anyway.

## Preferences

Scan mode, auto-refresh, interval, and added ports persist in your browser. Close it, reopen it, pick up right where you left off.

## Stack

React, TypeScript, Vite, Tailwind CSS.

---

## FAQ

**Does it send anything over the network?**
No. The scanner runs in your browser and the local Vite server, and only connects to `localhost`.

**Why does the full scan take a while?**
It checks all 65,535 ports. With the local server it takes a few seconds, and without it, longer. Use the Default or Common mode for a quick look.

**Why is a port I know about missing?**
It may be on the noise filter list. Add it manually and it shows up.

**Can it tell me which program owns a port?**
No. In the Default and Common modes, and for added ports, detection is a TCP connection from the Vite server. In the All mode, the browser sends a `no-cors` request only to the ports the local server found open, or to every port without that server, and the response stays opaque. For online ports, the Vite server also sends an HTTP request to `http://localhost:<port>/` to read the page's `<title>`, which the card shows when the page is HTML. The title often names the app, but it does not say which program owns the port. Without that server, no title is shown.

## More developer tools by the same author

- [**claude-terminal-hub**](https://github.com/obrenoalvim/claude-terminal-hub): resume Claude Code sessions in up to four terminal panes.
- [**rigdeck**](https://github.com/obrenoalvim/rigdeck): a Stream Deck with no hardware, controlled from your phone.
- [**win-mute**](https://github.com/obrenoalvim/win-mute): a PowerShell toolkit that turns off Windows AI, telemetry and bloatware.

## License

[MIT](LICENSE)

---

<div align="center">

If EchoPort found the server you lost, a ⭐ helps other developers find it.

<sub>**Topics:** port-scanner · localhost · dev-server · port-monitor · developer-tools · devtools · dashboard · react · vite · typescript · tailwindcss</sub>

</div>
