# Current menus, HUD and interaction design of "Raposa de Pedra": inventory and UX audit

Method: static reading of the repo at HEAD `8e45e9b` (no local server was run). All citations are repo-relative `file:line`. "Click" means mouse click or tap. Note: the touch-controls design doc mentioned in the brief (drag to pan, pinch, tap the fox, corner buttons) is **not in the repository**. `docs/` holds only `clareira.jpg` and `reports/` is empty, so these notes do not cite it.

---

## 1. What UI elements exist, where are they placed, and how many clicks does each core action take?

### Takeaway
The HUD is a canvas covered by six DOM widgets, one per corner plus a toast. Almost every interactive control lives inside one collapsible "🦊" panel at the bottom left. Feeding or playing takes 2 clicks, building takes 3. Each needs the panel open first, and the panel then covers part of the scene. Keyboard shortcuts cut these to 1 key, but no touch equivalent exists.

### Cited Findings

**Screen layout (all `position:absolute` inside `#game`, gap 1.25rem plus the safe area)**
- Top left: `#suzano-weather` is a read-only chip showing "Suzano, SP · HH:MM · NN °C · label". It has `pointer-events:none` — [index.html:26](index.html), [src/ui/style.css:288-300](src/ui/style.css), text built in [src/ui/game.js:699-704](src/ui/game.js).
- Full screen: `#suzano-rain` is a CSS rain overlay shown when the weather reports rain. Its animation stops under `prefers-reduced-motion` — [index.html:25](index.html), [src/ui/style.css:302-312](src/ui/style.css), [src/ui/game.js:703](src/ui/game.js).
- Top right: `.notebook-dock` holds three emoji icon buttons: 📒 "Abrir caderninho", 💭 "Ver pensamentos" and 🔦 "Enquanto você estava fora" — [index.html:88-92](index.html), [src/ui/style.css:284](src/ui/style.css).
- Top right, below the dock: `#notice` is the toast (`role="status"`) — [index.html:106](index.html), [src/ui/style.css:118-127,285](src/ui/style.css).
- Bottom left: the `#fox-menu` 🦊 button toggles `#fox-panel` (`.field-notes`), which opens directly above it, up to 21rem wide and almost full height, with internal scrolling — [index.html:27-28](index.html), [src/ui/style.css:57-63,280-282](src/ui/style.css), [src/ui/game.js:160-164](src/ui/game.js).
- Bottom right: `#keyboard-help` ⌨ is a `<details>` card. It is hidden on touch devices through the class `[@media(pointer:coarse)]:hidden` — [index.html:112-125](index.html), [src/ui/style.css:182-226](src/ui/style.css).
- Bottom right, above ⌨: `#forest-chat` "Conversas da clareira" is a `<details>` that starts **open** (`open` attribute). It is 20rem wide and its list is capped at `min(34cqh,18rem)` — [index.html:107-111](index.html), [src/ui/style.css:228-267](src/ui/style.css). On touch it moves down to `bottom: var(--bottom)` — [src/ui/style.css:333](src/ui/style.css).
- Modal: `<dialog id="notebook">` (the caderninho), cream-colored, up to 42rem wide and 84dvh tall — [index.html:93-105](index.html), [src/ui/style.css:150-180](src/ui/style.css).

**Contents of the fox panel (top to bottom)** — [index.html:28-87](index.html)
1. `h1` "Raposa de Pedra" and `#action`, the fox's current action in amber (for example "Farejando") — [index.html:29-30](index.html), [src/ui/game.js:198](src/ui/game.js).
2. Filter tabs Cuidados / Perfil / Atividades, built as `aria-pressed` toggle buttons — [index.html:31-35](index.html), [src/ui/game.js:165-172](src/ui/game.js).
3. Cuidados: the "Fome" and "Energia" `<meter>`s with text status, plus the **Alimentar** and **Brincar** buttons — [index.html:36-50](index.html).
4. Perfil: a 2×2 grid. "Traço: Curiosa" (hard-coded), Afinidade %, Sementes, Lugares aprendidos — [index.html:51-59](index.html), [src/ui/game.js:203-205](src/ui/game.js).
5. Atividades: up to 5 grouped journal lines and a "Ver aprendizados" button that opens the notebook — [index.html:60-64](index.html), [src/ui/game.js:206-215](src/ui/game.js).
6. `#cloud-panel`, shown whatever tab is selected: a status line, a "Entrar como responsável" `<details>` with the e-mail/password form, "Publicar salvamento deste navegador" and "Sair" — [index.html:65-77](index.html), [src/ui/game.js:757-781](src/ui/game.js).
7. "Comandos da clareira", also always shown: **Vista de cima** (camera toggle), **Localizar raposinha**, **Toca**, **Horta** — [index.html:78-86](index.html).

