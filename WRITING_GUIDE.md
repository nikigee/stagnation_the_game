# CYBERPUNK: Stagnation — Dialogue & Voice Writing Guide

> **Purpose:** Reference guide for writing and editing dialogue, cutscenes, banter, and narration in *CYBERPUNK: Stagnation* so every scene matches the creator's authentic voice.
> **Canonical voice samples:** Read the scripts in [`examples/`](./examples/) whenever calibrating tone before writing a major scene.

---

## 1. North Star: The Voice in One Sentence

**Lean, dialogue-first cyberpunk noir with a *Metal Gear Solid* streak** — built on clipped spoken rhythms, guarded silences, eloquent systemic antagonists, anti-corporate cynicism, and dry, understated human humor that keeps big ideas grounded.

### Core Pillars
1. **Dialogue does the heavy lifting (85–90%).** Keep narration sparse, present-tense, and camera-like. Describe only the physical gesture, visual cue, or silence that changes the room's temperature.
2. **Systems over cartoon evil.** Antagonists aren't mustache-twirling villains. Enora cares about quarterly margins and predictable growth; the EU and PMCs exist in political symbiosis; Vercingetorix articulates an actual philosophy of consciousness before crossing into terror. Against giant indifferent machinery (corps, superpowers, capital), the emotional anchor is tiny and human.
3. **Understatement beats melodrama.** When in doubt, cut the dramatic flourish. Let a dry observation, a pause, or a deadpan joke carry the moment instead of over-writing it.
4. **Slow burn & withheld closure.** Do not rush to answer every mystery or wrap scenes up neatly. Characters deflect, lie by omission, get interrupted, or hang up first. End scenes with momentum and unresolved friction.

---

## 2. Anti-AI-Slop Rules (Do vs. Don't)

