# Game UI/UX principles for a cozy browser virtual-pet game (Raposa de Pedra)

> Research note, compiled 2026-12-01. **Network limits:** these hosts did not resolve in this session, so their pages could not be opened: gameaccessibilityguidelines.com, learn.microsoft.com, devdocs.xbox.com, medium.com, toptal.com, ixd.prattsi.org, gamedeveloper.com, deconstructoroffun.com, unity.com, uxdesign.cc. web.archive.org was also refused. Only Apple HIG (through its JSON endpoint) was fetched in full. Every other claim comes from search-result snippets and is marked "(snippet)". Treat snippet-based claims as lower confidence than full reads.

## 1. Established game-UI principles (UI types, hierarchy, minimal HUD, progressive disclosure, consistency, feedback/juice, affordances)

### Takeaway
The standard taxonomy has four UI types: diegetic, non-diegetic, spatial and meta. It comes from Fagerholt & Lorentzon's 2009 thesis (an older classic). The consensus guidance across sources is:
- show only what is needed, where the player is already looking;
- keep a consistent visual language;
- give clear "signs and feedback";
- spend juice on the actions that matter, not on everything.

### Cited Findings
- **Four types, classified by two questions** (is the element part of the story? is it in the game space?):
  - Non-diegetic: in neither. Examples are health bars and stat meters.
  - Diegetic: in both. Example: Wreckfest cars show visible damage.
  - Spatial: in the space but not the story. Example: floating text labels.
  - Meta: in the story but not the space. Example: Zelda's scrolling text.
  - The categories blur. A life meter can be diegetic in one game and non-diegetic in another. — [Toptal, Game UI guide (snippet)](https://www.toptal.com/designers/gui/game-ui); [O'Reilly, "Four game interface types" (snippet)](https://www.oreilly.com/library/view/mastering-ui-development/9781787125520/78296d1f-f5be-4af9-8ed6-b47ece9c8bda.xhtml)
- The framework originates in Fagerholt & Lorentzon's 2009 thesis on FPS interfaces (classic, pre-2018). Non-diegetic elements can break immersion. — [O'Reilly (snippet)](https://www.oreilly.com/library/view/mastering-ui-development/9781787125520/78296d1f-f5be-4af9-8ed6-b47ece9c8bda.xhtml); [Game Developer, UI design in video games (snippet)](https://gamedeveloper.com/design/user-interface-design-in-video-games)
- **Hodent's two UX pillars:** usability and "engage-ability". *The Gamer's Brain* contains "Seven Usability Pillars for Game UX", adapted from Nielsen's 1994 heuristics. One of the seven is "Signs and Feedback", which follows the form-follows-function idea. — [Creative Bloq (snippet)](https://www.creativebloq.com/features/how-neuroscience-and-ux-impacts-video-game-design); [Routledge, 2nd ed.](https://www.routledge.com/The-Gamers-Brain-How-Neuroscience-and-UX-Can-Impact-Video-Game-Design/Hodent/p/book/9780367638184)
- **Hodent on attention:** "If you can actually convey some information where the eyes are looking and where the attention is, it's going to help the player not having to try and find information in the corners." — [Creative Bloq (snippet)](https://www.creativebloq.com/features/how-neuroscience-and-ux-impacts-video-game-design)
- **Juice:** "Juice it or lose it" is a talk by Martin Jonasson & Petri Purho (2012, classic). Juice means small reactive effects such as squash and stretch, tweens, screen shake and sound. Practical guidance from the sources:
  - Keep screen shake short (0.1–0.3 s) and decaying.
  - UI buttons can squish slightly when pressed.
  - Don't juice everything equally. Save the big effects for important actions.
  - Sound and visuals must sync within a few frames.
  - Overused shake causes motion sickness.
  - Note: a Godot tutorial credits the talk to someone else, but the Jonasson/Purho credit is better corroborated. — [Wikipedia, Game feel (snippet)](https://www.wikipedia.org/wiki/Game_feel); [itch.io blog, juicy effects (snippet)](https://itch.io/blog/1059831/making-a-game-feel-juicy-with-simple-effects); [GameAnalytics, "Squeezing more juice" (snippet)](https://www.gameanalytics.com/blog/squeezing-more-juice-out-of-your-game-design)
- **Progressive disclosure:** a design critique faults the Finch onboarding (reported at about 40 steps) because it reveals complexity all at once instead of gradually. A separate Finch critique praises the one-quest-at-a-time list, because it reduces cognitive load. — [Pratt IxD critique 2026 (snippet)](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/); [ScreensDesign showcase (snippet)](https://screensdesign.com/showcase/finch-self-care-pet); [Pratt IxD critique 2024 (snippet)](https://ixd.prattsi.org/2024/09/design-critique-finch-ios-app)
- **Minimal screens:** *A Dark Room* keeps its screens minimal even at its most complex point (2014, classic). — [InformIT (snippet)](https://informit.com/articles/article.aspx?p=2228802)
- **Apple HIG on onboarding:**
  - Let people play immediately.
  - Teach through a playable tutorial.
  - Offer any written tutorial as a reference, not a prerequisite.
  - Ask for permissions only when they are needed, and explain why. — [Apple HIG, Designing for games](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
- **Apple HIG on in-game menus:** menus must stay legible, must work in both orientations if both are supported, must not obscure other important content, and should use relative constraints. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)

### Inferences
- **The fox's body is the main diegetic display.** Hunger and energy should first show in posture and animation (droopy ears, slow walk, yawning). A small non-diegetic indicator can serve as backup.
- **Map the current UI onto the taxonomy:**
  - Fox panel tabs, icon dock and weather badge are non-diegetic.
  - Thought bubbles over the fox are spatial.
  - The notebook is best framed as meta or diegetic: a physical "caderno" object in the clearing, with a paper texture, that opens.
  - Moving the notebook and weather into the world makes the game feel cozier and reduces HUD clutter.
- **Hodent's attention point means need cues belong next to the fox,** not in corner bars.
- **Juice budget:**
  - Big effects for feeding, a discovery or a new notebook entry, or affinity going up (hearts, a chime, the fox's happy hop).
  - Subtle effects (button squish, soft click) for routine taps.
  - No screen shake in a cozy game, or make it optional.

### Gaps
- I could not open Hodent's full list of seven pillars or the original 2009 thesis.
- Game UI Database (gameuidatabase.com) was not tried in depth: search returned nothing indexable, and fetches to most hosts failed.

## 2. How well-regarded cozy/pet games structure menus, HUD, needs, journals, and what makes them feel warm

### Takeaway
Cozy games share a recognizable UI pattern:
- radical subtraction, with very few on-screen elements;
- one consistent soft, rounded visual language;
- universal symbols over text;
- low-risk interactions (two-tap confirm, easy back-out);
- tactile sound (pops, clicks);
- in-world framing of menus (the NookPhone, Neko Atsume's Catbook);
- warm palettes, with no cool grays or pure black.

### Cited Findings
- **Neko Atsume**
  - It keeps a consistent kawaii visual language across screens: matching sizes, colors and shapes. — [Pratt IxD critique, Kitty Collector, 2025 (snippet)](https://ixd.prattsi.org/2025/09/design-critique-kitty-collector/)
  - Actions take two taps. This confirms intent, lets users back out, and makes them more willing to explore. The article title is "A UI so good it breaks language barriers". — [Medium, strawburrymiwk (snippet)](https://medium.com/@strawburrymiwk/a-ui-so-good-it-breaks-language-barriers-83b6e11ae4d2)
  - Its design is deliberately limited, "by subtraction rather than addition", compared with other mobile games. — [Everyeye.it review (snippet)](https://www.everyeye.it/articoli/recensione-neko-atsume-27940.html)
  - UI selections make satisfying pop and click sounds. — [search summary of reviews (snippet); e.g. Daily Collegian](https://dailycollegian.com/2016/01/neko-atsume-app-offers-fun-feline-diversion)
  - Caveat: some reviewers find it sparse for experienced players. — [Backloggd review (snippet)](https://backloggd.com/u/neptea/review/1424678)
- **Animal Crossing: New Horizons**
  - Its interface relies on universal symbols (such as a lightbulb for an idea) to communicate with little text. — [UX Collective, "Animal Crossing: delight by design" (snippet)](https://uxdesign.cc/animal-crossing-delight-by-design-e2c0a1a4d462)
  - Its menus contain deliberate friction, and the repetitive navigation could be minimised. Sebastian Long treats that friction as part of the fun. — [Game Developer, "Should players buy their own UI?" (snippet)](https://gamedeveloper.com/design/should-players-buy-their-own-ui-)
  - The NookPhone presents menus as an in-world phone, which fans loved as a way of displaying the UI. — [Screen Rant (snippet)](https://screenrant.com/animal-crossing-fan-iphone-nookphone-mods/); [Nookipedia, NookPhone](https://nookipedia.com/wiki/NookPhone)
- **Finch (self-care pet)**
  - The pet is tied to the user's self-care goals.
  - It uses visible affordances, strong feedback, consistent button elements and a one-quest-at-a-time focus.
  - Criticisms: an overwhelming onboarding, and paywalled "partial care".
  - The pet creates emotional investment and a "desire to maintain your relationship with your pet", including through home-screen widgets. — [Pratt IxD 2024 (snippet)](https://ixd.prattsi.org/2024/09/design-critique-finch-ios-app); [Pratt IxD 2026 (snippet)](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/); [Deconstructor of Fun (snippet)](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl)
- **Cozy visual direction**
  - Show only necessary information, and reuse the same patterns, colors and button styles. Source is a dev agency, so lower authority. — [SDLC Corp (snippet)](https://sdlccorp.com/post/the-art-of-designing-intuitive-user-interfaces-in-cozy-games/)
  - Style references pair a rounded friendly heading font with generous spacing. A pixel font is used only for game labels and a handwritten font only for accents. Saturation stays moderate, and neutrals lean warm ("oat, cream, warm gray", not blue-gray or pure black). These are design mockups, not tested standards. — [Cozy Gamer style reference](https://chrislemke.github.io/website_designs/examples/Cozy_Gamer.html); [Snug Simple style reference](https://chrislemke.github.io/website_designs/examples/Snug_Simple.html)
  - A cozy farming UI kit gets its cohesion from one palette, cream panels and wooden frames. — [GameDev.net (snippet)](https://gamedev.net/forums/topic/720088-cozy-farming-ui-kit-2d-ui-asset-pack-with-interactive-demo)
  - Kitfox Games: coziness is an aesthetic goal, "a flavor that can be applied to any type of game". — [Kitfox Games, "Designing for Coziness" (snippet)](https://medium.com/kitfox-games/designing-for-coziness-d33d2519a59e)
  - The UI should match the setting. Example: Firewatch's soft colours and simple type reflect calm isolation. — [Cultural Daily (snippet)](https://www.culturaldaily.com/the-unseen-ui-ux-in-narrative-games/?output=pdf)
  - Dorfromantik expands its cozy world through minimalist design. — [80.lv (title/snippet)](https://80.lv/articles/how-dorfromantik-expands-its-cozy-world-through-minimalist-design)
  - Beastieball's UI is a case study in a clear, consistent visual language. Full text not accessible. — [Game Developer deep dive (title only)](https://gamedeveloper.com/art/deep-dive-developing-a-clear-and-consistent-visual-language-in-the-ui-of-beastieball)
- **A Short Hike:** described as "a collection of flat colors and dull pixel edges". I found no UI-specific source. — [search snippet; Fanbyte design piece](https://www.fanbyte.com/legacy/a-short-hike-design)

### Inferences
- **Concrete direction for Raposa de Pedra:**
  - Rounded, chunky panels with a cream or parchment fill and a warm-brown outline.
  - One accent color for the stone fox. Possibly a mossy green or warm terracotta against the block clearing.
  - A rounded display font for titles and a highly legible humanist sans for body text. Any handwritten font only in notebook headings.
  - Everything must support pt-BR diacritics.
- **Microcopy** in a gentle first/third-person voice: "A raposa está com soninho…" rather than "Energia: 20%".
- **Title screen:** a living scene. The fox idles or sleeps in the clearing, with the day/weather state shown. Above it, a few large buttons ("Visitar a clareira", "Continuar", "Caderno", "Ajustes"). Ambient sound fades in.
- **Neko Atsume-style restraint:** collapse the dock to around 4–5 primary actions (Alimentar, Brincar, Construir, Caderno, Menu). Move rarer actions into a secondary sheet.
- **Owner vs visitor:** visitors should see a stripped "watch mode" HUD. Use the absence of action buttons, plus a small "Você está visitando" chip, rather than greyed-out buttons.

### Gaps
- I found no accessible UI-focused postmortems for Unpacking, Kind Words, Alba or A Short Hike, and no detailed description of Tamagotchi app menus.
- No primary sources for Stardew's UI design rationale.

## 3. Showing a creature's needs/mood without numeric bars dominating

### Takeaway
The classic Tamagotchi pattern uses hearts or icon meters (hunger and happiness hearts, plus a toolbar of need icons). Modern digital pets mostly drop explicit status boxes. They rely on the creature's face, pose and animation, with icons or thought bubbles as secondary cues.

### Cited Findings
- **Tamagotchi**
  - Hunger and happiness are shown as hearts. Colour models swap in rice and a gauge.
  - Since 2004 there are two hidden extra hearts, a buffer the player can't see. — [Tamagotchi Wiki, Care](https://tamagotchi.fandom.com/wiki/Care)
  - Classic app layout: a top bar for fun, hunger, energy and hygiene, plus a bottom toolbar with matching actions. — [NextPit (snippet)](https://nextpit.com/best-tamagotchi-apps)
- **Emulators and indie pets**
  - Icon-based needs (a thought bubble for boredom, a food icon for hunger, a poop icon for waste), with the face changing as sickness rises. — [Rosetta Code, Tamagotchi emulator](https://RosettaCode.org/wiki/Tamagotchi_emulator)
  - Most modern digital pets no longer show a message box or icon for health or emotion the way early Tamagotchi did. — [Wikipedia, Virtual pet (snippet)](https://www.wikipedia.com/wiki/Cyberpet)
  - Indie pet Heartstrings shows needs as side icons that decay with mood and activity. A Tamaweb commenter asks for icon labels, a sign that unlabeled icons can confuse. — [itch.io Heartstrings](https://r4ndomthunder.itch.io/heartstrings); [Tamaweb comments](https://samandev.itch.io/tamaweb/comments?after=2)
- **Animal Crossing** uses universal symbols such as a lightbulb over a character for an idea. — [UX Collective (snippet)](https://uxdesign.cc/animal-crossing-delight-by-design-e2c0a1a4d462)
- **Apple HIG:** don't rely on color alone for important details. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)

### Inferences
- **Layered needs display (recommended):**
  1. **Primary (diegetic):** the fox's animation set per state. Hungry: sniffing the ground, ears back. Tired: yawning, curling up. Happy or high affinity: tail wag, hop. Learning: tilting its head.
  2. **Secondary (spatial):** occasional thought bubbles above the fox with a pictogram (berry, moon, ball, question mark). These double as the "pensamentos" feed for the notebook.
  3. **Tertiary (non-diegetic, on demand):** inside the fox panel, show soft segmented meters (3–5 pips or hearts) with icon plus text label, not percentages. Exact numbers go in a "detalhes" disclosure, if anywhere.
- **Use a hidden buffer like Tamagotchi's** so the visible state isn't punishing.
- **Pair state colors with shape or icon** to stay colour-blind safe.
- **Never use guilt framing for low needs** (a cozy tone). Use invitations instead ("Que tal um lanchinho?").

### Gaps
- No sourced data on expression-animation timing or the number of mood states.
- No accessible source on Neko Atsume's practice of conveying cat moods without meters.

## 4. Journal / collection / notebook screens as motivators

### Takeaway
Collection screens (Stardew's Collections tab, Neko Atsume's Catbook, the AC Critterpedia) motivate mostly through the intrinsic pleasure of filling empty slots, plus revealing lore on discovery. Empty slots can also overwhelm, so they need gentle pacing.

### Cited Findings
- **Stardew Valley**
  - The Collections tab records which items have been discovered or shipped, and in what quantities. — [Stardew Valley Wiki, Collections](https://stardewvalleywiki.com/Collections)
  - In 1.6.9, artifact and mineral descriptions only appear in Collections after donation to the museum. Lore is gated behind the act of discovery. — [Stardew Valley Wiki, Collections](https://stardewvalleywiki.com/Collections)
  - Completing lists had "no benefits … unless having completed lists makes you feel good" (2016 thread; may be outdated). Achievements such as "A Complete Collection" are the tangible reward. — [Steam discussion (snippet)](https://steamcommunity.com/app/413150/discussions/0/343788552530979932); [Stardew Wiki, Achievements](https://stardewvalleywiki.com/Achievements)
  - The museum is framed as "one of the most rewarding long-term goals", but players can feel "overwhelmed by the empty slots". — [Game Rant guide (snippet)](https://gamerant.com/stardew-valley-museum-collection-tips-guide/); [Wonderful Museums (snippet)](https://www.wonderfulmuseums.com/museum/complete-museum-collection-stardew/)
- **Animal Crossing:** the Critterpedia is a grid of discovered creatures inside the NookPhone. — [Animal Crossing Wiki, Critterpedia file](https://animalcrossing.fandom.com/wiki/File:Critterpedia_Bugs.png); [Nookipedia](https://nookipedia.com/wiki/NookPhone)

### Inferences
- **Notebook (caderno) design:**
  - A physical book look with page-turn tabs: Pensamentos, Descobertas, Memórias/Afinidade.
  - Silhouette placeholders for undiscovered items ("???" plus a hint).
  - A "novo!" ribbon and a gentle chime on new entries.
  - A per-chapter counter ("7/20 descobertas"), not one big global percentage, which avoids the empty-slot overwhelm.
- **Reveal descriptions only after discovery,** like Stardew 1.6.9. The fox's learned thoughts appear in its "handwriting", building attachment.
- **Surface notebook updates diegetically:** the fox carries the notebook over, or a sparkle appears on the notebook icon.

### Gaps
- No primary design writing (GDC or postmortem) on journal-as-motivator was accessible. Neko Atsume Catbook specifics were unverified.

## 5. Accessibility guidelines for game UI (GAG, XAG, Apple)

### Takeaway
The consensus baseline:
- a readable default text size that can be enlarged;
- contrast of at least 4.5:1 for normal text and 3:1 for large text (7:1 for a high-contrast mode);
- information never conveyed by colour alone;
- options to disable screen shake, flashing and motion;
- remappable actions;
- adjustable type size, motion intensity and sound balance (Apple HIG).

### Cited Findings
- **Text and contrast**
  - Use a readable default text size and let players enlarge it. Contrast of at least 4.5:1 for standard text and 3:1 for large text, with 7:1 or higher suggested for a high-contrast mode. — [Unity, Accessibility basics (snippet)](https://unity.com/blog/video-game-accessibility-basics)
  - XAG 101 measures font size as body height in pixels, from the lowest descender to the highest ascender. It sets minimum default text sizes; the exact numbers were not retrievable. — [devdocs.xbox.com XAG 101 (snippet)](https://devdocs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-101-text-display.md); [learn.microsoft.com XAG 101 (snippet)](https://learn.microsoft.com/da-dk/gaming/accessibility/xbox-accessibility-guidelines/101)
  - XAG 102 (contrast): placeholder and input text needs 4.5:1 at standard size and 3:1 at large size. Inactive or disabled text must still meet 3:1. — [XAG version history (snippet)](https://learn.microsoft.com/ar-sa/xbox/accessibility/xag-version-history); [XAG 102](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/102)
- **Apple HIG text and target sizes:**
  - iOS/iPadOS text: default 17 pt, minimum 11 pt. macOS: 13/10 pt.
  - iOS button size: default 44×44 pt, minimum 28×28 pt. macOS: 28/20 pt.
  - "Buttons that are too small or too close together frustrate players." — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
- **Apple HIG options and perception:**
  - Let players adjust type size, control mapping, motion intensity and sound balance.
  - Use device accessibility settings as defaults.
  - Don't rely on colour alone, and provide subtitles or a readable alternative. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)
- **GAG and related baseline items:**
  - Avoid information by colour alone; add icons, patterns or shapes.
  - Avoid flashing and repetitive patterns.
  - Ask "can screen shake and motion blur be turned off?"
  - In-game remapping is among the most requested features. Remap actions, not just swap two buttons.
  - GAG organises items into basic, intermediate and advanced tiers. — [GAG, basic tier (URL from search; not opened)](https://gameaccessibilityguidelines.com/basic/); [Unity (snippet)](https://unity.com/blog/video-game-accessibility-basics); [IGDA GA-SIG Top Ten](https://igda-gasig.org/how/game-accessibility-top-ten-se/)
- **Platform example:** PS5 offers system text size, bold text and reduce motion. — [search snippet; PC Gamer](https://www.pcgamer.com/5-often-overlooked-videogame-accessibility-features/)

### Inferences
- **For a web game:**
  - Honor `prefers-reduced-motion` and offer an in-game "Reduzir animações" toggle.
  - Size text in `rem` and add a text-size slider (e.g. 100–150%).
  - Run text-on-panel colours through a 4.5:1 check, especially cream-on-light or white text over the sky.
  - Give icon-only dock buttons visible labels, at least on first run or on long-press, plus `aria-label`s.
  - Support keyboard navigation with visible focus rings in dialogs (notebook, chat).
  - Never require timed inputs.
- **Body text around 16 px CSS (about 17 pt iOS) is a sensible default.** Never go below about 11–12 px.

### Gaps
- I could not open the GAG full list or the XAG 101 tables (exact minimum px sizes per resolution), because the hosts were blocked.
- AbleGamers/APX patterns were not retrieved.
- The WCAG 2.2 target-size rule (2.5.8, 24×24 CSS px minimum) is known to me from background knowledge, but no source was fetched here. Verify it.

## 6. Mobile + web specifics: thumb reach in landscape, target sizes, safe areas

### Takeaway
- Use the CSS `env(safe-area-inset-*)` insets on the UI overlay, not on the canvas.
- Re-read insets on orientation change.
- Keep tappable controls at 44×44 pt or larger (28 pt absolute minimum).
- Support 16:10, 19.5:9 and 4:3.
- Keep menus from covering important content.
- Thumb-zone data for landscape games was not found in a citable form.

### Cited Findings
- **Safe areas in CSS**
  - `env(safe-area-inset-top/right/bottom/left)` define a safe rectangle inset from the viewport edges, and support fallbacks. — [MDN, env()](https://developer.mozilla.org/en-US/docs/Web/CSS/env)
  - Safari and Chrome 79+ support `safe-area-inset-bottom`. iOS before 11.2 used `constant()`. — [Can I Use](https://caniuse.com/mdn-css_types_env_safe-area-inset-bottom); [WebKit, Designing Websites for iPhone X (2017, classic)](https://webkit.org/?p=7929)
  - `safe-area-max-inset-*` stay fixed while the live insets shift with browser chrome. That makes them useful for reserved control zones that shouldn't jump. — [Polypane (snippet)](https://polypane.app/blog/using-safe-area-inset-to-build-mobile-safe-layouts/)
- **Safe areas in canvas games**
  - Keep the canvas full-size and apply insets as padding on the UI overlay. Insets swap between portrait and landscape, so re-read them on resize or orientation change. — [PlayCanvas, Safe Areas (snippet)](https://developer.playcanvas.com/user-manual/user-interface/safe-area/); [web.dev, Screen configurations](https://web.dev/learn/design/screen-configurations?hl=en)
  - Edge-to-edge web layouts need `viewport-fit=cover` together with the insets. — [Chrome, edge-to-edge (search result)](https://developer.chrome.com/docs/css-ui/edge-to-edge.md.txt)
- **Apple HIG layout:**
  - Rely on platform safe areas.
  - Use dynamic layouts with relative constraints.
  - Look good at 16:10, 19.5:9 and 4:3.
  - Menus must work in both orientations if both are supported.
  - Pay special attention to control sizing and menu behavior when moving from pointer to touch. — [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/designing-for-games)

### Inferences
- **Landscape phone layout** (common mobile-game convention, unsourced here):
  - Primary actions in the lower corners. A Feed/Play cluster at the bottom right for right thumbs.
  - The top band holds read-only info: the weather badge and a visitor/owner chip.
  - Keep the center clear for the fox.
- **Portrait layout:** a bottom dock with 4–5 buttons of 48 px or more. Panels open as bottom sheets with a drag handle.
- **Overlays:** the chat and notebook should open as overlays that can be dismissed by tapping outside or with a clear "×" in the thumb zone. Do not place the close button in the top-left corner.
- **Hover:** don't rely on hover for desktop tooltips. Mirror them with long-press on touch.

### Gaps
- No citable thumb-reach heatmap or landscape control-placement study was found. Steven Hoober's touch research and NN/g pages were not retrieved.
- Apple's "Touch controls" sub-page was not fetched.
