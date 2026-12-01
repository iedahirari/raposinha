# Onboarding, first-time experience and game-feel polish for a small canvas web pet game (Raposa de Pedra)

Research method note: this session's network blocked direct fetches of developer.chrome.com, developer.mozilla.org, web.dev, nngroup.com, poki.com, developers.poki.com and docs.crazygames.com. To work around this:
- I read the Chrome autoplay article and MDN pages (Vibration API, autoplay guide, Web Audio best practices, prefers-reduced-motion, `<dialog>`, PWA installability, color contrast, requestFullscreen) and MDN browser-compat-data from their GitHub source repos (raw.githubusercontent.com). These are primary sources. Below they are cited by their canonical URL, with the GitHub source noted where it helps.
- I read the Google Fonts subset data from the google/fonts GitHub repo.
- For Poki, CrazyGames, NN/g, Game Developer and the "Juice it or lose it" talk, I could only read search-result snippets and summaries, not the pages themselves. Those findings are marked "(snippet)" and should be checked against the original before anyone quotes them.

## 1. Title/start screen vs dropping straight into the world; "tap to start" for audio/fullscreen

### Takeaway
Web game portals optimize for time to first interaction. They tell developers to skip logo splash screens and get the player into real play within seconds. Even so, a single lightweight tap target ("Tocar para começar" / "Acordar a raposa") is close to mandatory in practice, because audio and fullscreen only unlock on a user gesture. The best fit for Raposa de Pedra is a thin overlay drawn over the already-rendered, live world: the world is the backdrop, one big button, and audio unlocks on that same tap. A separate menu scene is not needed.

