# CYBERPUNK: Stagnation — The Bunker Hub Design Blueprint

> **Location:** Little China, Baystate City *(Main entrance via Red Door Inn → Sewers → Hidden Laundry Vending Machine; back exit via Secret Tunnel & abandoned cinema service elevator).*
> **Canon Reference:** [`story/Hades Bunker.md`](../../story/Hades%20Bunker.md) & [`story/Little China.md`](../../story/Little%20China.md).
> **Engine Pattern:** Single seamless non-combat walkable hub map (`act2_the_bunker`, zone `the_bunker`), extending the BG3-camp companion conversation system proven in Episode 8 (*Across the Atlantic*).

---

## 1. Visual Reference Slot

`story/Hades Bunker.md` references visual layouts (`thebunker.jpg` and room shots `1.jpg`–`8.jpg`). Whenever those reference images are copied into `design/bunker/`, we will reconcile exact room proportions, furniture angles, and color lighting against them before coding `bunkerMapData.ts`.

- [ ] `thebunker.jpg` — Master floorplan reference
- [ ] `1.jpg` — Laundry Facade / Main Entrance
- [ ] `2.jpg`, `3.jpg`, `4_mural.jpg` — Basketball Court & Marcus's Mural
- [ ] `5.jpg` — Sleeping Area
- [ ] `6.jpg` — Common Room
- [ ] `7.jpg`, `8.jpg` — The Brig

---

## 2. Core Design Goals

1. **All 9 Canon Rooms, Zero Tedium:** Include every single room from `story/Hades Bunker.md` inside one seamless walkable map sized for crisp traversal (~`1680 × 1160` px, ~6–8 seconds end-to-end) so visiting the Bunker feels cozy and lived-in rather than a slow walking simulator.
2. **Central Social Spine:** Place the **Common Room** in the dead center so every wing—Crew Quarters, Basketball Court, Hades' Work Area/Ripperdoc, Brig, and both Map Exits—radiates naturally from one warm heart.
3. **Living Storyboard:** Every major Act II beat leaves a physical trace inside the Bunker—from Marcus's mural growing piece by piece to Skye's quiet empty bunk, JC's guitar coming and going, Isaac Pondsmith pacing in the Brig, and Princess finally hanging out beside Hades.
4. **Zero-Friction Map Loop:** Both canon exits (**Laundry Vending Machine** in the northwest and **Secret Tunnel Kusanagi CT-3X** in the southeast) open the interactive **Baystate City Holomap** directly.

---

## 3. Spatial Blueprint — Seamless 9-Room Layout

### 3.1 Room Connectivity Graph

```mermaid
flowchart LR
    LAUNDRY["1. Laundry Facade (MAP EXIT A: Vending Machine)"] <--> COMMON["2. Common Room (Central Hub / Shelf of Memories)"]
    SLEEP["6. Sleeping Area (Bunks / Weapon Stash / Mel Safe)"] <--> COMMON
    SHOWERS["7. Showers & Lockers"] <--> SLEEP
    COMMON <--> COURT["3. Basketball Court (Marcus's Mural / Hoop)"]
    COMMON <--> WORK["4. Hades' Work Area (Ripperdoc Chair / Terminal / Neuropoz)"]
    HADES_BED["5. Hades' Bedroom"] <--> WORK
    COMMON <--> BRIG["8. The Brig (Holding Cell — Pondsmith)"]
    COURT <--> TUNNEL["9. Secret Tunnel (MAP EXIT B: Kusanagi CT-3X)"]
    BRIG <--> TUNNEL
```

### 3.2 Top-Down Architectural Sketch (Baseline Grid — ~1680×1160)