**Notebook pages** — [index.html:98-103](index.html), [src/ui/notebook.mjs:47-116](src/ui/notebook.mjs)
- Pensamentos: phase, a quote of the latest thought (LLM voice or a canned thought per action), "Pensamentos anteriores", social mood, "Afinidade com você · N%", and "Atividades recentes" in a `<details>` — [src/ui/notebook.mjs:63-79](src/ui/notebook.mjs).
- Descobertas: "Sementes encontradas · N" and a list of discoveries — [src/ui/notebook.mjs:80-82](src/ui/notebook.mjs).
- Aprendizados: "Maior rede de previsão · N neurônios", learned places with "Visitas úteis", gardens found empty, and the path to the lake — [src/ui/notebook.mjs:83-98](src/ui/notebook.mjs).
- Enquanto você estava fora: the last 5 absences, each with date, simulated time, meals, naps, seeds, "O que aprendi" and the events — [src/ui/notebook.mjs:99-115](src/ui/notebook.mjs).

**Click and tap counts for core actions (owner, logged in)**
| Action | Pointer path | Count | Keyboard |
|---|---|---|---|
| Feed | 🦊, then Alimentar (Cuidados is the default tab) | 2 (3 if another tab was left selected) | `E` = 1 ([src/ui/game.js:326](src/ui/game.js)) |
| Play | 🦊, then Brincar | 2 (or 3) | `F` = 1 ([src/ui/game.js:327](src/ui/game.js)) |
| Build a toca or horta | 🦊, then Toca/Horta, then a click on the ground (may need scrolling in the panel) | 3+ | `1`/`2` then a click = 2 ([src/ui/game.js:324-325](src/ui/game.js)) |
| Cancel a build | click the Toca/Horta button again | 1 (panel open) | `Esc` ([src/ui/game.js:332](src/ui/game.js)) |
| Read thoughts | 💭 | 1 | none |
| Toggle the camera view | 🦊, then Vista de cima | 2 | `C` ([src/ui/game.js:323](src/ui/game.js)) |
| Find the fox | 🦊, then Localizar raposinha | 2 | none |
| Pan the camera | click the ground (centers on that point) | 1 | WASD/arrows ([src/ui/game.js:270-272,318-321](src/ui/game.js)) |
| Zoom | mouse wheel, or a two-finger pinch on touch | n/a | none ([src/ui/game.js:275-302](src/ui/game.js)) |
| Log in as owner | 🦊, scroll, "Entrar como responsável", fill the form, Entrar | 3 clicks plus typing | n/a |
- After placing a building the build mode turns off on its own, because `selectBuild(buildType)` toggles it off at [src/ui/game.js:265](src/ui/game.js). Building several in a row means re-selecting each time.
- Touch: no drag-to-pan. The only touch gestures are a single tap (center camera or place a building) and a two-finger pinch zoom ([src/ui/game.js:282-302](src/ui/game.js)). Tapping the fox does nothing special: the canvas click handler only tests the ground ([src/ui/game.js:252-273](src/ui/game.js)).
- On touch, the first `pointerdown` asks for fullscreen and locks landscape on Android. iOS relies on the CSS 90° rotation — [src/ui/game.js:304-313](src/ui/game.js), [index.html:11-15](index.html), [src/ui/style.css:16-22,42-50,162-168](src/ui/style.css).

### Inferences
- The panel combines four different kinds of thing in one scroll: status, care actions, account management and camera/build tools. Camera and build controls sit below the account section, so on short landscape phones they are likely below the fold.
- Because care actions need the panel open, the panel (up to 21rem wide and almost full height) covers the bottom-left area of the clearing whenever the owner interacts.

### Gaps
- Real pixel overlap on given devices could not be measured without running the page.
- The touch-controls design doc referenced in the brief was not found in the repo.

