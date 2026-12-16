# Birthday Celebration Platform

> An interactive, two-page 3D birthday experience — a letter that opens from a floating envelope, followed by a celebration around a candlelit cake — fully customizable for anyone, at any age, without writing a line of code.

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES5%2B-F7DF1E?logo=javascript&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r160-000000?logo=threedotjs&logoColor=white)
![No build step](https://img.shields.io/badge/build-none-success)

---

## Overview

**Birthday Celebration Platform** is a static website that turns a birthday wish into a short, cinematic experience in the browser:

1. **`index.html` — The letter.** A 3D envelope floats among hearts or stars. Breaking its wax seal opens the flap, and the letter rises and unfolds into a readable sheet of paper.
2. **`celebration.html` — The celebration.** A three-tier 3D cake takes center stage, surrounded by photos displayed as floating polaroids. Visitors can blow out the candles, launch confetti and reveal a final surprise card, all to background music.
3. **`customize.html` — The editor.** A visual editor with a live preview where names, age, messages, theme, decorations, candles, photos and music are personalized. Results are saved in the browser and can be exported as a single file for sharing.

The project is written in plain HTML, CSS and JavaScript, with Three.js for 3D rendering. It requires no build step, no package manager and no server: every page opens with a double-click.

---

## Project Objectives

- **Reusable for anyone** — no name, age, gender, relationship or occasion is hard-coded; every text is driven by settings and placeholders.
- **Zero technical barrier** — personalization happens in a visual editor, and the site runs directly from the file system (`file://`).
- **Cinematic yet lightweight** — rich 3D scenes and animations without heavy frameworks or animation libraries.
- **Graceful everywhere** — consistent behavior on desktop and mobile, with a dedicated fallback when WebGL is unavailable.
- **Easy to share** — the finished celebration is exported as one file and shared as a folder or on any static host.

---

## Features

### The letter (`index.html`)

- 3D envelope with a hinged flap, an embossed wax seal and a letter inside, colored by the active theme
- Opening animation that unfolds the letter into a scrollable HTML sheet
- Floating hearts, stars or both, with soft lighting
- Cinematic circular page transition toward the celebration

### The celebration (`celebration.html`)

- Procedural 3D cake: metallic stand, three fondant tiers, pearls, swags, sugar roses
- **1 to 12 candles** with animated flames that can be blown out, followed by candle smoke
- 3D polaroid gallery positioned in screen space so photos are **never cropped** and never cover the cake or title
- Full-quality **lightbox** with captions and keyboard navigation (arrow keys to browse, `Escape` to close)
- Falling petals, confetti and bursts of hearts or stars
- Surprise card revealed on demand
- **Background music** that loops, tries to autoplay, falls back to starting on the first interaction, and can be paused with a discreet button
- **No-3D mode**: without WebGL, an HTML gallery shows every photo

### The editor (`customize.html`)

| Section | What can be customized |
| --- | --- |
| Who is celebrating? | Name, age (optional) and sender |
| Pick a starting point | Six occasion presets: **Classic, Romantic, Friendship, Family, Kids, Milestone** |
| Look and feel | Seven themes, floating decorations (hearts, stars or mixed), number of candles |
| The letter | Every text of the letter page, including paragraphs and signature |
| The celebration | Title, dedication, card title, card message and signature |
| Photos | Up to **12 photos** with optional captions; restore the included illustrations or remove all photos |
| Music | Enable or disable, preview, upload your own song (up to 25 MB), or return to the included track |
| Save and share | Download `custom.js`, export or import settings (`.json` / `custom.js`), start over |

- **Live preview** in desktop or phone size, with a replay button
- Automatic saving in the browser
- Text placeholders: `{name}`, `{age}`, `{ordinal}`, `{from}`

### The seven themes

| Key | Theme |
| --- | --- |
| `rose` | Rose & Wine |
| `champagne` | Champagne |
| `noir` | Black & Gold |
| `celestial` | Midnight Sky |
| `garden` | Secret Garden |
| `pastel` | Pastel Party |
| `ocean` | Ocean Breeze |

Each theme drives both the interface (CSS variables) and the 3D scenes (sky, lighting, cake, candles, wax seal, particles and confetti).

---

## Technologies Used

| Technology | Role |
| --- | --- |
| **HTML5** | Page structure, semantic sections, accessible dialogs |
| **CSS3** | Custom properties for theming, responsive layouts, transitions and keyframe animations |
| **JavaScript (vanilla)** | Application logic as classic scripts on a shared `window.Bday` namespace |
| **[Three.js](https://threejs.org/) r0.160.0** | WebGL rendering of the envelope, cake, gallery and particles, loaded from the jsDelivr CDN |
| **Lucide icons** | Inline SVG icons embedded in `js/lib/icons.js` (no network request) |
| **Google Fonts** | Cormorant Garamond, Italiana, Jost and Pinyon Script |
| **Web Storage (localStorage)** | Persistence of text settings |
| **IndexedDB** | Persistence of uploaded photos and music |
| **Canvas 2D API** | Resizing uploaded photos in the browser |
| **Python 3 + Pillow** *(optional)* | `tools/build-photos.py`, which regenerates the embedded photo data |

No framework, bundler, transpiler or animation library is used. Animations run on a small built-in tween engine (`js/lib/anim.js`).

### Credits and Third-Party Notices

| Component | License |
| --- | --- |
| Three.js | MIT |
| Lucide icons | ISC |
| Cormorant Garamond, Italiana, Jost, Pinyon Script (Google Fonts) | SIL Open Font License 1.1 |
| `assets/music/happy-birthday.mp3` | Original arrangement of the public-domain *Happy Birthday* melody |

---

## UI/UX Design

- **Editorial elegance** — a refined serif (Cormorant Garamond), a display face (Italiana), a script face (Pinyon Script) for flourishes and a clean sans-serif (Jost) for interface text.
- **Theme-consistent color system** — each theme defines roles such as background, accent, paper and ink, applied before the first paint to avoid any flash of incorrect colors.
- **Guided interaction** — clear hints ("Tap the cake, the candles or any photo"), a primary call-to-action and a secondary action on each page.
- **Cinematic flow** — a circular veil transition links the letter to the celebration, and titles animate letter by letter.
- **Respectful audio** — music never interrupts with pop-ups; if autoplay is blocked, it begins on the first click, tap or key press.
- **Accessibility** — `aria-hidden` and `aria-label` states on dialogs and animated titles, arrow-key and `Escape` support in the lightbox, and a `prefers-reduced-motion` mode that tones down motion.
- **Photos shown whole** — images are never cropped, either in the 3D gallery or in the lightbox.

---

## Project Architecture

### Settings pipeline

Settings are merged in order, the last source winning:

```text
js/config.js  ──►  js/custom.js  ──►  browser storage (editor changes)
  defaults          exported file      localStorage + IndexedDB
```

`js/lib/settings.js` merges these sources, applies the theme immediately and fills every element marked with a `data-text` attribute, resolving placeholders through `Bday.format()`.

### Loading strategy

- Project scripts are **classic `defer` scripts** (not ES modules), so pages work when opened via `file://`.
- Three.js is declared in an **import map** and loaded with a dynamic `import()` from the CDN. The page then receives a `three-ready` event, or `three-error` if loading fails, which activates the no-3D mode.
- Photos used as WebGL textures are embedded as data URIs in `js/photos-data.js`, because browsers refuse local image files as textures under `file://`. The lightbox still displays the original files.

### Module overview

| Layer | Files | Responsibility |
| --- | --- | --- |
| Settings | `config.js`, `custom.js`, `presets.js`, `lib/settings.js`, `lib/themes.js` | Defaults, overrides, presets, themes, placeholders, storage |
| Shared engine | `lib/kit.js`, `lib/anim.js`, `lib/transition.js`, `lib/icons.js` | Renderer, lighting, decorations, particles, tweens, transitions, icons |
| Letter page | `letter.js`, `letter/envelope.js` | Envelope model and opening sequence |
| Celebration page | `celebration.js`, `celebration/cake.js`, `celebration/gallery.js`, `celebration/effects.js`, `celebration/music.js` | Cake, gallery, effects, music and interactions |
| Editor | `customize.js` | Form, live preview, uploads, export and import |

---

## Installation

The project is static and has **no dependencies to install**.

1. Download or copy the project folder to your computer.
2. Make sure a modern browser is available (Chrome, Edge, Firefox or Safari).
3. An internet connection is recommended, because Three.js and the fonts load online. Offline, the pages switch to the no-3D mode.

**Optional — to rebuild the embedded photos** after changing `assets/photos/`, install Python 3 and Pillow:

```powershell
pip install pillow
```

---

## Getting Started

### Open directly

Double-click `index.html`, or open it from a terminal inside the project folder:

```powershell
start index.html
```

To personalize the celebration, open the editor:

```powershell
start customize.html
```

### Serve locally (optional)

Any static server also works, for example with Python:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000/index.html`.

### Useful URL parameters

| Parameter | Effect |
| --- | --- |
| `?preview=1` | Hides the Customize button and disables music autoplay (used by the editor preview) |
| `?letter=open` | Opens the letter automatically (`index.html` only) |

### Personalize and share

1. Open `customize.html`, choose a preset and adjust the texts, theme, photos and music.
2. Click **Download custom.js** and place the file in the `js/` folder, replacing the existing one.
3. Turn off the **Customize** button (`showEditButton: false`) before sharing.
4. Share the whole folder as a zip file, or upload it to any static hosting service.

---

## Project Structure

```text
Happy-birthday/
├── index.html                 # Page 1 — the 3D letter
├── celebration.html           # Page 2 — the 3D celebration
├── customize.html             # Visual editor with live preview
├── README.md
├── update-photos.bat          # Windows shortcut for tools/build-photos.py
├── Cumpleaños-Feliz.mp3       # Earlier audio file, not used by the pages
├── assets/
│   ├── music/
│   │   └── happy-birthday.mp3 # Included instrumental
│   └── photos/                # Seven included illustrations (01-…07-*.jpg)
├── css/
│   ├── base.css               # Shared styles, theme variables, buttons, transitions
│   ├── letter.css             # Letter page
│   ├── celebration.css        # Celebration page
│   └── customize.css          # Editor
├── js/
│   ├── config.js              # Default settings (editable by hand)
│   ├── custom.js              # Exported settings (overrides config.js)
│   ├── presets.js             # Six occasion presets
│   ├── photos-data.js         # Generated — embedded photo data
│   ├── letter.js
│   ├── letter/
│   │   └── envelope.js
│   ├── celebration.js
│   ├── celebration/
│   │   ├── cake.js
│   │   ├── effects.js
│   │   ├── gallery.js
│   │   └── music.js
│   ├── customize.js
│   └── lib/
│       ├── anim.js            # Tween engine
│       ├── icons.js           # Embedded Lucide icons
│       ├── kit.js             # Three.js setup and shared 3D helpers
│       ├── settings.js        # Settings engine and storage
│       ├── themes.js          # Seven themes
│       └── transition.js      # Page transition
└── tools/
    └── build-photos.py        # Rebuilds js/photos-data.js
```

---

## Configuration

The recommended way to configure the celebration is the editor (`customize.html`). Settings can also be edited by hand in `js/config.js`:

```js
window.BIRTHDAY_CONFIG = {
  name: '',             // the birthday person's name ("friend" when empty)
  age: '',              // optional; leave empty to keep it a secret
  from: '',             // optional; empty hides every "from {from}" line

  theme: 'rose',        // rose | champagne | noir | celestial | garden | pastel | ocean
  decor: 'auto',        // auto | hearts | stars | mixed
  candles: 'auto',      // auto (age from 1 to 12, otherwise 5) or 1–12
  showEditButton: true, // hide the "Customize" button before sharing

  letter: { /* letter texts */ },
  celebration: { /* celebration texts */ },
  music: {
    enabled: true,
    src: 'assets/music/happy-birthday.mp3',
    volume: 0.45,
  },
};
```

### Placeholders

| Placeholder | Replaced with | Example |
| --- | --- | --- |
| `{name}` | The birthday person's name | `Dear {name}` |
| `{age}` | The new age | `Here is to {age} remarkable years` |
| `{ordinal}` | The age as an ordinal (e.g. *30th*) | `Happy {ordinal} birthday,` |
| `{from}` | The sender | `Happy birthday, from {from}` |

When no age is set, `{ordinal}` and `{age}` disappear cleanly ("Happy birthday,"). When no sender is set, phrases such as "from {from}" are removed.

### Storage keys

| Data | Location |
| --- | --- |
| Text settings | `localStorage` → `birthday-platform:settings` |
| Photos and uploaded music | IndexedDB → database `birthday-platform`, store `media` |

### Changing the included photos

Add, remove or rename images in `assets/photos/` (`.jpg`, `.jpeg`, `.png` or `.webp`), then regenerate the embedded data:

```powershell
python tools/build-photos.py
```

On Windows, double-clicking `update-photos.bat` does the same. Captions are derived from the file names (`03-black-and-gold.jpg` → *Black and gold*), and files are ordered by their numeric prefix.

---

## Screenshots & Preview

Screenshots have not been added to this repository yet. To preview the project, run it locally as described in [Getting Started](#getting-started).

---

## Video Presentation

No video presentation is currently available for this project.

---

## Performance & Optimization

- **Adaptive renderer** — the pixel ratio is capped (1.5 on mobile, 1.75 on desktop) and is automatically reduced on slow devices after measuring frame times.
- **Instanced rendering** — petals, confetti, hearts and stars use instanced meshes to keep draw calls low.
- **Optimized textures** — embedded photos are resized to at most 1024 px for the 3D gallery, while the lightbox shows the original files.
- **Lightweight uploads** — photos added in the editor are resized to at most 1400 px and re-encoded as JPEG before storage.
- **Time-based animation** — the tween engine runs on real time, so animations finish on schedule even when the frame rate drops.
- **No framework overhead** — plain scripts with no bundle, no runtime framework and no animation library.
- **Font preconnect** — `preconnect` hints speed up the loading of Google Fonts.

---

## Responsive Design

- Fluid layouts with breakpoints at **1100 px, 760 px, 640 px, 520 px, 420 px and 380 px**.
- The 3D gallery places photos in screen-relative slots, with dedicated arrangements for portrait phones, so every photo stays visible.
- `viewport-fit=cover` support for devices with display notches.
- Compact controls and repositioned buttons on small screens.
- The editor's live preview can be switched to a phone frame to check the mobile result while editing.
- Users who prefer reduced motion get a calmer experience through `prefers-reduced-motion`.

---

## Security

- **No backend and no tracking** — the site is fully static; no personal data is sent to any server.
- **Local data only** — names, messages, photos and music stay in the visitor's browser (localStorage and IndexedDB) unless the creator explicitly exports them.
- **Safe text rendering** — personalized texts are inserted with `textContent`, and dynamic editor markup escapes user input before rendering.
- **Safe import** — imported `.json` and `custom.js` files are parsed as JSON data and never executed.
- **Sanitized uploads** — uploaded photos are redrawn through a canvas and re-encoded, which strips embedded metadata such as location data.
- **Before publishing** — remember that every exported photo and message becomes public with the site, and disable the Customize button (`showEditButton: false`).

> **Note:** Three.js and the fonts are loaded from third-party CDNs (jsDelivr and Google Fonts) without Subresource Integrity hashes.

---

## Future Improvements

- Self-host Three.js and the fonts for complete offline support and stricter security.
- Add Subresource Integrity attributes to external resources.
- Offer a one-click shareable link instead of a downloaded file.
- Add more languages for the interface and presets.
- Introduce additional themes and decoration shapes.
- Provide screenshots and a short demonstration video in the repository.

## Author

**Dhia Eddine Saied** - Full Stack Developer and UI/UX Designer

- GitHub: [@dhiasaied](https://github.com/dhiasaied)
- LinkedIn: [saied-dhia](https://www.linkedin.com/in/saied-dhia/)
- TikTok: [@devdhia](https://www.tiktok.com/@devdhia)

## License

© Dhia Eddine Saied — All Rights Reserved.