```text
  NORTH (Sewer / Red Door Inn Side)
  ┌───────────────────┬──────────────────────────┬──────────────────────┐
  │ 1. LAUNDRY FACADE │    6. SLEEPING AREA      │   7. SHOWERS         │
  │  [Vending Exit A] │  [Bunk Beds] [Footlockers│  [Stalls] [Lockers]  │
  │  [Washers] [Term] │   / Weapon Stash]        │                      │
  │                   │  [Locked Safe: MEL]      │                      │
  └────────┬──────────┴───────────┬──────────────┴──────────┬───────────┘
           │ (Hidden Door)        │                         │
  ┌────────┴──────────────────────┴─────────────────────────┴───────────┐
  │                                                                     │
  │         2. COMMON ROOM (Warm Central Hub)         │ 3. BASKETBALL   │
  │  [Kitchen/Fridge]  [TV & Couch]  [Secret Button]  │    COURT        │
  │  [JC's Guitar]     [Shelf of Memories]            │  [Hoop & Ball]  │
  │                                                   │  [Chainlink]    │
  │                                                   │  [Marcus Mural] │
  ├─────────────────────┬─────────────────────────────┼───────┬─────────┘
  │ 5. HADES' BEDROOM   │  4. HADES' WORK AREA        │ 8.    │
  │  [Bed] [Nightstand] │  [Main Terminal] [Neuropoz] │ BRIG  │
  │  [String Lights]    │  [Ripperdoc Chair (JC)]     │ [Jail │
  │                     │  [Ice Box] [BD Wreath]      │  Cell]│
  └─────────────────────┴─────────────────────────────┴───┬───┴─────────┐
                                                          │ 9. SECRET   │
                                                          │   TUNNEL    │
                                                          │ [Kusanagi   │
                                                          │  CT-3X Bike]│
                                                          │ [Cinema     │
                                                          │  Elevator]  │
                                                          │ (MAP EXIT B)│
                                                          └─────────────┘
  SOUTH (Abandoned Cinema Back Exit)
```

### 3.3 Room-by-Room Feature & Lighting Guide

| # | Room | Canon Props (`Hades Bunker.md`) | Visual Mood & Lighting | Primary Gameplay Role |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Laundry Facade** | Hidden Vending Machine entrance, Laundry Machines, Benches, Dataterm | Cool fluorescent buzz (`#38bdf8` / `#e2e8f0`); fake mundane front hiding steel bulkhead | **Map Exit A** (step through to Baystate City Map) + Dataterm burner-log access |
| **2** | **Common Room** | TV, Kitchen Area, Fridge, Secret Button, JC's Guitar, Shelf of Memories | Warm amber tungsten (`#fbbf24`) against concrete bunker walls; visual heart of the base | Main crew hangout, **Shelf of Memories**, TV news broadcasts reflecting Act II chaos |
| **3** | **Basketball Court** | Basketball, Hoop, Crates, Chainlink Fence, **Marcus's Mural**, Chairs | High-ceiling industrial sodium lamps + cyan/magenta paint splashes on mural wall | Marcus's hangout; evolving street-art mural tracking Act II progress |
| **4** | **Hades' Work Area** | Neuropoz Stash, Main Terminal, Ice Box, **Ripperdoc Chair**, Books, Notebook, BD Wreath | Cool cyber-emerald & indigo monitor glow (`#34d399` / `#6366f1`) | **Hades' hub**, **JC's Ripperdoc Chair** (Cyberware upgrades), mission briefing terminal |
| **5** | **Hades' Bedroom** | Bed, Nightstand, String of Lights | Soft violet/warm fairy-light nook (`#c084fc` / `#fde68a`) | Quiet environmental storytelling (readable notes hinting at her private burdens) |
| **6** | **Sleeping Area** | Crew Bunk Beds, Personal Footlockers, **Safe (Containing Mel)** | Dim blue-slate rest lighting (`#64748b` / `#38bdf8`) | **Weapon Stash & Gear Upgrades**, Skye's bunk (empty post-Phase 2), mysterious locked safe |
| **7** | **Showers** | Showers, Locker Room, Bathroom Stalls | Damp tiled cyan overhead strip, subtle steam haze | Atmospheric depth + occasional quiet character beat / mirror interaction |
| **8** | **The Brig** | Heavy Jail Door, Steel Cot | Stark pale fluorescent + red lock status LED (`#ff2a4b`) | Empty in Phases 1–2; holds **Isaac Pondsmith** in late Phase 3 for interrogation & banter |
| **9** | **Secret Tunnel** | **Kusanagi CT-3X** motorcycle, Service Elevator (to abandoned cinema) | Moody magenta tail-light glow & dark concrete tunnel | **Map Exit B** — mount the Kusanagi bike / take elevator to open Baystate City Map |

---

## 4. Interactive Hub Stations & UX

### 4.1 Companion BG3 Topic Hubs (`[E] TALK`)
- Mirrors Episode 8's topic-hub design: interacting with any crew member opens a 2–4 topic dialogue hub with `[NEW]` / `✓` badges.
- **Dynamic Phase Pools:** Every time the player returns to the Bunker after completing a mission or advancing `act2.phase`, affected companions rotate in fresh topics reacting to what just happened (clearing `act2.bunkerHasNewDialogue` once the player checks in with new beats).
- **Skye Brevity Rule:** While Skye is in the Bunker (Phases 1–2), keep their topic pool concise and understated (1–2 quiet topics per phase), honoring `WRITING_GUIDE.md`.