---

## 2. What feedback does the game give for actions and state changes, which states are shown, and what is missing?

### Takeaway
Feedback is almost entirely **text**: a 6-second toast, plus meters inside the closed panel. There is no in-world feedback for feeding or playing, and no placement preview when building. Visitors are never told why the controls are disabled. Needs going low change a meter color that nobody sees unless the panel is open. Loading, offline and save-error states are reported only in a status line inside the hidden panel.

### Cited Findings
**Action feedback**
- Feed: toast "A raposinha comeu uma fruta.". Hunger drops by 32, affinity rises by 4 and a journal line is added — [src/ui/game.js:241-247](src/ui/game.js), [src/sim/simulation.mjs:133-146](src/sim/simulation.mjs).
- Play: toast "A raposinha deu um pulinho." Affinity +7, energy -5, `state.action='Brincando'` for 2 simulated seconds — [src/ui/game.js:244](src/ui/game.js), [src/sim/simulation.mjs:134-139](src/sim/simulation.mjs). The fox renderer has **no "Brincando" pose or hop**. Its only jump is for "Dando um bote" ([src/ui/fox-renderer.mjs:162-172](src/ui/fox-renderer.mjs)), so the "pulinho" in the toast is never shown.
- There is no cooldown or saturation feedback. Feeding a full fox still gives +4 affinity and the same toast (no check in `care()` [src/ui/game.js:241-247](src/ui/game.js) or in `reward()`).
- Build: the toast says "Clique no chão para colocar a toca." (it says "Clique" even on touch) — [src/ui/game.js:238](src/ui/game.js). The cursor changes to a crosshair (`canvas.placing`, [src/ui/style.css:105](src/ui/style.css)), which does not exist on touch. There is no ghost or valid/invalid preview: `drawWorldModel` receives no build or hover information ([src/ui/game.js:584-585](src/ui/game.js)). An invalid spot shows the toast "Escolha um espaço livre na clareira." ([src/ui/game.js:259-261](src/ui/game.js)). Success shows "Toca instalada." / "Horta instalada.". A server conflict shows "Esse espaço foi ocupado no servidor…" ([src/ui/game.js:871](src/ui/game.js)).
- Camera toggle: toast "Vista de cima." / "Vista baixa da clareira." ([src/ui/game.js:149](src/ui/game.js)). "Localizar raposinha" gives no feedback ([src/ui/game.js:152-155](src/ui/game.js)).
- The toast auto-hides after 6 s and stays up while `returning` — [src/ui/game.js:47-52](src/ui/game.js).

**Needs**
- Severity uses the thresholds urgent ≤15, low ≤58, good. It sets `data-severity` and the bar color (green / amber / salmon) and text such as "Com fome · 40% de saciedade" — [src/ui/game.js:185-202](src/ui/game.js), [src/ui/style.css:87-89](src/ui/style.css).
- When the fox is eating or sleeping, the action replaces the adjective, for example "Dormindo · 30%" — [src/ui/game.js:199-202](src/ui/game.js).
- No alert reaches the user when a need becomes urgent: no toast, no badge on 🦊, no in-world icon. The simulation does have an `urgent` flag (hunger ≥85 or energy ≤15) and a "Correndo para buscar frutas" action — [src/sim/simulation.mjs:543,630-631](src/sim/simulation.mjs). The UI shows these only through `#action` inside the panel.

