# EchoPort

[Português](README.pt-BR.md)

A real-time localhost port scanner. See which dev services are running on your machine, no setup required.

## Why

Ten terminals open, each on a different port, and you've already lost track of which is which. EchoPort scans localhost and shows you what's alive right now.

## Run it

```
npm install
npm run dev
```

Opens at http://localhost:5173.

## Scan modes

- **Default**: 8 essential ports (3000, 5173, 8080...)
- **Common**: ~50 ports and variations (React, Vite, Django, Rails, Storybook...)
- **All**: sweeps all 65,535 ports

## Noise filtering

Some Windows services (SSDP, WSDAPI, WinRM, Delivery Optimization) answer HTTP requests and show up as false positives on full scans. EchoPort filters the known ones by default. Add a port manually if you want to see it anyway.

## Preferences

Scan mode, auto-refresh, interval, and added ports persist in your browser. Close it, reopen it, pick up right where you left off.

## Stack

React, TypeScript, Vite, Tailwind CSS.
