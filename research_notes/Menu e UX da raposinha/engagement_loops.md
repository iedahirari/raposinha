# Engagement loops and ethical retention for cozy virtual-pet / idle-companion games (for "Raposa de Pedra")

> Method note: In this session every WebFetch failed because these hosts are outside the allowed network: deconstructoroffun.com, vtechworks.lib.vt.edu (the Peridot CHI EA '25 PDF), www.engadget.com (Finch review), and ludusnovus.net (Neko Atsume essay). So the findings below come from search-engine snippets and summaries of the cited pages, not from reading the pages in full. Treat exact numbers as needing verification against the originals. A total of about 17 tool calls were used.

## 1. Core and meta loops in successful pet and cozy companion games

### Takeaway
The successful titles share a "leave and come back to something new" structure. The creature or world keeps going on real time while you are away. Coming back shows you something that happened (visitors, gifts, a story or adventure). You then spend what was earned on customization or collection items, and that changes what happens on the next absence. The strongest examples (Neko Atsume, Finch, Animal Crossing) make the return pleasant rather than a bill to pay.

### Cited Findings
- **Neko Atsume (2014, Hit-Point):** cats only show up while the app is closed. When you reopen it you watch them play with the toys you placed and can photograph them. Cats leave fish (currency) as a gift when they go, and the fish buy more food and toys, which attract new or rare cats. The loop is place toy → leave → return to visitors, photo, gift → buy → place. — [Wikipedia: Neko Atsume](https://en.wikipedia.org/wiki/Neko_Atsume)
- Neko Atsume developer Yutaka Takasaki (spelled Takazaki in some sources) wanted a game "even children could enjoy without a significant investment of skill or time". It was pitched to cat lovers as something to just watch and enjoy. — [Wikipedia: Neko Atsume](https://en.wikipedia.org/wiki/Neko_Atsume); [Nippon.com blog](https://nippon.com/en/nipponblog/m00083)
- Expectations for Neko Atsume were low, with an original target of roughly 50,000 downloads a year (Takasaki interview in Weekly Ascii Plus, reported secondhand). — [Wikipedia: Neko Atsume](https://en.wikipedia.org/wiki/Neko_Atsume)
- **Collection and photo album as the meta loop:** Neko Atsume's catalogue of cats and "Catbook" of photos is the long-term goal. Rare cats only appear with specific goodies. — [TV Tropes: Neko Atsume](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/NekoAtsume); [Wikipedia](https://en.wikipedia.org/wiki/Neko_Atsume)
- **Finch (self-care pet):** the pet bird gains energy when the user completes self-care goals, then goes on adventures and grows. Third-party reviews describe a daily check-in, morning widgets that prompt you to finish tasks and keep the streak, and a "non-forceful but very clear and simple" widget. — [Deconstructor of Fun Finch widget analysis (snippet)](https://www.deconstructoroffun.com/blog/x0hd2ssr80y5n7gv0w967pg7hwd7tl); [Makeheadway Finch review](https://makeheadway.com/blog/finch-app-review/)
- A Finch co-founder (Steph) reportedly cited game designer Jane McGonigal (gamifying life) as an inspiration. This is secondhand and I did not find the original interview. — [Substack: the self-care bird app Finch](https://dishabhatia.substack.com/p/the-self-care-bird-app-finch)
- **Animal Crossing (2001→2020):** the real-time clock is the core of the design. Eguchi said at GDC that the clock lets players share experiences at the same time and visit each other's towns at different times. — [Game Developer: GDC Animal Crossing Wild World case study](https://www.gamedeveloper.com/design/gdc-is-that-a-franchise-in-your-pocket-an-i-animal-crossing-wild-world-i-case-study)
- In the same GDC talk (as reported), Eguchi conceded that **inconvenience** (things only available at certain times or on certain days) produces much of the series' pull: "if players were fully satisfied at any time, they would stop playing." — [Nintendo World Report: Is that a franchise in your pocket](https://www.nintendoworldreport.com/news/11224/is-that-a-franchise-in-your-pocket)
- The Animal Crossing: New Horizons developers (Kyogoku and Nogami) noted that because the series follows the real clock, some players want to play late at night and others early in the morning, so the design has to serve both. — [Nintendo UK interview 2016/2020 coverage](https://www.nintendo.co.uk/News/2016/November/Learn-more-about-the-development-of-the-Animal-Crossing-series-in-our-interview--1159916.html); [Game Developer: real-time game instant change](https://gamedeveloper.com/design/why-nintendo-s-new-i-animal-crossing-i-features-allow-instant-change-in-the-real-time-game)
- **Tamagotchi Uni (Bandai, 2023):** it adds a "Tamaverse" with Tama Travel, Tama Parties, Tama Fashion and Tama Arena, plus "tickets" to themed destinations such as Sanrio Puroland and an Angel Festival with special characters and minigames. So the classic care loop now has destinations, fashion and events layered on top. Sources are retailer and marketing copy. — [The Toy Insider: Tamagotchi Uni launch](https://thetoyinsider.com/tamagotchi-uni-launch/); [Comicbook.com: Enter the Tamaverse](https://comicbook.com/gear/news/tamagotchi-uni-enter-the-tamaverse); [Entertainment Earth Angel Festival edition](https://entertainmentearth.com/product/tamagotchi-uni-angel-festival-virtual-pet/ba43355)
- **Peridot (Niantic, AR):** a CHI EA '25 diary study (Fan, Cao, Saaty, Wang; Virginia Tech) followed 8 new players for 10 days. It aims to identify which game features help bonds form between humans and virtual entities, and it offers recommendations for engagement and bond formation. I could not open the PDF to get the feature list. DOI 10.1145/3706599.3719751. — [VTechWorks record](https://vtechworks.lib.vt.edu/items/2cec7d16-e324-484e-ac5b-55e57b2e8c9f); [Crossref](https://api.crossref.org/works/10.1145%2F3706599.3719751)
- Peridot has a "Dot levels" progression system, so growth and levels sit alongside the bond. — [playperidot.com: Dot levels](https://playperidot.com/news/dot-levels)

### Inferences
- Raposa de Pedra already has the most important ingredient, a continuous simulation on a server cron. What the loop most likely lacks is a **"while you were away" reveal moment** like Neko Atsume's. On return, show a short illustrated recap: where she went, what she found (seed, place), one notebook page and one thought, maybe a "gift" left for the owner. The return should feel like opening a letter, not reading a status bar.
- A **collection meta-layer** fits the existing systems: an album of places learned, a seed catalogue (seen, planted, bloomed), weather moments ("first rain in Suzano"), and fox "photos" taken automatically at notable moments. Rare entries should be tied to conditions (rare weather, night, a season, a specific garden plant), as Neko Atsume ties rare cats to goodies.
- **Den and garden as the input that shapes what happens while away:** what the owner builds or plants should change what the fox does and finds (e.g., a certain plant attracts insects or birds she writes about). That links the owner's choices to the passive simulation, which is the key Neko Atsume mechanic.
- Animal Crossing shows that some real-time gating (night-only events, seasonal items) creates anticipation. Apply it to *opportunities* ("tonight there's a full moon; she might go out stargazing"), never to *penalties*.

### Gaps
- No primary Neko Atsume developer interview on the away-visit mechanic was found. Takasaki's Weekly Ascii Plus interview is known only secondhand.
- No Finch retention or revenue numbers were reachable (the Deconstructor of Fun page was blocked).
- Pou, Nintendogs, Webkinz, Stardew and desktop pets (e.g., Shimeji, Desktop Goose, Bongo Cat) were not researched in depth in this session. No sourced material on them.

## 2. Psychology: SDT, player types, variable rewards, attachment to virtual creatures

### Takeaway
Self-Determination Theory has the best-replicated evidence. Games motivate to the extent that they satisfy autonomy, competence and relatedness, and relatedness matters especially in social games. Attachment to virtual creatures (the "Tamagotchi effect") is real and widely documented, but most of the evidence is older or qualitative.

### Cited Findings
- Ryan, Rigby and Przybylski (2006), "The Motivational Pull of Video Games: A Self-Determination Theory Approach", *Motivation and Emotion* 30. Across four studies, game preferences and both behavioural and psychological measures of intrinsic motivation were predicted by need satisfaction (autonomy, competence, relatedness) during play. This work produced the PENS instrument. — [Springer PDF](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf); [Rochester PDF](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf) (older classic, 2006)
- For MMO players, relatedness stood out as a key satisfaction that promotes presence, enjoyment and intention to play again. — [ScienceDaily 2006 release](https://sciencedaily.com/releases/2006/12/061226134706.htm)
- Przybylski, Ryan and Rigby (2009) found that games motivate mainly through need satisfaction, and that violence adds little once autonomy and competence are present. — [PSPB 2009 PDF](https://selfdeterminationtheory.org/wp-content/uploads/2014/04/2009_PrzbylskiRyanRigby_PSPB-1.pdf)
- SDT is also used to explain *problematic* play. "Push" factors (need frustration in life) versus "pull" factors (need satisfaction in game). — [Carleton GOAL lab paper](https://carleton.ca/goallab/wp-content/uploads/Exploring-the-Pull-and-Push-Underlying-Problem-Video-Game-Use_-A-Self-Determination-Theory-Approach.pdf)
- Quantic Foundry's Gamer Motivation Model has 12 motivations in 6 pairs (e.g., Design/Customization, Fantasy/Story, Completion/Collecting, Excitement, Community, Strategy), derived by factor analysis of survey data. Sample sizes are reported as 30k+ (2015 initial) up to "over 2 million". I found no Quantic Foundry data specific to cozy games. — [Quantic Foundry model reference PDF](https://quanticfoundry.com/wp-content/uploads/2019/04/Gamer-Motivation-Model-Reference.pdf); [Quantic Foundry FAQ](https://quanticfoundry.com/faq/); [GDC 2020 player segments slides](https://quanticfoundry.com/wp-content/uploads/2020/08/GDC-2020-Slides-Player-Segments-Quantic-Foundry.pdf)
- **Pet-game player types:** Lin (2017) combined a survey of 780 people with 30 interviews to map the motivations and preferences of players drawn to pet games (VR focus). — [Lin 2017, "Beyond Cute" (IUPUI)](https://scholarworks.iupui.edu/bitstream/1805/17212/1/Lin_2017_beyond.pdf)
- **Tamagotchi effect:** the development of emotional attachment to machines, robots or software agents. Frude frames it as a modern form of animism. — [Wikipedia: Tamagotchi effect](https://en.wikipedia.org/wiki/Tamagotchi_effect); [Craccum commentary](https://craccum.co.nz/?p=12536)
- Cozy games are described in academic work as offering a therapeutic experience that fosters well-being through comforting environments. — [Erasmus thesis](https://thesis.eur.nl/pub/74942/16885.pdf)

### Inferences
- How SDT maps onto Raposa de Pedra:
  - **Autonomy:** the fox should have visible preferences and choices of her own (she chose to go to the creek today), and the owner should have meaningful choices too (what to plant, how to decorate the den, which place to suggest). Avoid "must-do" chores.
  - **Competence:** visible growth in skills and places learned, a garden that blooms, an affinity level with clear and gentle milestones ("she now trusts you enough to sleep near you").
  - **Relatedness:** the LLM voice and notebook are the big asset. The fox should *remember* the owner (references to past visits, gifts, names) so the relationship feels reciprocal.
- In Quantic Foundry terms, the likely audience motivations are Design (den and garden customization), Fantasy/Story (notebook, thoughts) and Completion (collections). Excitement and Competition matter less.
- **Variable rewards:** surprise discoveries (a rare seed, an unusual thought, a weather event) are ethical when they come from the simulation and cost nothing. They become manipulative when tied to paid randomness or loss aversion. I found no specific sourced study on variable-ratio rewards in pet games (see gaps).

### Gaps
- I found no peer-reviewed CHI PLAY paper specifically measuring attachment to virtual pets from 2016–2026, apart from the Peridot extended abstract, whose findings I could not read.
- I found no reliable source on variable-reward evidence in cozy games specifically.

## 3. Ethical engagement: avoiding guilt and punishment loops, dark patterns, and how Finch and Neko Atsume treat absence

### Takeaway
Use the kind-absence model. Neko Atsume's worst outcome for neglect is that the food bowl empties and cats stop coming until you refill it. Finch frames a missed day as a pause, not a broken streak. Dark-pattern taxonomies (Zagal et al. 2013 and darkpattern.games) flag "playing by appointment", daily rewards that penalize skipping, and grinding as temporal dark patterns. Streaks do work for retention (Duolingo data), but forgiveness mechanics exist because broken streaks lose users.

### Cited Findings
- In Neko Atsume, the worst result of neglect is that cats stop visiting your yard because the food bowls are empty. Restocking food brings them back. Nothing dies and nothing is destroyed. — [TV Tropes: Neko Atsume](https://www.tvtropes.org/pmwiki/pmwiki.php/VideoGame/NekoAtsume)
- One design commentary puts it this way: after months away you shouldn't come back to shredded furniture and an overflowing litter box. "Forgive your players for drifting in a way that cats often don't." — [The Feline Grace of Neko Atsume (ludusnovus.net, 2015, via search snippet)](https://ludusnovus.net/2015/07/30/the-feline-grace-of-neko-atsume); see also [IDEO: Neko Atsume, a short story on games, cats & addiction](https://medium.com/ideo-stories/neko-atsume-a-short-story-on-games-cats-addiction-206b74ca032a)
- Finch: according to a reviewer, skipping a day doesn't make the bird suffer the way breaking a streak does elsewhere. The tone leans on empathy, so a missed day feels like a pause. — [Makeheadway Finch review](https://makeheadway.com/blog/finch-app-review/)
- A critique of Finch: the onboarding can overwhelm users whose goal is to start self-care quickly, and users who can't pay get only partial care. — [Pratt IxD design critique of Finch, 2025](https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/); [Pratt IxD 2026](https://ixd.prattsi.org/2026/02/design-critique-finch-self-care-pet-ios-app/)
- **darkpattern.games:** it builds on Zagal et al. (2013) and adds a category, giving temporal, monetary, social and psychological dark patterns. Temporal examples include "grinding" and "playing by appointment" (being pushed to play on the game's schedule). "Daily rewards" reward logging in and penalize missed days. "Pay to skip" is the monetary counterpart of waiting. — [Gigazine summary, Nov 2025](https://gigazine.net/gsc_news/en/20251117-dark-pattern-game); [arXiv 2412.05039](https://arxiv.org/html/2412.05039v1); [DiGRA paper](https://dl.digra.org/index.php/dl/article/download/3101/3085/3144)
- Heuristic evaluation of casual mobile games for dark patterns. — [Deceptive Patterns article](https://deceptive.design/articles/finding-dark-patterns-in-casual-mobile-games-using-heuristic-evaluation); the German consumer federation vzbv on manipulative design in online games — [vzbv 2025 PDF](https://www.vzbv.de/sites/default/files/2025-04/25-03-11_Additional_information_vzbv_manipulative_design_online-games.pdf)
- Path of Exile co-creator Chris Wilson has criticized manipulative live-service design (2025). — [GamesRadar](https://www.gamesradar.com/games/when-i-was-growing-up-games-were-designed-to-be-fun-not-manipulative-path-of-exile-co-creator-shines-a-blacklight-on-the-bulls-t-design-tricks-infesting-all-my-live-service-games)
- **Streak evidence (company data, unaudited):** Duolingo says learners who reach a 7-day streak are 2.4x more likely to come back the next day. A streak-wager A/B test raised D1, D7 and D14 retention, with D7 up 14%. Duolingo presents Streak Freeze as keeping learners committed even when they skip a day or two. Its blog also describes the late-night worry of an unextended streak. — [Duolingo blog: how the streak builds habit](https://blog.duolingo.com/how-duolingo-streak-builds-habit); [Duolingo blog: improving the streak](https://blog.duolingo.com/improving-the-streak); [making.duolingo.com](https://making.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals). An aggregator claims a "+10% long-term retention" from Streak Freeze, but I could not trace it to a primary source and it is unreliable — [Gitnux](https://gitnux.org/duolingo-user-statistics/)

### Inferences
- Concrete kind-absence rules for Raposa de Pedra:
  1. **The fox never dies, gets sick from neglect or loses affinity permanently.** If hunger is low she forages for herself (and writes about it), and the result might be slightly less discovery, not suffering.
  2. **Absence produces content, not debt.** Coming back after a week should mean a richer notebook (a longer adventure), not a list of failures.
  3. **Count "days together" (cumulative), not "consecutive days"**, or use streaks that never reset to zero (a weekly rhythm, automatic forgiveness).
  4. **No push or guilt copy** ("your fox misses you, she's sad"). Use positive invitations ("she found something she wants to show you").
  5. **Avoid FOMO-locked items.** Seasonal content should come back the next year, or be collectible later in a lesser form.
  6. **Needs stay soft:** hunger and energy can shape *mood and behaviour* (sleepier, more playful) rather than act as failure meters.
- Animal Crossing's "inconvenience" is fine when it is about anticipation (something happens only at night). It becomes a dark pattern when it turns into an obligation to log in at a set time.

### Gaps
- I found no independent, peer-reviewed measure of streak anxiety or of Streak Freeze's effect.
- I could not reach the full darkpattern.games list (the site is said to list 16 main patterns).
- No direct Finch developer statement on the no-death or no-punishment policy was found, only reviewer descriptions.

## 4. Lightweight social and spectator features (visitors who only watch)

### Takeaway
Some games use low-pressure, asymmetric social play (anonymous kindness, gift notes, visiting someone else's space) that suits a "visitors only watch" setup. The Kind Words model (anonymous, moderated, small kind gestures with no followers or likes) is the clearest proven template. Animal Crossing's visiting and Tamagotchi Uni's parties show that "dropping by" alone gives people a sense of relatedness.

### Cited Findings
- **Kind Words (Popcannibal, 2019):** players write anonymous letters to people who ask for them, or send "paper airplanes" with short messages. Letters are signed with a single initial. Some vulgar words are blocked and letters containing them need manual approval. Players can report letters that aren't kind. Hundreds of thousands of letters were sent in under a month, and Steam reviews are "Overwhelmingly Positive". — [Wikipedia: Kind Words](https://www.wikipedia.org/wiki/Kind_Words_(video_game)); [itch.io page](https://popcannibal.itch.io/kindwords); [GamingOnLinux](https://gamingonlinux.com/2019/09/kind-words-a-pretty-sweet-experience-about-sending-and-receiving-anonymous-letters)
- Kind Words 2 is billed as a social space to share troubles with **no followers or likes**. — [GamesRadar](https://www.gamesradar.com/kind-words-2-is-a-different-kind-of-social-media-its-a-social-space-where-you-can-share-your-troubles-with-no-followers-or-likes/)
- In Animal Crossing, the real-time clock lets players visit other players' homes in different time zones and times, and visiting is part of the social design. — [Game Developer GDC case study](https://www.gamedeveloper.com/design/gdc-is-that-a-franchise-in-your-pocket-an-i-animal-crossing-wild-world-i-case-study)
- Tamagotchi Uni's "Tama Parties" and "Tama Travel" add lightweight social play between owners. — [The Toy Insider](https://thetoyinsider.com/tamagotchi-uni-launch/)
- Relatedness predicts enjoyment and the intention to play again in social games (SDT). — [ScienceDaily 2006](https://sciencedaily.com/releases/2006/12/061226134706.htm)

### Inferences (design ideas for spectators of the fox)
- **Visitor "small gifts" that don't break ownership:** a visitor can leave one seed, a pebble or a "breeze" (a light token) a day. The fox finds it later and writes "someone left me a blue pebble". The visitor gets relatedness, and the owner gets a surprise that arrives through the simulation.
- **Guestbook / "pegadas" (footprints) at the den:** short preset or moderated messages (Kind Words-style word filter plus report button), with no like counters. Preset reactions (🌧️ "she's wet!", 💤, ❤️) are safer than free text for a public page.
- **"Momento" sharing:** one-tap generation of a card image (fox sprite, current weather in Suzano, a notebook quote, timestamp) for sharing on WhatsApp or Instagram, which is a strong distribution channel for pt-BR audiences. This is my inference, not sourced data.
- **Live-presence cues:** "3 pessoas estão olhando a raposa agora" ("3 people are watching the fox right now"), and the fox noticing visitors in her notebook ("senti que alguém me observava hoje", "I felt like someone was watching me today"). These build a shared-world feel without competition.
- **Avoid:** public leaderboards, visitor-pressure metrics, and anything that lets visitors harm the fox or override the owner.

### Gaps
- I found no research on purely spectator-based virtual pets (watch-only visitors). Twitch-style "watch a creature" cases were not researched.
- I found no data on whether guestbooks or gifting raise retention in cozy games.

## 5. Real-world data (weather, time of day) and AI-driven characters

### Takeaway
Real-world weather and time have strong commercial precedent: Pokémon GO's weather system (2017) and Animal Crossing's clock. They work best as *flavour that changes probabilities*, not as hard locks. LLM-driven NPC evidence is promising but comes from small studies (n≈10–28), and players are sensitive to breakdowns and lack of grounding in the game state.

### Cited Findings
- **Pokémon GO dynamic weather (Dec 2017):** in-game conditions follow your local weather. Niantic said it brings the game closer to how they imagined discovering Pokémon in the real world. Matching types appear more often but not exclusively, so other Pokémon "will spawn outside of their preferred weather, they'll just be much less common." Weather-boosted Pokémon give bonus Stardust, and matching moves are stronger. There are 7 weather states (Sunny/Clear, Rainy, Partly Cloudy, Cloudy, Windy, Snow, Fog). — [Niantic blog](https://nianticlabs.com/blog/decdevupdate-weather/); [Pokémon GO official post](https://pokemongo.com/en/news/decdevupdate-weather); [Niantic Helpshift FAQ](https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/53-weather-boosts/); [TechCrunch](https://techcrunch.com/?p=1575513)
- iMore reports +25% Stardust and +20% damage for weather-boosted Pokémon (third-party figures, possibly outdated). At launch, extreme-weather warnings locked players out of the bonus system, and that was later removed. — [iMore](https://www.imore.com/pokemon-go-and-dynamic-weather-what-you-need-know)
- Niantic warns that weather data "might occasionally be incorrect or unavailable". — [Niantic Helpshift FAQ](https://niantic.helpshift.com/hc/en/6-pokemon-go/faq/53-weather-boosts/)
- Animal Crossing: real-time clock and seasons, with a sense of unity from time passing in sync with the real world. — [Game Developer: Eguchi interview](https://www.gamedeveloper.com/design/crossing-into-the-mainstream-katsuya-eguchi-on-i-animal-crossing-i-); [Iwata Asks: New Leaf](https://iwataasks.nintendo.com/interviews/3ds/animalcrossing-newleaf/0/1)
- **LLM NPC studies:**
  - Microsoft Minecraft study (arXiv 2407.03460): 28 players worked on a shared quest with two GPT-4 NPCs. When NPCs lacked visual or game-state grounding, players compensated by passing the information to them. — [arXiv 2407.03460](https://arxiv.org/html/2407.03460v1)
  - Microsoft "Dejaboom!" (IEEE CoG 2024): 28 players. Players often introduced new strategies and elements, a sign of creative engagement. — [Microsoft Research](https://www.microsoft.com/en-us/research/?p=1060170)
  - Aalborg master's thesis (n=21): context-aware LLM NPC dialogue showed "high potential in increasing player engagement" in RPGs (small sample, student work). — [AAU thesis PDF](https://projekter.aau.dk/projekter/files/536738243/The_Effect_of_Context_aware_LLM_based_NPC_Dialogues_on_Player_Engagement_in_Role_playing_Video_Games.pdf)
  - An analysis of player feedback on LLM NPCs in a commercial game produced design guidelines (Springer 2024). — [AAU VBN record](https://vbn.aau.dk/en/publications/conversational-interactions-with-npcs-in-llm-driven-gaming-guidel)
  - "Symbolically Scaffolded Play" (2025, n=10): no reliable experiential differences between high- and low-constraint prompts, except that players were sensitive to technical breakdowns. — [arXiv 2510.25820](https://arxiv.org/html/2510.25820v1)
  - Wrexham 2024 study of AI's influence on NPCs. — [Wrexham repository PDF](https://wrexham.repository.guildhe.ac.uk/id/eprint/18181/1/WURO_2024%20AI%27s%20Influence%20on%20Non-Player%20Character.pdf)

### Inferences
- **Weather as probability, not a gate** (Pokémon GO model): rain in Suzano raises the chance of certain discoveries (mushrooms, frogs, puddle thoughts) and changes the fox's behaviour (sheltering in the den, wet-fur sprite). Sun favours exploring, and cold favours sleeping curled up. Every weather state should have something good, so no weather is "bad luck".
- **Plan for missing or wrong weather data** (Niantic's caveat): fall back to a neutral or seasonal state, and never block content because of an API failure.
- **Time-of-day and seasonal rhythm:** a night-time routine (stargazing, owl sounds), Brazilian seasons and holidays (festa junina, the rainy season, the São Paulo winter cold snap), and local Suzano references. These give a reason to drop in at different times without obligation.
- **LLM grounding is crucial:** studies show engagement falls when NPCs don't know the game state. Every LLM call should be fed the fox's current state, recent memories (notebook entries, places, gifts, visitors), weather and affinity, so her speech refers to concrete shared history. Keep responses short and in character, and add cheap fallbacks for API failures (players are sensitive to breakdowns).
- **Memory is the engagement hook:** an LLM fox that remembers "you gave me a sunflower seed last Tuesday" delivers relatedness (SDT). The notebook can serve as the persistent memory store.
- **Safety:** add moderation and guardrails so a public-facing LLM voice cannot be steered by visitors (if visitors can talk to her) into harmful output.

### Gaps
- I found no study of LLM-driven *pets or companions* specifically (as opposed to quest NPCs). Companion-AI apps (Replika, etc.) were not researched, and their ethics around dependency are relevant.
- I found no evidence on whether real-weather features improve retention.

## 6. Onboarding and first-session hooks for casual web games

### Takeaway
Get to the fun fast. No forced sign-up, teach by doing, and give a satisfying early win. The only quantitative data found (deltaDNA, 275 games, roughly 2015–16, older) links longer first sessions to higher D1 retention (31% vs 20% around a 9-minute average).

### Cited Findings
- deltaDNA analysis of 275 games: games whose first session ran longer than the 9-minute average had 31% D1 retention, versus 20% for shorter ones. 90% of games have a median first session under 20 minutes. — [Game Developer: how first session length impacts game performance](https://www.gamedeveloper.com/business/how-first-session-length-impacts-game-performance); [PocketGamer.biz (sponsored)](https://www.pocketgamer.biz/sponsored-how-first-session-length-impacts-gamer-performance-in-f2p/) (data circa 2015–16)
- Roblox onboarding guide: get players to the fun quickly, and keep early level thresholds low so they level up fast. — [Roblox Creator Docs: onboarding](https://create.roblox.com/docs/production/game-design/onboarding)
- Supersonic: early levels should feel fun and achievable and give satisfying wins. — [Supersonic](https://supersonic.com/?p=102918)
- Playgama (web games vendor): cut time-to-first-interaction by skipping forced sign-in and up-front tutorials, and teach by doing rather than with text. Its claim that load time is the biggest drop-off risk is a vendor opinion. — [Playgama blog](https://playgama.com/blog/?p=14476)
- Apple and Unity guidance on game onboarding and first-time user experience. — [Apple: Onboarding for Games](https://developer.apple.com/app-store/onboarding-for-games/); [Unity: 10 FTUE tips](https://unity.com/how-to/10-first-time-user-experience-tips-games)
- A critique of Finch's onboarding as overwhelming for users who want to start quickly. — [Pratt IxD critique](https://ixd.prattsi.org/2025/09/design-critique-finch-ios-app-2/)
- D1 alone is an imperfect signal, and week-1 returning DAU is a better stickiness indicator. — [UX Collective](https://uxdesign.cc/re-think-re-tain-ec5e3404ef69)

### Inferences (first session for Raposa de Pedra)
- **Within 10 seconds:** the fox is on screen, alive, reacting to the current Suzano weather and time ("está chovendo aí também?", "is it raining there too?"). No login is needed to watch.
- **First action within 30 seconds:** feed or pet her, and get an immediate visible reaction plus a first LLM line that uses the owner's name.
- **First goal:** "plant your first seed" or "give her a name / choose her den spot". It has a visible result that persists, so there is a reason to come back ("volte amanhã para ver se brotou", "come back tomorrow to see if it sprouted").
- **Seed the first "while you were away":** the first notebook entry is written that same session, so new players see the thing that will greet them on return.
- **Explain the absence rule up front** ("ela vive mesmo quando você não está — e nunca vai sofrer por isso", "she lives on even when you're not here, and will never suffer for it"). This removes anxiety and sets a cozy tone.

### Gaps
- No 2020+ quantitative first-session data for browser or casual pet games was found. The deltaDNA figures are from roughly 2015–16.
- No onboarding data specific to virtual pets was found.