**States**
- Visitor and owner: the status text reads "Modo visitante · progresso compartilhado." or "Você pode cuidar da raposinha." in `#cloud-status`, inside the panel — [src/ui/game.js:779-781](src/ui/game.js). Care and build buttons are `disabled` every frame when `!canCare()` ([src/ui/game.js:740-742](src/ui/game.js)). The only disabled styling is `cursor: wait` ([src/ui/style.css:116](src/ui/style.css)), so visitors see normal-looking buttons with a busy cursor and no explanation. The `E`/`F`/`1`/`2` keys fail silently for visitors ([src/ui/game.js:241-242,324-327](src/ui/game.js)), yet the keyboard help lists them with no "owner only" note ([index.html:119-120](index.html)).
- Visitors also never run the simulation locally: `advance()` runs only if `canCare()` ([src/ui/game.js:730](src/ui/game.js)). The fox changes only when a cloud snapshot arrives through the 15 s poll ([src/ui/game.js:881-889](src/ui/game.js)), while the fauna keeps moving (`readOnly`, [src/ui/fox-renderer.mjs:102-104](src/ui/fox-renderer.mjs)).
- Loading: there is no splash or loading indicator. The GLB/Three.js renderer loads asynchronously, and the hand-drawn 2D canvas fallback is shown until then ([src/ui/game.js:13-14,586-600](src/ui/game.js)). When the cloud starts, the state is reset to `fresh()` ("Acordei na clareira.") until the snapshot arrives ([src/ui/game.js:763-766](src/ui/game.js)). The status "Buscando a raposinha compartilhada…" is inside the closed panel. The likely result is that a visitor first sees a "newborn" fox before the real one.
- Cloud not configured: toast "Progresso compartilhado indisponível." ([src/ui/game.js:895](src/ui/game.js)).
- Offline or errors: messages such as "O progresso compartilhado está indisponível.", "A conexão… foi interrompida.", "Não consegui salvar agora…" are written only to `#cloud-status` in the panel ([src/ui/game.js:790,875,886](src/ui/game.js)). There is no `navigator.onLine` handling and no global indicator. A failed weather fetch silently drops the temperature from the chip ([src/ui/game.js:699-708](src/ui/game.js)).
- Returning from absence: after more than 15 s away, the owner's browser simulates the gap in a Worker. It shows the toast "Descobrindo o que a raposinha fez enquanto você estava fora…" and then a highlight message (seed, place or encounter) or "Veja no caderninho o resumo da sua ausência." ([src/ui/game.js:54-88](src/ui/game.js)). The 🔦 icon gets no badge or "new" marker. Only the owner sees this flow, because `catchUp` needs `canCare()` ([src/ui/game.js:56](src/ui/game.js)).
- Fox voice (LLM): thoughts are added silently to `state.thoughts`, owner only ([src/ui/game.js:222-232](src/ui/game.js)). There is no notification that a new thought exists.

### Inferences
- The toast is the only always-visible feedback channel, and it is shared by camera, build, care and absence messages. Rapid actions overwrite one another.
- Because the 3D fox shows no reaction to feed or play, the core "care" loop has weak juice. The bond (affinity) grows invisibly.

### Gaps
- Whether the hosted build has the cloud configured (and so whether most visitors see "Modo visitante") depends on `src/cloud/supabase-config.mjs` at deploy time. Not verified.

---

## 3. What does a first-time visitor see and understand in the first 30 seconds?

### Takeaway
A first-time visitor gets no title screen, no onboarding and no stated goal. The page opens straight onto the clearing with a weather chip, four emoji icons and an open, mostly empty chat box. The game's name appears only inside the closed 🦊 panel. Nothing explains that the fox is autonomous, that visitors can only watch, or how to become the owner.

### Cited Findings
- Visible at load: the canvas, the "Suzano, SP · time · weather" chip, the 📒💭🔦 dock, 🦊, ⌨ (desktop only) and "Conversas da clareira", open with "A próxima conversa da raposinha aparece aqui." — [index.html:24-27,88-92,107-125](index.html).
- The `<h1>Raposa de Pedra</h1>` is inside `#fox-panel`, which starts `hidden` — [index.html:28-29](index.html). The `<title>` and meta description ("faça amizade com uma raposinha de pedra que aprende e tem vida própria") exist only in the document head — [index.html:18-19](index.html).
- The fox panel and its role explanations start hidden. No first-run flag, tutorial or tooltip code exists in `src/ui/` (no localStorage first-visit check; the only `localStorage` read is the legacy save, [src/ui/game.js:28-35](src/ui/game.js)).
- The keyboard card is the only help, and it is desktop-only ([index.html:112](index.html)). Touch users get no help at all.
- The README explains the project's purpose and the visitor/owner split ("Visitantes podem mover a câmera e ler o caderninho") — [README.md:5,77](README.md). None of that text appears in-game.
- Goals and progression: there are no quests, levels or milestones. The progression numbers (affinity %, seeds, learned places) are in the hidden Perfil tab — [index.html:51-59](index.html).