### Cited Findings
- Chrome's autoplay rules: "Muted autoplay is always allowed." Autoplay with sound is allowed only if the user has interacted with the domain (click, tap, etc.); or, on desktop, if the Media Engagement Index threshold has been crossed; or if the site has been added to the home screen on mobile or installed as a PWA on desktop. — [Chrome Developers, "Autoplay policy in Chrome" (2017, updated 2021)](https://developer.chrome.com/blog/autoplay) (read via its [GitHub source](https://github.com/GoogleChrome/developer.chrome.com))
- The Web Audio API has been covered by autoplay rules since Chrome 71. "If an `AudioContext` is created before the document receives a user gesture, it will be created in the 'suspended' state, and you will need to call `resume()` after the user gesture." The article recommends waiting for a user interaction, such as a "play" button or "on/off" switch, or offering an "unmute" button. — [Chrome Developers, Autoplay policy](https://developer.chrome.com/blog/autoplay)
- MDN sums up the cross-browser rule as "Create or resume context from inside a user gesture." A context created inside a `click` handler starts in the `running` state. Otherwise, check `audioCtx.state === "suspended"` and call `resume()` on click. MDN also recommends giving users play/stop and mute/volume controls, and `role="switch"` for audio on/off buttons. — [MDN, Web Audio API best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- In Firefox, `media.autoplay.block-webaudio` defaults to true, so "audio contexts are only able to play on pages once there has been Sticky activation." — [MDN, Autoplay guide for media and Web Audio APIs](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay)
- `Element.requestFullscreen()` requires transient user activation. On iOS Safari it is partial: "Only available on iPad, not on iPhone," and "Shows an overlay button which can not be disabled. Swiping down exits fullscreen mode, making it unsuitable for some use cases like games." — [MDN requestFullscreen](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen); [MDN browser-compat-data Element.json](https://github.com/mdn/browser-compat-data/blob/main/api/Element.json)
- Poki's SDK requirements say `gameplayStart()` must fire on the player's first input, not on load. Poki also says not to show a developer or game logo during onboarding (the logo can go on the loading screen instead). (snippet) — [Poki SDK requirements](https://sdk.poki.com/requirements); [Poki for Developers, Easy access](https://developers.poki.com/guide/easy-access)
- Poki measures "conversion to play" from the first interaction. A rate above 70% is called solid and above 80% exceptional. (snippet, from search summary) — [Poki for Developers](https://developers.poki.com/guide/easy-access); [Poki blog, What makes a high quality browser game (May 2026)](https://poki.com/blog/what-makes-high-quality-browser-game)
- Poki's blog (Nov 2024) describes making a game load fast to improve conversion, and recommends loading only what the first seconds of play need and fetching the rest in the background. (snippet) — [Poki blog, How we made Cannon Clash load fast](https://poki.com/blog/how-we-made-cannon-clash-load-fast-and-boosted-conversion)
- CrazyGames measures load time up to `gameplayStart`, which should mark the first moment of real gameplay. It recommends loading tutorial-critical assets first, starting play once the tutorial is playable, and loading the rest during it. Initial download must be ≤ 50 MB, and ≤ 20 MB to be eligible for the mobile homepage. (snippet) — [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/); [CrazyGames, Getting to the first frame](https://docs.crazygames.com/resources/getting-to-the-first-frame/)
- Facebook Instant Games docs give a load target of under 3 seconds. (snippet, attribution per search summary) — [Meta Instant Games best practices](https://developers.facebook.com/documentation/games/overview/best-practices)

### Inferences
- The recommended pattern is a world-as-backdrop start overlay. Render the fox's clearing immediately and slowly orbit or idle the camera behind a translucent overlay showing the title "Raposa de Pedra", one large primary button ("Começar" or "Visitar a raposa") and possibly a small mute toggle. In the button's click handler: create or resume the `AudioContext`, play a soft chime, fade out the overlay (~300–400 ms) and hand control to the player. This satisfies the autoplay rules and puts something attractive behind the menu without adding a separate scene.
- For returning visitors (a flag in localStorage), skip or shorten the overlay to "Continuar". Audio still needs a gesture, so the first world tap can double as the unlock: install a one-time `pointerdown` listener that resumes the context.
- Do not rely on fullscreen on iPhone. Offer a PWA install hint instead (Section 4), because installed PWAs also get autoplay with sound in Chrome.
- Treat the overlay's button press as the "first interaction" event for your own measurement of conversion to play (Section 6).

### Gaps
- Could not open Poki/CrazyGames pages directly (hosts blocked). The 70%/80% conversion figures and the "no logo" rule come from search summaries.
- Found no published A/B data comparing a title screen against direct drop-in specifically for idle or pet games.
- Safari's exact Web Audio unlock behavior was not checked against a WebKit primary source. The MDN and Chrome guidance ("resume inside a gesture") is the portable approach.

## 2. Onboarding patterns: contextual tips, coach marks, learning by doing, empty states, progressive disclosure

### Takeaway
Evidence from NN/g and game-UX writing points the same way: avoid front-loaded text tutorials and teach one action at a time, in context, while the player does it. For a sandbox pet game, the onboarding can be 3–4 contextual nudges, each tied to a real action and dismissed by doing that action. The nudges should be skippable and should never block play.

### Cited Findings
- In an NN/g study of mobile tutorials, the group that read tutorials had 91% average task success and the group that skipped had 94%. Readers rated tasks harder (SEQ 4.92 vs 5.49) and were slower (93.5 s vs 85.2 s), with n=35 per group. NN/g's conclusion: tutorials gave no measurable benefit and can make apps seem more complicated. It recommends asking whether formal onboarding is needed at all and, if so, preferring interactive or contextual help. (snippet; figures come from secondary summaries matching NN/g, so check the original) — [NN/g, Mobile tutorials](https://www.nngroup.com/articles/mobile-tutorials/); [NN/g, Onboarding: Skip it when possible (video)](https://www.nngroup.com/videos/onboarding-skip-it-when-possible/); [eLearning Industry summary](https://elearningindustry.com/offer-tutorials-for-using-elearning)
- NN/g's guidance on contextual help includes progressive disclosure: make the help's existence visible, and show details only when the user asks. (snippet) — [NN/g, Onboarding tutorials examples](https://www.nngroup.com/articles/onboarding-tutorials/)
- Apple's "Onboarding for Games" advises teaching one step at a time with short, clear instructions. (snippet) — [Apple Developer, Onboarding for Games](https://developer.apple.com/app-store/onboarding-for-games/)
- Unity's FTUE guide says onboarding must teach the rules, show how to use features, and convince players the game is worth their time. (snippet) — [Unity, 10 first-time user experience tips](https://unity.com/how-to/10-first-time-user-experience-tips-games)
- Game Developer articles frame onboarding as the whole first-time user experience, not just a tutorial. One recounts Miyamoto's approach of teaching through level design (the first Goomba) rather than on-screen prompts. (snippet) — [Game Developer, How onboarding should be applied to tutorials](https://gamedeveloper.com/design/how-onboarding-should-be-applied-to-tutorials); [Game Developer, Playful teaching](https://www.gamedeveloper.com/design/playful-teaching-how-to-create-fun-and-immersive-tutorials)
- GDevelop's blog argues that text-based game tutorials don't work. (snippet, title-level) — [GDevelop, Text-Based Game Tutorials Don't Work](https://gdevelop.io/blog/improve-game-tutorials)
- Smashing Magazine (2014, older) says text should prompt the cause while the user sees the effect by doing it. (snippet) — [Smashing Magazine, Rethinking mobile tutorials](https://www.smashingmagazine.com/2014/04/rethinking-mobile-tutorials-which-patterns-really-work/)

### Inferences
- A concrete plan for the first 60 seconds of Raposa de Pedra, with each step dismissed by doing it and stored in localStorage:
  1. (0–5 s) Start overlay, one button. The camera eases in toward the fox.
  2. (5–15 s) A pulsing ring or hand icon on the ground near the fox, with a toast saying "Toque no chão para olhar ao redor" on touch or "Clique no chão (ou use WASD)" on desktop, chosen by `matchMedia('(pointer: coarse)')`. The hint disappears on the first ground tap.
  3. (15–30 s) After the first move, a second hint: "Pinça para aproximar" on touch, "Role o mouse para zoom" on desktop. It disappears on the first zoom.
  4. (30–60 s) A subtle glow on the notebook icon, possibly with an unread badge dot, and a one-line toast: "A raposa anotou algo no caderno". This is progressive disclosure of the panels. Opening the notebook clears it.
- Empty states as onboarding: the notebook's first page should not be blank. It can hold a handwritten-style note from the fox explaining one thing to try. Empty panels should show an illustration plus one suggested action, not "Nenhum item".
- Things to avoid: multi-page carousels before play, modal walls of text, explaining every icon up front, and hints that block input. Give every hint a visible "x" or dismiss-on-tap-anywhere, and an "Ajuda" entry to replay hints later.
- Make the fox react the first time each action happens (look at the tapped spot, wag its tail). The reaction is the game's real feedback, and it teaches better than text.

### Gaps
- Couldn't open the NN/g articles themselves (host blocked). The study numbers come from summaries.
- Found no data on coach-mark effectiveness specifically for games.

## 3. Game feel / juice for UI: micro-animations, easing, sound, haptics, particles, press states, low-end performance, reduced motion

### Takeaway
Juice means immediate, layered feedback on every input: tween, squash, sound, particle, sometimes haptic. It is cheap to add with CSS transitions and small Web Audio blips. Haptics only work reliably on Android Chrome. iOS Safari and Firefox Android don't vibrate through the standard API. All non-essential motion should be gated behind `prefers-reduced-motion`.

### Cited Findings
- "Juice it or lose it" (Martin Jonasson & Petri Purho, Nordic Game Jam 2012; a classic, older than the 2018 cutoff) shows a plain Breakout clone becoming far more engaging as tweening/easing, screen shake, flashes, particles and sound are layered on. (snippet/secondary summaries) — [Game Developer, Squeezing more juice out of your game design](https://gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design-); [Wikipedia, Game feel](https://www.wikipedia.org/wiki/Game_feel); [itch.io blog, Making a game feel juicy with simple effects](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects)
- Counterpoint: Folmer Kelly argued at GDC Europe that excessive polish can cost immersion. (snippet) — [Game Developer, Squeezing more juice](https://gamedeveloper.com/design/squeezing-more-juice-out-of-your-game-design-)
- A common screen-shake implementation uses a timer, a magnitude and a fade-out back to zero, then resets the camera. (snippet) — [GameMaker tutorial, Juicy screenshake](https://gamemaker.io/de/tutorials/coffee-break-tutorials-juicy-screenshake-gml)
- Vibration API: `navigator.vibrate(200)` or a pattern such as `[200,100,200]`, and `vibrate(0)` cancels. "does nothing if the device doesn't support it." — [MDN, Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)
- Support per MDN browser-compat-data: Chrome Android has supported it since v32, and since Chrome 60 "this method requires a user gesture. Otherwise it returns false." Safari and iOS Safari: not supported. Firefox desktop removed it in v129. On Firefox Android, "Vibration is disabled ... returns true, but no vibration takes place." Samsung Internet mirrors Chrome. — [MDN browser-compat-data, Navigator.json](https://github.com/mdn/browser-compat-data/blob/main/api/Navigator.json)
- iOS workaround: Safari 17.4+ supports `<input type="checkbox" switch>`, and toggling one plays the system haptic (WebKit commit, Dec 2023). Libraries such as `ios-haptics` toggle a hidden switch from JavaScript. The `ios-haptics` README says this works on iOS 17.4–26.4 and was patched in iOS 26.5. That patch claim is unverified, and a WebKit bug proposes requiring user activation. — [WebKit changes, "Add <input type=checkbox switch> iOS haptic feedback"](https://lists.webkit.org/pipermail/webkit-changes/2023-December/294748.html); [ios-haptics README](https://unpkg.com/ios-haptics@3.1.1/README.md); [WebKit Bugzilla 285120](https://bugs.webkit.org/show_bug.cgi?id=285120)
- `prefers-reduced-motion: reduce` signals that the user wants "an interface that removes, reduces, or replaces motion-based animations". "Animations such as scaling or panning large objects can be vestibular motion triggers." MDN's example replaces a scaling animation with a dissolve. The setting lives in iOS (Settings > Accessibility > Motion), Android 9+ ("Remove animations"), Windows and macOS. — [MDN, prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)
- Web Audio can synthesize sounds with an `OscillatorNode` or a filled buffer, with no audio files needed. — [MDN, Web Audio API best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- CrazyGames disables games on Chromebooks that don't run smoothly on a 4 GB RAM device. This is a useful low-end benchmark. (snippet) — [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/)

### Inferences
- UI juice recipe for plain CSS:
  - Buttons: `:active { transform: translateY(2px) scale(.96); }` with a ~80–120 ms transition, plus a darker "lip" `box-shadow` that collapses when pressed. This gives a tactile, chunky cozy feel.
  - Panels and sheets enter with an overshoot easing such as `cubic-bezier(.34,1.56,.64,1)` over 220–320 ms and exit faster (150–200 ms) with ease-in.
  - Animate only `transform` and `opacity`, which keeps the work on the compositor and is cheap on low-end phones. Avoid animating `box-shadow`, `filter: blur` or `backdrop-filter` on large areas, and keep blur sizes small.
- In-world juice on the canvas: a small dust or sparkle burst of 6–12 particles where the player taps, a short squash-and-stretch on the fox when it notices, and a gentle camera ease rather than a snap. Skip screen shake in a cozy game, or limit it to rare events and disable it under reduced motion.
- Sound: one shared lazily created `AudioContext` and a tiny `blip(freq, dur, type)` helper using an oscillator plus a gain envelope (attack ~5 ms, decay 80–150 ms). Use soft sine or triangle tones, randomize pitch ±3–5% so repeated taps don't grate, keep master gain low and provide a mute toggle saved in localStorage. As an option, swap in a handful of short CC0 samples later.
- Haptics: `if ('vibrate' in navigator) navigator.vibrate(10)` on button press, called inside the event handler. Treat it as optional, Android-only polish. Avoid relying on the iOS switch hack, because it may already be patched.
- Reduced motion: in CSS, wrap overshoot or scale animations in `@media (prefers-reduced-motion: no-preference)` and fall back to opacity fades. In JS, read `matchMedia('(prefers-reduced-motion: reduce)').matches` to disable camera glide, particles and idle camera orbit on the start overlay. An in-game "Reduzir animações" toggle helps too.
- Performance budget: cap `devicePixelRatio` at about 2 for the canvas and Three.js renderer, pause rendering when `document.hidden`, and limit particles. Test with Chrome DevTools CPU 4x/6x throttling.

### Gaps
- Couldn't access the original "Juice it or lose it" video or transcript. The description comes from secondary sources.
- Found no authoritative numeric performance budget (ms per frame, particle counts) for low-end mobile web games. The values above are inferences, not sourced figures.
- The iOS 26.5 patch of the switch-haptic trick is unconfirmed.

## 4. Menu presentation patterns in CSS/HTML: sheets/drawers, radial menus, toasts, dialogs, iconography; Web Audio UI sounds; PWA installability

### Takeaway
Native `<dialog>` with `showModal()` provides focus management, Esc-to-close, a styleable `::backdrop` and an inert background for free. It suits a notebook or settings sheet on both phone and desktop. A bottom-sheet look for phones and a centered card for desktop can be one `<dialog>` restyled with a media query. Adding a valid manifest makes the game installable on Chromium and iOS 16.4+, and installation also lifts the autoplay restriction in Chrome.

### Cited Findings
- `<dialog>`: `showModal()` opens a modal and focuses the first focusable element (or the element with `autofocus`). Esc closes it by default. `::backdrop` styles the overlay. Modal dialogs get `aria-modal="true"` and the rest of the page is made inert by the browser. The new `closedby` attribute controls light-dismiss behavior (for example, a value of `"any"` closes on a backdrop click). The `open` attribute creates a non-modal dialog and is discouraged for modals. — [MDN, `<dialog>` element](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog)
- PWA installability on Chromium (Chrome, Samsung Internet, Edge) requires a manifest with `name` or `short_name`, `icons` including 192 px and 512 px, `start_url`, `display` and/or `display_override`, and `prefer_related_applications` false or absent. The site must be served over HTTPS (or localhost). — [MDN, Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- Platform support: on iOS 16.4+, PWAs can be installed from the Share menu in Safari, Chrome, Edge, Firefox and Orion. Android Chrome (with GMS) and Samsung Internet install real WebAPKs, while other Android browsers create a browser-badged shortcut. Desktop Firefox does not support installing PWAs from a manifest. Safari 17 on macOS supports "Add to Dock". A PWA can offer its own in-page install button (via `beforeinstallprompt` on Chromium) to give context. — [MDN, Making PWAs installable](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable)
- An installed PWA (or a site added to the home screen on mobile) is allowed to autoplay with sound in Chrome. — [Chrome Developers, Autoplay policy](https://developer.chrome.com/blog/autoplay)
- MDN suggests `<input type="checkbox">` or `role="switch"` for mute toggles and `<input type="range">` for volume. — [MDN, Web Audio best practices](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices)
- Poki requires that games work in portrait, and CrazyGames supports both orientations, requires desktop games to be playable in landscape, and requires touch input whenever mobile is supported. (snippet) — [Poki blog, Building web browser games 2026](https://poki.com/blog/building-web-browser-games-2026); [CrazyGames technical requirements](https://docs.crazygames.com/requirements/technical/)

### Inferences
- Layout that works on phone and desktop:
  - Phone (portrait): a bottom action bar with 3–5 large icon buttons (min ~44–48 px touch target) inside `env(safe-area-inset-bottom)` padding. Panels open as bottom sheets: a `<dialog>` pinned to the bottom with rounded top corners and a grab handle, sliding up with `transform: translateY`.
  - Desktop/landscape: the same dialog as a centered card or a right-side drawer. Keyboard shortcuts (N = notebook, Esc = close) are shown as small key hints on the buttons.
  - Toasts: a non-modal `role="status"` / `aria-live="polite"` region near the top, auto-dismissed after 3–4 s, used for contextual tips and notebook events.
  - Radial menu: an option for "actions on the fox" (pet, feed, call) on long-press or tap of the fox, laid out with CSS `transform: rotate() translate()`. Use it only if there are 3–6 contextual actions. Otherwise a small popover card above the fox is simpler and easier to discover.
- Iconography: use one consistent rounded icon set (Lucide or Phosphor "fill/duotone" styles, all MIT) or custom SVGs matching the stone/forest theme. Always pair an icon with an `aria-label`, and show a text label at least on the first visit or on hover.
- PWA: add `manifest.webmanifest` (name "Raposa de Pedra", short_name "Raposa", `display: "standalone"` or `"fullscreen"`, a stone-colored `theme_color`/`background_color`, 192/512 icons plus a maskable icon), `<link rel="apple-touch-icon">`, and a minimal service worker if offline play is wanted. After a few minutes of play or the second visit, show a gentle in-game card: "Leve a raposa para a tela inicial". On iOS, show the "Compartilhar > Adicionar à Tela de Início" instruction, because there is no programmatic prompt there.

### Gaps
- MDN's PWA page doesn't say whether Chromium still requires a service worker for the install prompt. It lists only the manifest and HTTPS requirements above, so a service worker is not presented here as required.
- Found no evidence quantifying PWA install as a driver of retention for hobby web games.

## 5. Typography and visual style for cozy UI (rounded fonts with Portuguese diacritics, palettes, contrast)

### Takeaway
Several free, rounded Google Fonts fully cover Portuguese (latin plus latin-ext subsets, which include ã õ ç á é ê etc.): Nunito, Fredoka, Baloo 2, Quicksand, Varela Round and M PLUS Rounded 1c. A good cozy pairing is a chunky rounded display face (Fredoka or Baloo 2) for titles and buttons with Nunito for body text. Keep body text at a contrast of 4.5:1 or higher.

### Cited Findings
- Subsets per the google/fonts repo METADATA:
  - Nunito: latin, latin-ext, cyrillic, cyrillic-ext, vietnamese; variable `wght` axis.
  - Fredoka: latin, latin-ext, hebrew; variable `wdth` and `wght` axes.
  - Baloo 2: latin, latin-ext, devanagari, vietnamese; variable `wght`.
  - Quicksand: latin, latin-ext, vietnamese; variable `wght`.
  - Varela Round: latin, latin-ext, hebrew, vietnamese.
  - M PLUS Rounded 1c: latin, latin-ext, japanese and others.
  — [google/fonts ofl/nunito/METADATA.pb](https://github.com/google/fonts/blob/main/ofl/nunito/METADATA.pb), [fredoka](https://github.com/google/fonts/blob/main/ofl/fredoka/METADATA.pb), [baloo2](https://github.com/google/fonts/blob/main/ofl/baloo2/METADATA.pb), [quicksand](https://github.com/google/fonts/blob/main/ofl/quicksand/METADATA.pb), [varelaround](https://github.com/google/fonts/blob/main/ofl/varelaround/METADATA.pb), [mplusrounded1c](https://github.com/google/fonts/blob/main/ofl/mplusrounded1c/METADATA.pb)
- WCAG contrast: body text needs at least 4.5:1 (AA) or 7:1 (AAA). Large text (≥18 pt, or 14 pt bold) needs at least 3:1 (AA) or 4.5:1 (AAA). — [MDN, Color contrast (WCAG 1.4.3)](https://developer.mozilla.org/en-US/docs/Web/Accessibility/Guides/Understanding_WCAG/Perceivable/Color_contrast)

### Inferences
- Portuguese diacritics (ã, õ, ç, â, ê, ô, á, é, í, ó, ú, à) are all in the basic Latin-1 range, so even the `latin` subset covers them. Requesting `&subset`/`text=` is unnecessary with the CSS2 API, because unicode-range splitting is automatic. Use `display=swap` and preconnect to fonts.gstatic.com, and load at most 2 families and 2–3 weights.
- Suggested pairing: `Fredoka` (600–700) for the title "Raposa de Pedra" and buttons, and `Nunito` (400/700) for notebook and body text. As an alternative, `Baloo 2` gives a heavier, more playful look.
- Palette direction for a stone fox in a clearing: warm stone greys (#6b6461 → #d9d2c9), moss/leaf greens (#5a7d4f, #a3c27a), a fox-orange accent (#e07a3f) for primary buttons, and cream panels (#f6efe3) with dark brown text (#3b2f2a). Dark brown on cream is well above 4.5:1. White text on the orange accent likely falls below 4.5:1, so use dark text on orange or darken the orange. These palette values are suggestions and have not been contrast-tested here, so verify with a contrast checker.
- Cozy visual cues: large corner radii (14–20 px), thick 2–3 px darker outlines or a bottom "lip" shadow on buttons, a subtle paper texture for the notebook, and soft drop shadows instead of glassy blur.

### Gaps
- Could not open fonts.google.com previews. Rendering quality of specific diacritics in each font was not visually verified.
- Found no research source specifically on "cozy" game UI palettes. That section is design inference.

## 6. Measuring: lightweight analytics and playtesting for a hobby game

### Takeaway
Run small, iterative think-aloud playtests with about 5 people per round, watching the first 60 seconds without helping. Add cookieless, privacy-friendly analytics (such as GoatCounter) with a handful of funnel events: overlay shown, start pressed, first ground tap, first zoom, notebook opened.

### Cited Findings
- Nielsen (2000, a classic): testing with 5 users finds about 85% of usability problems, based on the Nielsen–Landauer model. It is better to run several small rounds, fixing problems in between, than one large test. Caveats: the rule assumes comparable users, distinct user groups need more testers, and quantitative studies need about 20+ users. — [NN/g, Why you only need to test with 5 users](https://nngroup.com/articles/why-you-only-need-to-test-with-5-users/); [NN/g, 5 test users qual vs quant](https://www.nngroup.com/articles/5-test-users-qual-quant/)
- Critiques argue the 5-user rule can fail badly in realistic web tests, and that the more usable the interface, the more users it takes to find 85% of problems. (snippet) — [Why and when five test users aren't enough (CORE)](https://core.ac.uk/works/16907959); [Atlassian, 5 users is not enough](https://medium.com/designing-atlassian/5-users-is-not-enough-5c73640fd121)
- Poki defines conversion to play from the first interaction (button click or avatar move) and cites >70% as solid and >80% as exceptional. (snippet) — [Poki for Developers](https://developers.poki.com/guide/easy-access)
- GoatCounter is open source and identifies unique visits without cookies or persistently stored personal data. It can run hosted (free for non-commercial use) or self-hosted, and offers a no-JS pixel option. One source says its script adds about 3.5 KB. Click/custom events via a `data-goatcounter-click` attribute are reported by a competitor page; verify in the official docs. — [goatcounter.com](https://goatcounter.com/); [GoatCounter README](https://raw.githubusercontent.com/arp242/goatcounter/main/README.md); [OpenPanel comparison (competitor)](https://openpanel.dev/compare/goatcounter-alternative)
- CrazyGames publishes "basic launch metrics" guidance for web games. Not read; host blocked. — [CrazyGames, Basic launch metrics](https://docs.crazygames.com/resources/basic-launch-metrics/)

### Inferences
- Playtest script (5 people per round, about 10 minutes each, in person or on a video call with screen share, both phone and desktop):
  1. Send only the URL, with no explanation.
  2. Ask them to think aloud and stay silent yourself for the first 60 seconds.
  3. Note where they tap first (a first-click test), whether they find zoom and the notebook, and any moment of confusion.
  4. Afterwards ask: "O que você acha que dá para fazer aqui?" and "O que te faria voltar?"
  5. Fix the top 3 issues and re-test with 5 new people.
- Funnel events to log (custom events or simple counters): `start_shown`, `start_clicked` (conversion to play, aiming for over 70% per the Poki benchmark), `first_ground_tap`, `first_zoom`, `notebook_open`, `session_length_bucket` (<30 s, 30–120 s, >2 min) and `return_visit`. Log at most once per session per event to stay lightweight. A tiny `track(name)` wrapper that no-ops when analytics is blocked keeps the game working.
- A cheap remote alternative: a hidden debug overlay (`?debug=1`) that shows the hint state and timings, used while watching testers.

### Gaps
- Couldn't verify GoatCounter's current event API in its official docs (only the README and a competitor page).
- Found no conversion benchmarks specific to pet or idle games outside portal figures.