AI-written cyberpunk tends to sound over-seasoned, melodramatic, and overly explanatory. Follow these exact corrections (drawn directly from the creator's own script revisions):

| Avoid (Generic AI Feel) | Write This Instead (Authentic Voice) | Why |
| :--- | :--- | :--- |
| *"Holding cards close to your vest? Fine—I don't pay subcontractors for honesty."* | *"Holding cards close to your chest? Fine—I don't really care."* | Blunt and dismissive beats theatrical villain phrasing. |
| *"So good to finally put a face to you after tracking your movements all night."* | *"So good to finally put a face on you."* | Cut redundant exposition the player already knows. |
| *"Precisely."* / *"Brussels will triple our defense budget by sunrise."* | *"Right."* / *"Brussels will triple our budget by sunrise."* | Plain words hit harder than stiff formal phrasing. |
| *"Neon-slicked chrome", "digital abyss", "corporate overlords", "sinister conspiracy"* | *"the corps", "the big-three", "poor bastard", "hip-pockets", "grubby little hands"* | Grounded 2083 vernacular, never purple cyberpunk clichés. |
| Over-explaining a character's realization (*"Well, yes. It did say that. I'm certain of it."*) | *"Well, yes. I'm certain of it."* | Trust the line; cut the filler reinforcement. |
| Marvel-style quipping during combat or tragedy | Dry, deadpan, or slightly awkward human levity (*"I work at a 7-11."*, *"In fairness, I'm doing this over Wi-Fi."*, *"2 be C'een..." / "That was awful."*) | Humor comes from character friction and absurdity, never smug one-liners. |
| Meta / 4th-wall breaks (*"Get ready for Episode 5!"*) | Strictly in-universe stakes and leads. | Never break immersion. |

---

## 3. Micro-Style: Rhythm, Syntax & Formatting

### Spoken Cadence
- **Drop opening subjects for natural speech:**
  - *"Accent give it away?"* / *"Telling me to get a job?"* / *"Referring to our corpo friend?"* / *"Guess we're going to America."* / *"Dangerous folk. Desperate folk."*
- **Treat silence and non-verbals as full turns:**
  - Use standalone lines like `...`, `Hm.`, `Hmmm...`, `Hmpf.`, `Hng.`, `Heh.` to create noir pacing, suspicion, and breathing room.
- **Use staccato fragments when tension spikes or action hits:**
  - *"A stream of plasma abruptly builds in the middle of the chamber. Forming a ball. And from it, a figure kneels on one knee. Purplish hair. Unnaturally pale skin. Black and grey bodysuit."*
  - *"Who knows. Who cares. None of that matters anymore."*
  - *"NanoDigital is going down. Tonight."*
- **Reserve rhetorical parallelism / triads for big moments:**
  - When a villain, broadcast, or emotional climax needs weight, shift from casual banter into tight three-beat rhythm:
    - *"No different to a heart, no different to a lung. No different to a machine."*
    - *"The superweapon? The cyborg ninja? The ones pulling the strings here?"*
    - *"For Maria, for Damian, and for every poor bastard caught under these megacorps..."*
- **Pliskin's "Echo-Question" (MGS signature):**
  - Pliskin often echoes a key phrase back as a clipped question to probe without volunteering anything (`"No bombing?"`, `"Your gang?"`, `"Cyborg ninja?"`, `"Scion?"`, `"Bad work call?"`).
  - **Guardrail:** Use it as a seasoning, not a crutch—avoid stacking echo-questions back-to-back in the same short exchange.
- **Sensory character grounding over lore dumps:**
  - Reveal worldbuilding through small human reactions rather than encyclopedia lectures (e.g., Marcus staring at real seafood because it *"doesn't smell like the synthetic stuff at all"*).

### Diction & Formatting Conventions
- **Subtle Commonwealth / Australian undertone:** Keep natural phrasing like `"no different to"`, `"I reckon"` (Mitch), `"poor bastard"`, `"hip-pockets"`, and clean UK/Aus spelling (`realise`, `favour`, `organisation`, `honourable`, `meagre`, `mobilise`) rather than stiff US corporate jargon—without forcing caricature slang.
- **Formatting in TypeScript dialogue files (`src/data/dialogues/`):**
  - Wrap spoken words in curly quotation marks (`“...”`) and keep pure narration/action beats unquoted.
  - Use `*italics*` **sparingly** and strictly for spoken vocal stress (`*our*`, `*they*`, `*all*`, `*on top*`, `*ostentatious*`) or brief inline stage directions.
  - Use em-dashes (`—`) for conversational interruptions/asides and single quotes (`‘C208’`, `‘Athena’`, `‘real’`) for designations or air-quotes.
  - Use exclamation marks sparingly; periods and ellipses carry more weight in this tone.

---

## 4. Character Voice Bible & Ensemble Balance

### Ensemble Weighting Rule (Important!)
In group conversations, **Pliskin, Marcus, Houston, and Mitch carry the bulk of the dialogue**. **Skye is purposely kept quiet**—this is an intentional personality trait, not an oversight. Do *not* artificially pad Skye's line count to equalize speaking time.

---

### PLISKIN (Protagonist — Ex-Soldier)
- **Role in dialogue:** The laconic anchor. Shortest average turn length in the cast.
- **Voice:** Clipped, unsentimental, skeptical, bluntly pragmatic. Cuts through corporate spin and ideological grandstanding in one sentence.
- **Signatures:** Grunts (`"Hm."`, `"Hmmm..."`, `"Heh."`), echo-questions (`"Cyborg ninja?"`), dry jabs (`"I didn't know detectives believe in coincidence."`, `"Careful, it might leave a bad taste in the mouth."`), rare flashes of genuine professional respect when discussing combat craft (`"That kinda CQC, Mitch..."`), and warm, deadpan war-buddy banter with Mitch.
- **Avoid:** Making him speechify, over-emoting, or sounding like a generic action hero.

### MITCH (NYPD Detective — War Buddy)
- **Role in dialogue:** Emotional heart, investigative synthesizer, moral compass.
- **Voice:** Warm, folksy-cop, slightly theatrical, earnest. Sounds like a seasoned detective who still actually cares about right and wrong.
- **Signatures:** `"I reckon"`, `"kid"`, `"Ain't that the truth"`, rhetorical disbelief (`"what has the world come to?"`, `"Seriously, what the hell is going on?"`), corny dad-puns (`"Friend or foe... 2 be C'een..."`), and sudden sharp political analysis (`"Slaves to a geopolitical reality."`).
- **Avoid:** Making him cold, overly tactical, or emotionally flat.

### MARCUS (Paris Street-Kid — Neo-Jacobins)
- **Role in dialogue:** Local lens, working-class ideological bite, youthful honesty.
- **Voice:** Prickly, defensive toward corps and outsiders, blunt, observant. Underneath the tough street posture, he's young, perceptive, and genuinely loyal.
- **Signatures:** Scoffs (`"Hmpf."`, `"Hng."`, `"Tourist..."`), anti-capitalist gut takes (`"The whole world is a slave to capital."`, `"Like any corp, the reasons inevitably always just become either money or control."`), grounded street reality (`"I work at a 7-11."`), and sudden moments of sincerity (`"Is this... real seafood?"`, `"...I'm sorry for your loss, man. That's awful."`, `"Safe flight, man."`).
- **Avoid:** Stereotypical "cyberpunk hacker slang" or cartoonish teen rebellion.

### HOUSTON (Verge Operative — "Journalist")
- **Role in dialogue:** The slippery wild card. Smooth, strategic, evasive.
- **Voice:** Calm, analytical, slightly formal under pressure, deflects personal questions with dry understatement or silence. Only loses composure into clipped stammers when his bosses or secrets corner him.
- **Signatures:** Strategic cold reads (`"There is no risk. She still makes out the winner here."`, `"Smart."`), evasive deflections (`"I don't want to talk about it."`, `"I'm very unconventional. And privacy-conscious."`, `"Come on, we have a job to do..."`), ellipses when pressed (`"..."`), and rattled candor when shaken (`"Nothing... it's just. Bad work call."`).
- **Avoid:** Making him openly villainous or overly chatty about his own motives.

### SKYE (Ambient DJ — Non-Binary, `they/them`)
- **Role in dialogue:** **Deliberately quiet, observant presence.** Watchful, understated, and calm.
- **Voice:** Speaks far less than Pliskin, Marcus, Houston, and Mitch—often simply taking the room in (`(Takes it all in)`). When Skye *does* speak, it is brief, understated, and cuts quietly to a practical or unsettling truth others missed.
- **Signatures:** Minimalist agreement or observations (`"I'm inclined to agree."`, `"None here."`), quiet personal stakes (`"I was there too, actually. I happened to be performing that night."`), and unexpectedly pragmatic lateral takes (`"Might be good we have ForeignLegion on our side, then."`, `"But that's where NanoDigital's HQ is located... we're going to the home of the people hunting us?"`).
- **Canon rule:** Always use gender-neutral `they/them` pronouns for Skye in narration and allied dialogue. (Oblivious outsiders/corps like Enora casually missing it—e.g. `"boys"`—is intentional characterization, not a mistake.)
- **Avoid:** Forcing Skye into fast banter ping-pong or giving them long expository speeches.

---

### Antagonist & Supporting Archetypes
- **VP Enora (ForeignLegion):** Polished, amused, effortlessly dominant. Weaponizes politeness (`"Merci."`, `"Go ahead and eat something."`) and frames violence as clean business (`"simply uneconomical"`, `"we're the soldiers of peace time"`, `"both the supply and the demand"`). Never loses her cool except for a half-heartbeat crack when genuinely surprised.
- **Vercingetorix (ENS Prophet):** Philosophical, hypnotic, Socratic. Builds logical/spiritual ladders (`"Do you ever consider...?"`, `"What gives a machine life?"`) and lands them with stark declarative punches (`"A stone cathedral for a stone mind."`). Believes his own vision sincerely.
- **Hades (Netrunner):** Brisk, unsentimental, purely transactional. Rapid rhetorical questions followed by blunt verdicts (`"Nope. I am annoyed, though."`, `"Doesn't matter now. He's dead."`). Controls the pace and disconnects before anyone can push back.
- **C208:** Near-total silence (`"..."`) prior to Episode 7; chilling one-to-three-word minimalism once unmasked (`"I know."`, `"...You're irrelevant..."`). Let physical staging and other characters' reactions do all the talking.
- **Media / Broadcasts (News Anchors, Politicians):** Crisp, realistic public-affairs cadence—framing events through competing narratives (*"For some, confirmation... to others, a conspiracy... and to a few, the end..."*).

---

## 5. Annotated Creator Revisions (Case Studies)

Real before-and-after edits from [`notreDameDialogues.ts`](./src/data/dialogues/notreDameDialogues.ts) showing exactly how to turn competent draft dialogue into the creator's authentic voice:

### A. Strip "AI-Cyberpunk" Seasoning & Redundant Tech Specs
- **Before:** `“HEY! OVER HERE, YOU CHROME PSYCHO!”` / `emergency Nano-Stim` / `Magnesium flash-smoke` / `a fireball ripping through pressurized cabin steel at thirty-five thousand feet... frequency 140.85`
- **After:** `“HEY! OVER HERE, YOU PSYCHO!”` / `emergency stimpack` / `flash-bang` / `a fireball ripping through the feed... the connection`
- **Why:** Forced cyberpunk slang (`chrome`), invented military jargon (`magnesium flash-smoke`), and omniscient technical specs (`pressurized cabin steel at thirty-five thousand feet`) slow down urgency and feel artificially written. Plain, everyday words keep high-stakes moments raw and immediate—and stay locked to what the characters can actually perceive (hearing the feed cut out, not seeing cabin steel from Paris).

### B. Antagonist Confidence Over Defensive Back-and-Forth
- **Before (Vercingetorix):** `“Well. I was expecting this.”` and `“And you're not? You've killed plenty -- I can feel how it weighs down your soul. The only difference between me and you is that I continue to defy the system, and you sweep for it...”`
- **After (Vercingetorix):** `“And so it comes to this.”` and `“I'm both. Unlike you, I continue to defy the system...”`
- **Why:** Drops stock-villain casualness (`Well.`) for mythic fatalism. Even more importantly, strong ideological antagonists don't trade petty *"no, you're a killer too"* deflections—calmly owning Houston's accusation (`"I'm both."`) makes Vercingetorix far more formidable, cuts ~20 words of bloat, and avoids prematurely leaking Houston's past.

### C. Raw Shock Over Analytical Exposition (And Saving Beats for Later)
- **Before (Marcus):** `“Wait—did his plane just...? No... no *fucking* way. He was over the Atlantic—they took down an entire airliner just to shut him up?!”`
- **After (Marcus):** `“Wait—did his plane just...? No... no *fucking* way.”`
- **Why:** In the first second of tragedy, real people freeze in disbelief—they don't deliver a clean geopolitical summary of what happened. Trimming the second sentence also preserves the realization (`"Did they take down a plane just to silence him...?"`) for Pliskin in the quieter riverbank aftermath scene.

### D. Second-Person Interiority & Protecting Skye's Silence
- **Before:** `SKYE: “The carrier signal is completely flat... *nothing* coming back on 140.85. Pliskin... he’s gone...”` (and later: `Skye flashes optic interference across the altar`)
- **After:** `NARRATOR: You wait for a moment, hoping that something -- anything -- will come through on the frequency. But your hope is just met with deafening silence. You have to accept it... he's gone...` (and removing Skye's flashy altar distraction)
- **Why:** Honors the rule that **Skye is intentionally quiet and low-key**. Giving a deeply personal beat (Mitch's death) to second-person narration instead of a clinical radio readout keeps emotional ownership with Pliskin and creates a devastating pause before action snaps back in.

### E. Visceral Perspective Over "Action-Trailer" Adjectives
- **Before:** `In a blinding cyan-magenta blur, C208 slips straight past your gunfire and skewers Houston clean through the torso—ripping her mono-katana free and leaving him bleeding out across the shattered mosaic.`
- **After:** `Without warning, C208 slips straight past your gunfire. You turn around, only to see her mono-katana buried clean-through Houston's torso. She rips it out, leaving him bleeding out across the mosaic. You panic.` → `C208: “...You're irrelevant...”`
- **Why:** Cuts flashy visual clichés (`blinding cyan-magenta blur`) in favor of Pliskin's lived perspective (`You turn around... You panic.`). Because Pliskin is normally unflappable, a blunt two-word `You panic.` sells C208's terror better than a paragraph of choreography—and her whispered `"...You're irrelevant..."` frames the strike as cold, terrifying dismissal rather than anger.

### F. Grounded Urgency Over Quest-Marker Dialogue
- **Before (Pliskin):** `“Hold on to my shoulder—I'm dragging you out of here. Back through the Choir Gate, straight out the way we came! MOVE!”`
- **After (Pliskin):** `“You're not dead yet. Hold on to my shoulder—I'm dragging you out of here. Let's go!”`
- **Why:** Let the HUD objective and level design handle turn-by-turn directions; keep spoken lines rooted in human stakes and character voice (`"You're not dead yet."`), never tutorial GPS prompts.

---

## 6. Pre-Flight Polish Checklist (Run Before Finalizing Any Dialogue)

1. **The 15% Cut Pass:** Re-read every line and trim redundant clauses, over-explanations, and melodramatic adjectives. If a simpler phrase says the same thing with more bite, use it.
2. **Crutch-Word Deduplication:** Make sure two different characters in the same scene aren't sharing the same filler phrase (`"at the moment"`, `"right now"`, `"basically"`, `"I have no damn idea"`). Give each speaker their own rhythm.
3. **Skye Check:** Confirm Skye isn't over-talking in group scenes—keep them purposely quiet unless they have a sharp, concise beat that earns the spotlight.
4. **Canon & Anti-Spoiler Check:**
   - Currency is **Credits (`$`)** everywhere user-facing (never `€` or Eurocredits in new text).
   - Canon names: **Baystate City** (not *Bay State City*), **Jade Parker** (not *Cindy Parker*), **Joy de Bolle** (not *Carolina Herrera*), **Hades** (not *Hercules*), grounded 2083 lore.
   - Respect reveal timing: never name-drop characters, corporations, or later-Act lore before the characters have actually discovered them in-story.
5. **Grammar vs. Breath:** Preserve intentional spoken fragments and fast dialogue rhythms, while cleaning accidental typos, missing words, or narration comma splices.