### Inferences
- In 30 s a visitor most likely sees a fox wandering and maybe a toast "Progresso compartilhado indisponível." or nothing at all. They may tap the dock icons, which open a dense notebook. The "owner-only" rule is likely discovered by clicking disabled buttons that give no explanation.
- Emoji-only buttons (📒 vs 💭 vs 🔦) have tooltips (`title`) on desktop only, so on touch their meaning has to be guessed.

### Gaps
- No analytics or user-testing data exists in the repo to confirm actual first-session behavior.

---

## 4. Concrete UX problems: hidden actions, inconsistent labels, text density, accessibility, clutter, overlap

### Takeaway
The main problems are discoverability (everything is in one panel, and touch has no help), mislabeled or duplicated entry points (📒 opens Aprendizados, "Fome" shows satiety), disabled states nobody can tell apart, and a lack of focus management. On the other hand the accessibility basics (aria-labels, `role=status`, `aria-pressed`, `aria-valuetext`, `focus-visible`, reduced motion) are partly in place.

### Cited Findings
**Hidden or undiscoverable actions**
- Login is buried as the 6th block of the 🦊 panel, under a `<details>` — [index.html:65-77](index.html).
- Camera toggle, "Localizar raposinha" and the build tools sit at the bottom of the panel under "Comandos da clareira" — [index.html:78-86](index.html).
- "Localizar raposinha" and the camera view have keyboard shortcuts only for C. On touch, recovering a lost camera takes 2 taps and some scrolling.
- The "greet" behavior ("Indo te cumprimentar", "Cumprimentando você") is dead in the browser. `choose()` adds the greet candidate only when a `player` is passed ([src/sim/simulation.mjs:197-199](src/sim/simulation.mjs)), and `game.js` always calls `advance(state,now)` without one ([src/ui/game.js:730](src/ui/game.js)). The canned thoughts for those actions exist anyway ([src/ui/notebook.mjs:9-10](src/ui/notebook.mjs)).

**Inconsistent labels and duplication**
- The label "Fome" sits on a meter whose value is *satiety* (`100-hunger`, [src/ui/game.js:201](src/ui/game.js)), with `aria-label="Saciedade"` ([index.html:39-40](index.html)). The bar is fuller when the fox is *less* hungry, the opposite of what "Fome" suggests.
- The 📒 "Abrir caderninho" icon opens the **Aprendizados** page (`data-notebook="learning"`), while the dialog's default page is Pensamentos and 💭 also opens Pensamentos — [index.html:89-90](index.html), [src/ui/notebook.mjs:45,123-128](src/ui/notebook.mjs).
- The 🔦 icon is titled "Enquanto você estava fora", has the aria-label "Ver atividades e descobertas da ausência", and opens a page whose heading is "Diário de atividades" — [index.html:91,102](index.html), [src/ui/notebook.mjs:13](src/ui/notebook.mjs). The flashlight icon has little semantic connection to absence.
- Recent activities appear twice: panel → Atividades ([index.html:60-63](index.html)) and notebook → Pensamentos → "Atividades recentes" ([src/ui/notebook.mjs:76-79](src/ui/notebook.mjs)). Affinity also appears in both Perfil and Pensamentos ([src/ui/notebook.mjs:75](src/ui/notebook.mjs)).
- The camera button label flips between "Vista de cima" and "Vista baixa" (it shows the target view, not the current one) while also using `aria-pressed`, a mixed pattern — [src/ui/game.js:144-150](src/ui/game.js).
- "Traço: Curiosa" is static text, not data — [index.html:54](index.html).
- The panel tabs are called "filtros", yet they behave as tabs and use `aria-pressed` rather than `role=tablist` — [index.html:31-35](index.html).

**Text density and jargon**
- Notebook entries are long first-person sentences, for example "Aprendi que posso encontrar frutas aqui: X. Visitas úteis: N." — [src/ui/notebook.mjs:88-91](src/ui/notebook.mjs). The away page stacks up to 5 sessions, each with stats and event lists ([src/ui/notebook.mjs:103-114](src/ui/notebook.mjs)).
- Technical terms are exposed: "Maior rede de previsão · N neurônios" ([src/ui/notebook.mjs:84](src/ui/notebook.mjs)), and "N s simulados" in the absence headers ([src/ui/notebook.mjs:106](src/ui/notebook.mjs)).