### 4.2 JC's Ripperdoc Chair (`[E] INSTALL CYBERWARE`)
- Located in **Hades' Work Area**.
- **State Logic:**
  - *Before Recruit JC:* Chair is dark/dusty; interacting gives a short flavor line from Hades (*"Old tech from when JC set this place up. Not letting anyone else touch your spine with it."*).
  - *JC Active (`act2.jcInBunker === true`):* Opens a sleek **Ripperdoc Modal** spending `$` Credits across 4 slots (Nervous System, Subdermal Armor, Optics/Smart-Link, Biomonitor).
  - *During Parting of Ways (`act2.jcInBunker === false`):* Chair is empty again; inspecting notes JC packed his surgical tools—creating real mechanical motivation to complete his personal quest!

### 4.3 Crew Footlockers / Weapon Stash (`[E] WEAPON STASH & UPGRADES`)
- Located in the **Sleeping Area**.
- Opens a clean **Armory / Loadout Modal** to:
  - Buy Act II weapons & upgrades using `$` Credits.
  - Top up Stims and inspect current loadout stats.
  - Swap active weapon cosmetics/mods without leaving the Bunker.

### 4.4 Shelf of Memories & Marcus's Mural (`[E] INSPECT`)
- **Shelf of Memories (Common Room):** Visual props spawn onto the shelf as tracks finish. Interacting displays a concise nostalgia gallery of items collected across Acts I & II:
  - *Default (Act I carryover):* Pliskin's dead `140.85` Codec handset (Mitch's memory).
  - *Post-Kuroshita:* Black Triangle security badge / convention lanyard.
  - *Post-Skye Departure:* Skye's spare mixtape / mini-controller left neatly on the shelf.
  - *Post-Club Atlantis:* Helen Leigh Atkins' handwritten thank-you card.
  - *Post-War in Little China:* Torn Weng Feng Tong neon patch beside a pink *Libertaria* matchbook.
  - *Post-The Snake & The Ghost:* Cracked obsidian visor shard from C208.
  - *Post-Jade Finale (Optional):* Unretouched Polaroid & backstage pass from Jade Parker.
- **Marcus's Mural (Basketball Court):** Swaps sprite/canvas overlay across 4 stages (Phase 1 primer outline → Phase 2 Paris memory motifs → Phase 3 Baystate crew silhouettes → Phase 4 finished centerpiece before Point of No Return).

