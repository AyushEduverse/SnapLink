<div align="center">

<img src="assets/icons/Snaplink.png" alt="SnapLink Logo" width="180" style="margin-bottom: 16px;">

# SnapLink

### Your Personal Link Vault

<p align="center">
  <a href="https://aayushguptadev11.github.io/SnapLink/">
    <img src="https://img.shields.io/badge/Live_Demo-🌐-brightgreen?style=for-the-badge" alt="Live Demo">
  </a>
  <a href="https://github.com/aayushguptadev11/SnapLink">
    <img src="https://img.shields.io/badge/View_Repository-181717?style=for-the-badge&logo=github&logoColor=white" alt="GitHub Repo">
  </a>
</p>

<p align="center">
  <strong>
    Store, search, and copy links instantly. A fast, offline-first link manager with a native mobile feel.
  </strong>
</p>

<p align="center">
  <a href="https://aayushguptadev11.github.io/SnapLink/">🌐 Live Demo</a> •
  <a href="#-features">Features</a> •
  <a href="#-quick-start">Quick Start</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-screenshots">Screenshots</a>
</p>

<img src="https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/rainbow.png" width="100%">

</div>

## ✨ Features

- **🔗 Save Links** — Add any URL with a custom username/label for quick identification
- **⭐ Favorites** — Mark important links with a star; favorites appear first in the list
- **🔍 Instant Search** — Real-time search across usernames, URLs, and categories
- **📋 One-Tap Copy** — Copy any link to clipboard instantly with haptic feedback
- **👆 Swipe Gestures** — Swipe left to delete, swipe right to favorite — native feel
- **📱 Pull to Refresh** — Classic mobile pull-down gesture to reload your links
- **🖊️ Long Press** — Long press any card to reveal the context menu
- **📲 Bottom Sheet UI** — Add/Edit links in a slide-up bottom sheet, not a boring modal
- **🔔 Haptic Feedback** — Vibration feedback on every interaction (mobile devices)
- **💫 Ripple Effects** — Material-style touch ripples on all buttons
- **🎨 Dark Theme** — Eye-friendly dark UI with red accent
- **📱 PWA Ready** — Installable as an app with full offline support
- **⚡ Pure Vanilla JS** — No frameworks, no build step, no backend required

## 🚀 Quick Start

No installation needed. Just open `index.html` in your browser!

```bash
# Clone the repository
git clone https://github.com/aayushguptadev11/SnapLink.git

# Navigate into the project
cd SnapLink

# Open directly in browser
open index.html
# or just double-click index.html!
```

> 💡 **Tip:** All data is stored in your browser's LocalStorage. Nothing is sent to any server.

## 📁 Project Structure

```
SnapLink/
├── index.html              ← Single HTML file, all screens
├── assets/
│   ├── icons/              ← App icons (favicon, PWA icons, logo)
│   │   ├── Snaplink.png
│   │   ├── favicon.ico
│   │   ├── android-chrome-192x192.png
│   │   ├── android-chrome-512x512.png
│   │   ├── favicon-16x16.png
│   │   └── favicon-32x32.png
│   └── screenshots/        ← README screenshots
├── style.css               ← All styles — reset, cards, sheet, toast, ripple, responsive
├── script.js               ← All logic — CRUD, swipe, long press, pull-to-refresh, haptic
├── sw.js                   ← PWA Service Worker (cache-first strategy)
├── site.webmanifest        ← PWA manifest
└── README.md               ← You are here
```

## 🛠️ Tech Stack

| Technology | Purpose |
|:---:|:---|
| ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) | Semantic structure with accessibility |
| ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) | Modern layout with CSS custom properties |
| ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Vanilla JS — no frameworks |
| ![LocalStorage](https://img.shields.io/badge/LocalStorage-000000?style=flat-square&logo=localstorage&logoColor=white) | All data stored client-side |
| ![PWA](https://img.shields.io/badge/PWA-5A0FC8?style=flat-square&logo=pwa&logoColor=white) | Offline support, installable |

## 📸 Screenshots

<div align="center">
  <img src="assets/screenshots/desktop-index.png" alt="SnapLink Desktop Screenshot" width="700" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1); margin-bottom: 16px;">

  <img src="assets/screenshots/mobile-index.png.jpg" alt="SnapLink Mobile Screenshot" width="300" style="border-radius: 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
</div>

---

## 🎯 How It Works

1. **Add a link** — Tap the **+** button, enter a username and URL
2. **Organize** — Mark links as favorites with the star toggle or swipe right
3. **Search** — Use the search bar to filter links by name, URL, or category
4. **Copy & Open** — Tap the 3-dot menu to copy or open any link
5. **Manage** — Edit or delete links via menu, swipe left, or long press
6. **Offline** — Works fully offline once loaded — all data is in your browser

## 📲 PWA / Install

SnapLink is a Progressive Web App. You can install it on your device:

1. Open the app in Chrome/Edge/Safari
2. Click the **Install** button in the address bar (or use browser menu → "Add to Home Screen")
3. The app works offline once installed — all data is stored locally in your browser

## ♿ Accessibility

- Semantic HTML5 with ARIA labels throughout
- Keyboard-navigable interface
- Focus-visible indicators on all interactive elements
- Screen reader announcements for dynamic content
- Sufficient color contrast ratios

## 📄 License

This project is open source. Feel free to use, modify, and share.

---

<div align="center">

Built with ❤️ by Starverse [Ayush Gupta]

</div>