**Accessibility**
- Present: `aria-label` on emoji buttons, `aria-expanded`/`aria-controls` on 🦊 ([index.html:27](index.html)), `role="status"` on the toast and the cloud status, `aria-valuetext` on the meters ([src/ui/game.js:192](src/ui/game.js)), `:focus-visible` outlines ([src/ui/style.css:117,176](src/ui/style.css)), reduced-motion handling for rain and the pounce jump ([src/ui/style.css:312](src/ui/style.css), [src/ui/fox-renderer.mjs:169](src/ui/fox-renderer.mjs)), a native modal `<dialog>` with an Esc-to-close form button.
- Missing:
  - Disabled buttons have no visual or `aria-disabled` explanation ([src/ui/style.css:116](src/ui/style.css)).
  - The fox panel opens without moving focus and has no close button inside it ([src/ui/game.js:160-164](src/ui/game.js)).
  - The canvas has only an `aria-label` and no text alternative for the fox's position or state outside the panel ([index.html:24](index.html)).
  - The Energy meter has no `aria-label`, unlike Satiety, though it does have a `<label for>` ([index.html:43-44](index.html)).
  - The chat `<ol>` has `tabindex=0` but no live region, so new conversations are not announced ([index.html:110](index.html)).
  - The ⌨ summary is an icon only.
  - The notebook headings use `h2`/`h3`, and the absence session titles drop to `h4` inside `<details>`.
- Target sizes: desktop buttons use `padding:.35rem .55rem` at .85rem font, roughly 28-30px tall ([src/ui/style.css:106-114,139](src/ui/style.css)). With `pointer:coarse` they get `min-height:2.5rem` (40px) ([src/ui/style.css:332-335](src/ui/style.css)), still under the 44px often recommended. The dock icons shrink to 2.5×2.3rem (about 40×37px) on short screens ([src/ui/style.css:317](src/ui/style.css)). Chat summary and `details` summaries have no minimum size.
- Contrast (by inspection, not measured): cream `#fbefd9` on ink `#202d26` and muted `#d6daca` on ink are high-contrast. Amber `#e6b86d` text (`#action`) on `#202d26` looks adequate. The weather chip at .78-.85rem sits on a translucent dark background over a bright sky, probably fine.

**Clutter and overlap**
- The chat starts open in the bottom right, taking up to 34% of the height plus the summary, next to ⌨. On short or narrow containers the chat is hidden (`visibility:hidden`) when the fox panel or keyboard help is open ([src/ui/style.css:268-271](src/ui/style.css)), but on larger screens all three panels can be open at once.
- The toast sits at the top right under the dock. Its max width of 26rem can cover the dock area and the sky, and it competes with the weather chip on narrow screens ([src/ui/style.css:127,285](src/ui/style.css)).
- When rotated (portrait phone), the notebook `<dialog>` lives in the top layer and needs its own 90° rotation hack ([src/ui/style.css:162-168](src/ui/style.css)). The rotation also forces coordinate remapping for input ([src/ui/game.js:120-126](src/ui/game.js)). Native keyboards and selection popups (for example in the login form) will be rotated relative to the device, an iOS rotation side effect worth checking.
- The Tailwind CDN script blocks in `<head>` for only a handful of utility classes (`select-none`, `touch-manipulation`, `[@media(pointer:coarse)]:hidden`) — [index.html:16-17,23,27-28,88,112](index.html). That likely slows first paint.

### Inferences
- The highest-impact fixes are probably: (a) bring Feed/Play/Build out of the panel into an always-visible owner action bar or a tap-the-fox radial; (b) add a visible visitor/owner badge with a "why can't I?" explanation; (c) rename or relabel the dock icons and "Fome"; (d) add first-run guidance, including for touch.

### Gaps
- Contrast ratios and actual rendered target sizes were not measured, since the page could not be run.

---

## 5. Which game loops and progression data exist in the simulation that the UI could surface better?

### Takeaway
The simulation tracks a lot of state: needs, affinity, seeds, a memory graph, per-garden neural nets, shore learning, perception phase, social "company" and fauna friends, and absences. The UI shows most of it only as numbers or prose inside closed containers. Several values have no gameplay sink: seeds are only counted, and affinity only rises and matters only for a greet behavior that never fires in the browser.