### 4.5 Environmental Hooks (World-Building)
- **Common Room TV:** Plays short 1-node Baystate City news headlines reacting to player actions (e.g., ForeignLegion VP's "sudden death", Senator Ling Po's scandal, HighSec lockdowns, Jade Parker's public confession).
- **Common Room Secret Button:** Quirky CIA-era gag / secret compartment interaction (reveals an old pre-corporate hidden cache or toggles an ambient lighting/shutter Easter egg).
- **Locked Safe (`MEL`) in Sleeping Area:** Sealed biometric safe humming faintly; interacting early only notes it's Hades' private vault (*do not touch*), quietly foreshadowing Act III's Mel/Hades resolution without spoiling it.
- **Map Exits (`Kusanagi CT-3X` / `Laundry Vending Machine` / `Hades' Terminal`):** Interacting opens `BaystateMapUI` immediately via `eventBus.emit('map:open')` so the player can pick their next mission pin.

---

## 5. Phase-by-Phase Bunker State Matrix

| Bunker State | Trigger Condition | Crew Present & Locations | Visual & Mechanical Changes |
| :--- | :--- | :--- | :--- |
| **Phase 1: First Night** | Bunker unlocked at end of Phase 1 | **Hades** (Work Area), **Marcus** (Basketball Court), **Skye** (Sleeping Area), **Houston** (Common Room — guarded after Verge call) | Ripperdoc offline; Brig empty; Marcus begins chalking mural outline; Neuropoz stash highlighted |
| **Phase 2A: First Blood** | Post-Kuroshita Heist (pre-JC) | Same cast; **Hades** studying Black Triangle data at Terminal; **Houston** unusually tense near Laundry Dataterm | Kuroshita badge on Shelf; TV reports ForeignLegion VP assassination |
| **Phase 2B: Doc Is In** | Post-Recruit JC (pre-Skye departure) | **JC** moves into Work Area (Ripperdoc Chair) & leaves guitar in Common Room | **Ripperdoc Chair ONLINE**; JC's guitar prop spawns; Skye looks visibly pale/fatigued |
| **Phase 3A: Empty Bunk** | Post-Skye Virus Transfer (`act2.phase = 3`) | **Skye GONE**; Pliskin carries the virus; **Marcus** mid-mural; **JC** & **Hades** working together | Skye's DJ gear/mixtape left quietly on Shelf & bunk; darker synth ambience |
| **Phase 3B: High Heat** | Post-Executive Heist &/or *Parting of Ways* | **Isaac Pondsmith** locked inside **The Brig**; **JC GONE** during walkout (guitar missing!) | **Ripperdoc Chair OFFLINE** until JC Quest done; Brig red lock active; Pondsmith talkable through bars |
| **Phase 3C: United Front** | Post-JC Rejoins &/or Little China War | **JC BACK** (Ripperdoc + guitar restored); **Princess** visiting Common Room/Work Area alongside Hades | Mural completed; Princess & Hades warm banter; TV covers Ling Po's fall & citywide BCPD alerts |
| **Phase 4: Final Hush** | All 5 Mandatory Tracks Complete | Full surviving crew (**Hades, Marcus, Houston, JC, Princess**) gathered around Common Room / Work Area | Calm-before-the-storm lighting; triggers **Point of No Return** briefing & Olympus/Houston confession |

---

## 6. Scripted In-Bunker Story Milestones

These canon beats happen **inside** the Bunker map (never skipping to an external level):

1. **The Pacemaker Test & Athena Briefing *(End of Phase 1)*:** Hades tests Marcus's resolve with the fake Isaac Pondsmith pacemaker trigger, lays out the immaterial Shroud nature of PROJECT: Athena, and injects Skye with Neuropoz mid-seizure.
2. **Skye's Virus Transfer & Farewell *(Phase 2 → Phase 3 Pivot)*:** JC uses the Ripperdoc Chair to transfer the unstable virus out of Skye and into Pliskin; quiet, unsentimental goodbye fitting Skye's character.
3. **Interrogating Chairman Pondsmith & *Parting of Ways* *(Phase 3, The Brig & Work Area)*:** Immediately upon returning from *The Executive Heist* (Ashcroft Hotel), JC locks Pondsmith into the Brig and confronts Hades over gassing Pondsmith's pregnant wife. Hades weaponizes his father and tells him Mel discarded almost all of his *"weak"* engram; JC briefly grabs her throat with his metal arm before collapsing in horror as her eyes flare **digital red** and she orders everyone out. Recognizing *"all the worst parts of myself"* in her eyes, JC packs his tools & guitar and walks out (taking the Ripperdoc Chair offline). Pondsmith remains talkable in the Brig afterward.
4. **JC's Return & Mutual Clearing of the Air *(Phase 3, Common Room / Work Area)*:** After *JC's Personal Quest*, JC returns humbled as his own man (restoring the Ripperdoc Chair & guitar), and both JC and Hades apologize openly for *Parting of Ways*.
5. **Princess & Hades Reconciliation *(Phase 3, Common Room)*:** Following David Ling Po's defeat, Princess drops by the Bunker and finally buries the hatchet with Hades.
6. **Point of No Return Briefing *(Phase 4 Launch)*:** The full Olympus / High Council / Athena 2.0 reveal and Houston's confession & defection right before the crew rolls out to NanoDigital HQ.

---

## 7. Implementation Checklist (When Building The Bunker)

- [ ] Reconcile room proportions once reference photos (`thebunker.jpg`, `1.jpg`–`8.jpg`) are added to `design/bunker/`.
- [ ] Add `'act2_the_bunker'` to `LevelId` (`src/core/Types.ts`) and `'bunker_ambient'` to `MusicMode` (`src/audio/SoundEngine.ts`).
- [ ] Create `src/levels/bunker/bunkerMapData.ts`, `bunkerRules.ts`, `BunkerController.ts`, and `src/data/dialogues/bunkerDialogues.ts`.
- [ ] Build lightweight modals for **JC's Ripperdoc Chair** and **Weapon Stash / Upgrades** wired into `UIManager.ts` and persisted in `CampaignSaveData`.
- [ ] Wire **Map Exit A (Laundry Vending Machine)** and **Map Exit B (Kusanagi CT-3X)** to `eventBus.emit('map:open')` and sync `pin_the_bunker` in `baystateMapData.ts` to launch `'act2_the_bunker'`.
- [ ] Add Vitest coverage (`tests/BunkerHub.test.ts`) verifying all 9 rooms, phase-state transitions, JC Ripperdoc lock/unlock toggling, and Map ↔ Bunker round-trips.