### Cited Findings
- Needs: `hunger` rises 0.32 per tick and `energy` falls 0.23 per tick, with sleeping recovering energy. Urgent thresholds are hunger ≥85 and energy ≤15 — [src/sim/simulation.mjs:493,530-546](src/sim/simulation.mjs). A new fox starts at hunger 26 and energy 82 — [src/sim/simulation.mjs:23-26](src/sim/simulation.mjs).
- Affinity: it rises only through `reward()` (+4 feed, +7 play, clamped at 100) and starts at 20 on upgrade — [src/sim/simulation.mjs:95,134](src/sim/simulation.mjs). Its only behavioral use is the greet score `37+affinity*.43` — [src/sim/simulation.mjs:198](src/sim/simulation.mjs). That candidate needs a `player`, which the browser never passes ([src/ui/game.js:730](src/ui/game.js)).
- Seeds: `state.seeds++` when sniffing one of 8 fixed `seedSpots`, with a 300 s respawn per spot — [src/sim/simulation.mjs:20,356-360](src/sim/simulation.mjs). Seeds are only displayed (Perfil, Descobertas, absence summary); nothing spends them. The renderer does draw the seed spots ([src/ui/fox-renderer.mjs:144](src/ui/fox-renderer.mjs)).
- Buildings: toca and horta have no cost, no limit and no removal. Placement rules are walkable tiles at least 2 tiles from other buildings, with a pond constraint — [src/ui/care-progress.mjs:4-8](src/ui/care-progress.mjs). Default world places: "arbusto silvestre" and "toca da clareira" — [src/sim/simulation.mjs:11-15](src/sim/simulation.mjs).
- Learning data available: `state.memory` (places with `uses`), `memoryGraph` (outcomes such as "vazia"), `fruitModels` (neural nets whose hidden size grows), `state.shore.visits` — [src/ui/notebook.mjs:52-54,92-97](src/ui/notebook.mjs). Spatial learning (`worldLearning.cells/concepts`, novelty) — [src/sim/development.mjs:17-40](src/sim/development.mjs). Social: `state.social.company` (55 baseline, rising with meetings) and `friends` — [src/sim/social.mjs:31-36](src/sim/social.mjs).
- Behaviors exposed through `#action` labels: Procurando frutas, Procurando abrigo, Explorando, Procurando sombra, Investigando um abrigo, Patrulhando a clareira, Espreitando no capim, Investigando um movimento, Farejando, Indo à margem do lago, plus Dormindo, Comendo, Dando um bote, Observando o lago, Em alerta — [src/sim/simulation.mjs:488-490,330-354,635](src/sim/simulation.mjs).
- Discoveries and events have types: `semente`, `lugar`, `encontro`, `clima`, `aprendizado`, `conversa` — [src/sim/simulation.mjs:29-30](src/sim/simulation.mjs), [src/ui/conversations.mjs:156](src/ui/conversations.mjs). The chat panel shows only `conversa` events (the last 12), parsed into speaker bubbles (Raposinha / Sapinho / Pássaro / Peixe) — [src/ui/conversations.mjs:1-37](src/ui/conversations.mjs).
- Absence summaries hold `meals`, `naps`, `seeds`, `entries`, `learned` and `seconds`, keeping the last 5 — [src/ui/game.js:68-69](src/ui/game.js). The server-side `advance-fox` also advances the fox while the game is closed ([README.md:94-108](README.md)).
- Time and weather (Suzano phase dia/entardecer/noite, rain, cloud) feed both the lighting and the simulation's perception — [src/ui/game.js:572-574,710-713](src/ui/game.js).

### Inferences
- Candidates to surface: a small always-visible needs widget or thought bubble near the fox (current action and the top need); an affinity "bond" meter with milestones (since it only grows, it fits a friendship-level system); seeds as a currency for building or unlocking hortas; a "new" badge on 🔦/💭 when absences or voiced thoughts arrive; and map markers for learned places, the shore and seed spots.
- Wiring the camera focus or a "visit" action as the `player` in `advance()` would revive the dormant greet behavior and give affinity a visible effect.

### Gaps
- The server functions (`supabase/functions/advance-fox`) were not reviewed to confirm whether the server passes a `player`. These notes assume it does not, based on the README describing scheduled cron runs only.
