# CYBERPUNK: Stagnation — Act II Master Design Bible (Baystate City)

> **Document Scope:** High-level architectural north star for **Act II: Baystate City**.
> Individual missions will be designed and scripted one-by-one when built as playable episodes. This document locks down the **macro player loop**, **4-phase story structure**, **parallel quest dependency graph**, **convergence rules**, **persistent Act II systems**, and **codebase integration model** so every episode fits cleanly into the whole.

---

## 1. Act II Vision & Design Pillars

Act I (*Paris*) is a tightly wound, single-night linear thriller (6:21 PM → midnight). **Act II (*Baystate City*)** opens the game up into a multi-day urban conspiracy campaign across the world's first megacity—modeled structurally on *Cyberpunk 2077*'s parallel quest tracks paired with *Baldur's Gate 3* / *Mass Effect* home-base intimacy:

1. **Linear Tracks, Parallel Choice:** Inside any single quest track, missions unlock linearly (A → B → C). Across tracks, multiple unlocked mission pins sit live on the **Baystate City Tactical Holomap** so the player decides which lead, crew problem, or faction war to push next.
2. **A Living Home Base:** Once unlocked, **The Bunker** in Little China acts as the crew's permanent safehouse—evolving visually and conversationally as allies join, leave, reconcile, or get locked in the Brig. (Full blueprint: [`design/bunker/bunker_hub_design.md`](./bunker/bunker_hub_design.md).)
3. **Semi-Hard Convergence:** All core character and faction arcs (**Main Heist**, **Little China / Princess**, **JC**, **C208 / Pliskin**, and **Shrouded Joy**) converge into **Point of No Return** so Act III (*New York*) inherits the full canon payoff. **Jade Parker's** arc stands as an optional, high-heart side track with an explicit warning before the finale.
4. **Controlled Mystery & Pacing:** Early Act II preserves Houston's secrecy (giving the *player* a Kojima-style dramatic-irony glimpse of his Verge debriefing while Pliskin stays in the dark), holds back the full **Olympus / Athena 2.0** revelation until Point of No Return, and respects established voice rules (`WRITING_GUIDE.md` — lean dialogue, Skye intentionally quiet with `they/them` pronouns, currency strictly `$` Credits).

---

## 2. Core Player Loop (Map ↔ Bunker ↔ Mission)

Act II runs on a **Hybrid Map ↔ Bunker Loop** starting immediately after Episode 8 (*Across the Atlantic*):

```mermaid
flowchart LR
    Ep8["Ep. 08: Across the Atlantic (VTOL)"] --> P1["Phase 1: Linear Arrival & Unlock Bunker"]
    P1 --> Bunker["THE BUNKER (Little China Hub)"]
    Bunker -- "Exit via Kusanagi Bike or Laundry Door" --> Map["BAYSTATE CITY HOLOMAP"]
    Map -- "Click Bunker Pin (NEW DIALOGUE badge)" --> Bunker
    Map -- "Select Unlocked Mission Pin" --> Mission["Playable Act II Mission / Episode"]
    Mission -- "Standard Mission Complete" --> Map
    Mission -- "Scripted Bunker Story Beat" --> Bunker
    Map -- "All Mandatory Tracks Done" --> PONR["Phase 4: Point of No Return (NanoDigital HQ)"]
    PONR --> Act3["ACT III: NEW YORK"]
```

### Hybrid Return Rules
- **Standard Missions → Baystate City Map:** Completing a regular mission opens the Victory Debrief modal, whose primary action returns to the **Baystate City Map**. Newly unlocked mission pins pulse with a `NEW` indicator, and **The Bunker** pin displays a `NEW CREW DIALOGUE` badge whenever companions have fresh post-mission reactions.
- **Scripted Story Beats → The Bunker:** Milestone missions that naturally trigger an in-Bunker scene (unlocking the Bunker, Skye's virus transfer, dragging Isaac Pondsmith into the Brig, JC's fallout with Hades, or the Point of No Return briefing) drop the player straight into **The Bunker** to play out the aftermath before they walk back out to the Map.
- **Leaving The Bunker → Baystate City Map:** Walking out via the **Secret Tunnel (`Kusanagi CT-3X` motorcycle)** or the **Laundry Facade (Vending Machine door)**—or using Hades' Main Terminal—immediately opens the interactive Baystate City Map (`BaystateMapUI`).
- **Level Select Compatibility:** The Main Menu's `LEVEL SELECT` still lists Act II episodes cleanly for direct replay/testing, plus a direct `ENTER THE BUNKER` / `OPEN BAYSTATE MAP` option once Act II is active.

---

## 3. Macro Pacing — The 4 Act II Phases

Act II's story state and Bunker evolution are governed by a single macro phase variable (`act2.phase: 1 | 2 | 3 | 4`), split cleanly at major narrative turning points:

### Phase 1 — Arrival & Finding Hades *(Linear Intro, Pre-Bunker)*
*Goal: Establish Baystate City, introduce Dex, Princess, and Hades, unlock The Bunker + Holomap, and plant Houston's dramatic-irony hook.*
- **Baystate Arrival & Search for Hades** (`east_marina` → `medical_center` / `little_china`): Drop into Massachusetts, make contact with fixer **Dexter DeShawn** (including **Dex's Robot** intro gig) and gang leader **Princess** (establishing her protective, bitter history with ex-partner **Hades** and hinting that NanoDigital's hunt is CEO Mr. Hammerhead's personal pet project).
- **Red Door Inn & Unlocking The Bunker** (`little_china`): Enter Hades' repurposed CIA bunker. Play through Marcus's **pacemaker morality test** (targeting Chairman Isaac Pondsmith—a bluff testing Marcus's resolve), Hades' breakdown of **PROJECT: Athena** as an immaterial Shroud supercomputer, and **Skye's seizure / Neuropoz injection**.
- **Verge Debriefing — Houston Solo Cutaway** (`lexington`): A brief Kojima-style solo POV vignette right after the Bunker opens. Houston receives a cold call (*"A black BMW-McDonnell Douglas AV-7 is inbound..."*) and meets three emotionless P-Class agents led by **Agent Vegas** at a former Maelstrom hideout. They confirm **Epsilon Status**, minimal support, and that *"the Council"* is watching—without ever speaking the name **Olympus**. Pliskin and the crew remain completely unaware.
- **Phase 1 → Phase 2 Unlock:** The **Baystate City Holomap** and **The Bunker** open permanently; Phase 2 parallel quest tracks go live.

### Phase 2 — First Strikes & Building the Crew *(Parallel Tracks Open)*
*Goal: Let the player roam Baystate City across parallel tracks while assembling the heist plan and crew—culminating in Skye's departure.*
- **Main Spine:**
  - **The Kuroshita Heist** (`japantown`): Dex's big gig—steal Vercingetorix's head from ForeignLegion during a convention. Eavesdrop on **Mr. Hammerhead** assassinating ForeignLegion's VP; clash with **C208**, who strangely talks and lets the crew escape while promising to kill them later; uncover the first clue of **Olympus** and the **Black Triangle**.
  - **Recruiting JC** (`medical_center` / `old_boston`): Track down Hades' estranged old friend and ripperdoc **JC**, unlocking the **Ripperdoc Chair** inside The Bunker—and triggering **JC's Phase 2 bombshell** exposing that *"Hades"* is an artificial personality engram Melina overwrote onto herself (full arc in [`design/characters/hades.md`](./characters/hades.md)).
- **Little China Track (Opens alongside Kuroshita):**
  - **Rescue Lin Chi Nan** (`little_china`): First job for Princess against David Ling Po's **Weng Feng Tong**. Princess's lieutenant **Jake** double-crosses the crew to sell Lin Chi back and commits suicide when cornered. Lin Chi gives the lead on **Tani Chow**.
- **Jade Parker Track (Optional — Opens via Incoming Call):**
  - **Petrochem NDA Meeting** (`charter_hill` / `corporate_centre`): Trenton Parker rewards Pliskin & Houston **`$2,000`** for Episode 4's rescue and demands an NDA hiding Jade's augmentations.
  - **Jade's Party** (`charter_hill` / `medical_center`): Princess books **Skye** to DJ Jade Parker's party; the crew reunites with Jade (invited to dinner later) and crosses paths with a mysterious Johnny Silverhand-like figure. *(See Section 4.3 for adaptive Phase 3 fallback if deferred.)*
- **Phase 2 → Phase 3 Mid-Act Pivot (In-Bunker Milestone):**
  - Once Kuroshita Heist and JC's recruitment are complete (and Hades outlines the full 3-step mainframe heist: steal control chips → kidnap Pondsmith → hard-upload), **Skye transfers the virus into Pliskin** (assisted by JC) and **leaves the campaign**. From Phase 3 onward, Pliskin carries the virus directly—triggering his 2070 Hong Kong memory flashes—and Skye's bunk/gear remain quietly empty in The Bunker.

### Phase 3 — Escalation & Reckoning *(Deep Parallel Tracks)*
*Goal: Execute the heist preparations while resolving every companion's personal crisis and the Little China turf war.*
- **Main Heist Track:**
  - **NanoDigital Distribution Centre** (`northside` / `lexington`): Raid NanoDigital's depot alongside JC to steal corporate control chips. Another brush with **C208** triggers **Pliskin's three 2070 Hong Kong flashbacks**.
  - **The Executive Heist** (`suburb_a` / `charter_hill`): Gas the Ashcroft Hotel penthouse to kidnap NanoDigital Chairman **Isaac Pondsmith** and lock him in **The Bunker's Brig**—directly triggering **Parting of Ways** when JC confronts Hades over Pondsmith's pregnant wife and walks out (temporarily disabling the Bunker Ripperdoc Chair!).
  - **Extraction Action** (`medical_center` / `bank_block`): First full clash with **HighSec** and **BCPD** response forces as heat peaks citywide.
- **Little China / Princess Track:**
  - **Trouble in Little China & Storming Club Atlantis** (`little_china`): Hades joins the crew personally (insisting Tani not go to Princess). Discover **Tani Chow** is actually **Helen Leigh Atkins**, kidnapped and biosculpted by State Senator **David Ling Po**. Hades, Princess, JC, and the Renegades briefly unite to storm **Club Atlantis**, rescue Helen, and return her to her parents for **`$50,000`**.
  - **War in Little China** (`little_china`): Final strike eliminating **David Ling Po** and shattering the Weng Feng Tong. Thanks to the crew, **Princess and Hades finally reconcile**.
- **JC Personal Track:**
  - **Ballad of Buck Raver** (`medical_center` / `studio_city`): Returning Helen intersects with **JC vs. Jack Masters** (who sold JC's & SAMURAI's catalog rights to Duncan Hammerhead).
  - **Parting of Ways** *(In-Bunker Event — triggered immediately after The Executive Heist)*: Rattled by Pondsmith's pregnant wife, JC clashes violently with Hades over the Brig, crosses a horrifying physical line with his metal arm, realizes he saw *"all the worst parts of himself"* in her engram, and walks out (temporarily disabling the Bunker Ripperdoc Chair!).
  - **JC's Personal Quest** (`old_boston` / `bcu`): Chasing Johnny Silverhand's old car helps JC shed his father's narcissistic shadow and become his own man; **JC rejoins the crew** for a full mutual apology with Hades (restoring the Ripperdoc Chair — full arc in [`design/characters/jc.md`](./characters/jc.md)).
- **C208 / Pliskin Track:**
  - **Cold Blood** (`old_boston` / `east_marina` — *post-Distribution Centre & Flashback #3*): Pliskin uses his Hong Kong 2070 realization (having uncovered after Flashback #2 that C208 is **Cai Zheng**, the 10-year-old girl killed in the 2070 AV crash—though *how* she survived remains an Act III mystery) to unsettle C208 into an uneasy **temporary ceasefire**.
  - **The Snake and The Ghost** (`east_marina` / `combat_zone` — *post-Little China/Princess arc, pre-JC Personal Quest & Shrouded Joy*): Dark neon rooftop reckoning where C208 dangles Pliskin off the ledge, confronts her fully returning Hong Kong memories, glimpses buried warmth, grasps Hammerhead's scheme, and drops her chilling warning before NanoDigital HQ (full arc & firewall in [`design/characters/c208.md`](./characters/c208.md)).
- **Shrouded Joy Track (Houston & Crew):**
  - **Shrouded Joy Crossover** (`old_boston` / `little_china`): **Joy de Bolle** arrives in Baystate City hunting Houston and pulls **Lana** into her scheme. Forces the crew to fight through distrust and reconcile.
- **Jade Parker Track (Optional Finale):**
  - **Dinner with Jade** (`charter_hill`): Quiet 1-on-1 catch-up away from her father's shadow.
  - **Authentic** (`studio_city` / `medical_center`): Conclusion of Jade's arc—she goes public about her cosmetic augmentations at the cost of her curated career.

### Phase 4 — Point of No Return *(Act II Finale)*
*Goal: Deliver the campaign's seismic conspiracy reveals and launch the crew into Act III as America's Most Wanted.*
- **Point of No Return Briefing** *(In-Bunker Convergence)*:
  - Full lore detonation: **Olympus** (global shadow cabal running **Athena 1.0** for 20 years to maintain societal Stagnation), **Hammerhead vs. the High Council**, and **PROJECT: Athena 2.0** (mental enslavement via the Shroud + global nanomachine network).
  - **Houston confesses** his Olympus ties from day one—and **betrays Olympus** to stand with the crew.
- **Assault on NanoDigital HQ** (`corporate_centre`):
  - Full-scale assault on the golden octagonal citadel.
  - **JC is killed**; **Hades is kidnapped**; **C208 betrays Hammerhead**; **Marcus kills Mr. Hammerhead**; the **Athena AI breaks free**.
  - **Air-Rich** swoops in for a desperate rooftop extraction as the Renegades become **America's Most Wanted** → transitions cleanly into **Act III: New York**.

---

## 4. Quest Track Dependency Graph (DAG)

### 4.1 High-Level Dependency Flowchart

```mermaid
flowchart TD
    %% PHASE 1
    P1_ARR["P1: Arrival & Dex's Robot"] --> P1_HAD["P1: Princess & Finding Hades"]
    P1_HAD --> P1_BNK["P1: Red Door Inn / Unlock Bunker"]
    P1_BNK --> P1_VRG["P1: Verge Debriefing (Houston Cutaway)"]

    %% PHASE 2 PARALLEL TRACKS
    P1_VRG --> M_KUR["MAIN: The Kuroshita Heist"]
    P1_VRG --> LC_LIN["LITTLE CHINA: Rescue Lin Chi Nan"]
    P1_VRG --> JP_NDA["JADE (OPT): Trenton Parker NDA"]

    M_KUR --> M_JC["MAIN: Recruit JC"]
    JP_NDA --> JP_DJ["JADE (OPT): Jade's Party"]

    %% MID-ACT PIVOT
    M_JC --> PIVOT["PHASE 2->3 PIVOT: Skye Virus Transfer & Departure"]

    %% PHASE 3 PARALLEL TRACKS
    PIVOT --> M_CHIP["MAIN: NanoDigital Distribution Centre"]
    M_CHIP --> M_POND["MAIN: The Executive Heist (Pondsmith)"]
    M_POND --> M_EXT["MAIN: Extraction Action (HighSec/BCPD)"]

    LC_LIN --> LC_ATL["LITTLE CHINA: Tani Chow & Club Atlantis"]
    PIVOT -. "Hades & JC ready" .-> LC_ATL
    LC_ATL --> LC_WAR["LITTLE CHINA: War in Little China (Ling Po)"]

    LC_ATL --> JC_BUCK["JC: Ballad of Buck Raver"]
    M_POND --> JC_PART["JC: Parting of Ways (Bunker — Post-Executive Heist)"]
    JC_BUCK -. "Ego pressure" .-> JC_PART
    JC_PART --> JC_ARC["JC: Personal Quest (JC Rejoins)"]

    M_CHIP --> C2_COLD["C208: Cold Blood (Post-Flashback 3 Ceasefire)"]
    C2_COLD --> C2_GHOST["C208: The Snake & The Ghost (Rooftop — Post-Little China)"]
    LC_WAR -. "Pacing anchor" .-> C2_GHOST

    PIVOT --> SJ_JOY["SHROUDED JOY: Joy de Bolle & Lana"]

    JP_DJ --> JP_DIN["JADE (OPT): Dinner with Jade"]
    JP_DIN --> JP_END["JADE (OPT): Going Public"]

    %% CONVERGENCE -> PHASE 4
    M_EXT --> PONR["PHASE 4: POINT OF NO RETURN (Bunker Briefing -> NanoDigital HQ)"]
    LC_WAR --> PONR
    JC_ARC --> PONR
    C2_GHOST --> PONR
    SJ_JOY --> PONR
    JP_END -. "Optional (Warning if unfinished)" .-> PONR
```

### 4.2 Abstract Mission Track Registry

> Note: Working titles and districts below are high-level anchors for the Map and State system; exact episode groupings (e.g., whether two short adjacent beats share one episode or split into two) will be decided when each mission is planned individually.

| Track | Phase | Working Mission / Milestone | Primary District (`baystateMapData.ts`) | Prerequisites | Post-Mission Return | Required for Finale? | Key Unlock / State Change |
| :--- | :---: | :--- | :--- | :--- | :--- | :---: | :--- |
| **Intro** | 1 | Arrival & Dex's Robot | `east_marina` / `medical_center` | `ep8.completed` | Map / Seamless | Yes | Introduces Dex; opens Princess lead |
| **Intro** | 1 | Meeting Princess & Hades | `little_china` | Dex's Robot | Bunker | Yes | Unlocks **The Bunker** + **Holomap** |
| **Intro** | 1 | Verge Debriefing *(Cutaway)* | `lexington` | Bunker unlocked | Bunker | Yes | Dramatic-irony Houston/Vegas scene |
| **Main** | 2 | The Kuroshita Heist | `japantown` | Phase 2 open | Map | Yes | Hammerhead/Enora reveal; Black Triangle |
| **Main** | 2 | Recruit JC | `medical_center` | Kuroshita Heist | Bunker | Yes | Unlocks **JC Ripperdoc Chair** |
| **Pivot** | 2→3 | Skye Virus Transfer *(Bunker)* | `little_china` *(Bunker)* | Recruit JC | Bunker | Yes | Pliskin carries virus; **Skye leaves**; `phase = 3` |
| **Main** | 3 | Distribution Centre (Chips) | `northside` | Phase 3 open | Map | Yes | Control chips; Pliskin 2070 flashbacks; opens C208 track |
| **Main** | 3 | The Executive Heist | `suburb_a` | Distribution Centre | Bunker | Yes | **Isaac Pondsmith** in Brig → triggers **Parting of Ways** (JC walks out!) |
| **Main** | 3 | Extraction Action | `bank_block` / `medical_center` | Executive Heist | Map | Yes | HighSec/BCPD breach; Main track finale-ready |
| **Little China** | 2 | Rescue Lin Chi Nan | `little_china` | Phase 2 open | Map | Yes | Jake betrayal; unlocks Tani Chow lead |
| **Little China** | 3 | Tani Chow & Club Atlantis | `little_china` | Lin Chi Nan + Phase 3 | Bunker | Yes | Rescues Helen Atkins (`$50,000`); opens JC Buck Raver |
| **Little China** | 3 | War in Little China | `little_china` | Club Atlantis | Bunker | Yes | Kills David Ling Po; **Princess & Hades reconcile** |
| **JC** | 3 | Ballad of Buck Raver | `medical_center` | Club Atlantis | Bunker | Yes | JC vs Jack Masters (SAMURAI/music sold to Hammerhead) |
| **JC** | 3 | JC's Personal Quest | `old_boston` / `bcu` | Parting of Ways *(post-Executive Heist)* | Bunker | Yes | JC sheds Silverhand shadow & **rejoins** (mutual apology; Ripperdoc back) |
| **C208** | 3 | Cold Blood | `old_boston` | Distribution Centre + Flashback #3 | Map | Yes | Pliskin unsettles C208 with Hong Kong 2070 → uneasy **ceasefire** |
| **C208** | 3 | The Snake & The Ghost | `east_marina` / `combat_zone` | Cold Blood + War in Little China | Map | Yes | Rooftop memory reckoning; C208 warning (still haunting/menacing; *Singularity* held for Act III) |
| **Houston** | 3 | Shrouded Joy Crossover | `old_boston` | Phase 3 open | Bunker | Yes | Joy de Bolle & Lana; crew reconciles |
| **Jade (Opt)** | 2 | Trenton Parker NDA | `charter_hill` | Phase 2 open | Map | **Optional** | `$2,000` reward; unlocks Jade's Party |
| **Jade (Opt)** | 2/3 | Jade's Party | `charter_hill` | Trenton Parker NDA | Map | **Optional** | Skye DJs (P2) or Princess guest pass (P3) |
| **Jade (Opt)** | 3 | Dinner with Jade | `charter_hill` | Jade's Party + Phase 3 | Map | **Optional** | 1-on-1 personal catch-up |
| **Jade (Opt)** | 3 | Authentic (Jade Finale) | `studio_city` | Dinner with Jade | Map | **Optional** | Jade goes public; closes Jade arc |
| **Finale** | 4 | Point of No Return & NanoDigital HQ | `corporate_centre` | All 5 Mandatory Tracks | Act III | Finale | Olympus/Athena 2.0 reveal; Act II climax |

### 4.3 Edge-Case & Convergence Rules
1. **Semi-Hard Convergence Gate:** The `POINT OF NO RETURN` pin appears at Corporate Centre (`corporate_centre`) only once all **5 mandatory tracks** (Main Heist, Little China, JC, C208, Shrouded Joy) are flagged complete.
2. **Optional Jade Parker Warning:** If the player clicks `POINT OF NO RETURN` while Jade Parker's optional track is incomplete, a Cyberpunk 2077-style confirmation modal appears: *"Crossing into NanoDigital HQ locks out remaining Baystate City leads (Jade Parker's arc is still open). Proceed?"*
3. **Adaptive Jade's Party Fallback (Skye Departure Safety):**
   - If the player launches **Jade's Party** during **Phase 2**, Skye is still in the party and DJs the event as written in canon.
   - If the player advances into **Phase 3** (Skye departs) before playing **Jade's Party**, the mission automatically swaps to an adaptive hook where **Princess** gets the crew in on VIP guest passes—keeping Jade's optional track 100% completable without soft-locking.

---

## 5. Persistent Act II Systems

Act II introduces four cohesive RPG/hub systems designed to slot cleanly into the existing TypeScript + Phaser 3 architecture without rewriting Act I's crisp combat core.

### 5.1 JC's Ripperdoc Chair (Cyberware Upgrades)
- **Location:** Hades' Work Area in The Bunker (unlocked after *Recruit JC*).
- **Narrative-Driven Availability:** Temporarily offline during *Parting of Ways* when JC walks out after his argument with Hades—making his absence tangibly felt until you complete his personal questline and bring him home!
- **Design Model (4 Cyberware Slots, 2–3 Tiers Each, Bought with `$` Credits):**
  - **Nervous System** *(Mobility/Reflex)*: e.g., shorter Dash cooldown, brief *Synaptic Accelerator* slow-mo window on dodge/heave-dash.
  - **Subdermal Armor** *(Survivability)*: `+Max HP` plating, reduced incoming burst damage (meaningful against Act II's lethal HighSec/BCPD firefights).
  - **Optics / Smart-Link** *(Offense)*: faster reload speed, tighter weapon spread, or weak-point crit bonus.
  - **Immune / Biomonitor** *(Utility)*: higher max Stim capacity, faster Stim cooldown, or auto-stabilize buffer once per combat encounter.
- **Persistence:** Stored in `CampaignSaveData.player.cyberware: string[]` so perks carry cleanly from Act II into Act III.

### 5.2 Weapon Stash & Black Market Economy
- **Purpose:** Give Act II's major payouts (`$2,000` Trenton Parker NDA, `$50,000` Atkins rescue reward, black-market loot) real tactical weight.
- **Location:** Sleeping Area footlockers / gear rack in The Bunker (plus select district vendors during missions, e.g., Hong Kong Market).
- **Capabilities:**
  - Unlock and equip Act II-tier weapons or weapon tuning upgrades (damage, mag capacity, silencer/stability tuning) on top of Act I's existing 6-slot arsenal.
  - Restock Stims and ammo between missions.
  - Track unlocked weapons & upgrades in `CampaignSaveData.player`.

### 5.3 Evolving Bunker & Shelf of Memories
- The Bunker reflects the crew's journey visually across all 4 phases:
  - **Marcus's Mural** in the Basketball Court expands across Phases 1 → 4.
  - **Shelf of Memories** in the Common Room accumulates interactive keepsakes from completed tracks (Vercingetorix's recovered tag/Kuroshita keycard, Jade's VIP wristband/album, Club Atlantis flyer, Helen Atkins' thank-you note, C208's cracked visor shard, Mitch's silent `140.85` transceiver).
  - **Living Occupancy:** Skye's DJ controller stays behind quietly after Phase 2; JC's guitar appears when he moves in; Isaac Pondsmith sits detained inside **The Brig** after *The Executive Heist*; Princess visits the Common Room once she and Hades reconcile.
- Full room-by-room specification lives in [`design/bunker/bunker_hub_design.md`](./bunker/bunker_hub_design.md).

### 5.4 Incoming Calls & Burner Text Log
- **Feel:** Lightweight Cyberpunk 2077-style HUD notification toast + readable archive tab inside the **Dossier (`[TAB]`)** or Bunker **Dataterm**.
- **Function:**
  - When a mission completes and satisfies a new prerequisite, the relevant fixer/ally (**Dex**, **Princess**, **Trenton Parker**, **Jade**, **Hades**, **JC**, or an encrypted **Verge** chime) sends a short voice-authentic ping announcing the new lead and unlocking its Map Pin.
  - Provides between-mission character texture (e.g., Jade checking in, Princess trash-talking Ling Po, Marcus sending mural sketches) without forcing heavy cutscenes.

---

## 6. Continuity, Party & Canon Guardrails

| Character | Act II Arc Trajectory | Mechanical / Narrative Rule |
| :--- | :--- | :--- |
| **Pliskin** | Inherits the virus from Skye at Phase 2→3; recovers 2070 Hong Kong flashbacks; bonds with C208 | Remains player avatar (except brief Houston POV cutaway in Phase 1). |
| **Marcus** | Tested by Hades' pacemaker bluff; evolves from street rebel to killing Hammerhead | Mural progresses across Phases 1–4; retains Ep. 8 `act2.marcusOutlook` flavor. |
| **Houston** | Quietly reports to Agent Vegas (Phase 1 cutaway); confronted in Shrouded Joy; betrays Olympus at Finale | Keep Olympus secret from Pliskin until Phase 4; honor `act2.houstonVtolRapport`. |
| **Skye** | Active in Phases 1–2 (Neuropoz seizure, DJs Jade's party); transfers virus to Pliskin & leaves at Phase 2→3 | Strictly `they/them` pronouns; intentionally quiet & low line count (`WRITING_GUIDE.md`). |
| **Hades** | Bitter ex of Princess; leads the Athena heist; JC exposes her Mel-engram origin in Phase 2; joins field op for Tani Chow + equips Monowire; kidnapped at NanoDigital HQ | Always sharp/acerbic on the surface even as BFFs; keeps `Safe (Containing Mel)` locked until Act III ([`design/characters/hades.md`](./characters/hades.md)). |
| **JC** | Recruited in Phase 2; clashes with Jack Masters; explodes & walks out after *The Executive Heist* (Pondsmith's pregnant wife); sheds Johnny's shadow & reconciles openly; dies as *JC* at NanoDigital HQ | Controls Ripperdoc Chair availability (brief/transactional UX; offline during walkout); primary emotional mirror to Marcus ([`design/characters/jc.md`](./characters/jc.md)). |
| **Princess** | Gatekeeps Hades early; wages war on Ling Po; reconciles with Hades in Phase 3 | Sharp, flashy, fiercely protective of her girls; runs *Libertaria* in Hong Kong Market. |
| **C208** | Kuroshita skirmish → Distribution Centre → *Cold Blood* ceasefire (post-Flashback #3) → *The Snake & The Ghost* rooftop reckoning → steps aside / betrays Hammerhead at NanoDigital HQ | UI nameplate stays `C208` & tone strictly haunting/menacing all Act II; Pliskin-focused; *PROJECT: Singularity*, Zheng IO, and awkward Cai quirks sealed for Act III ([`design/characters/c208.md`](./characters/c208.md)). |

**Canon Rules (Non-Negotiable):**
- **Currency:** Credits (`$`) everywhere user-facing.
- **Voice:** Follow [`WRITING_GUIDE.md`](../WRITING_GUIDE.md) — grounded 2083 Kojima-noir + tabletop banter, zero purple AI prose, curly quotes `“...”` for spoken dialogue.
- **No Early Act III Spoilers:** Never leak *Statue of Liberty Core*, *White Rabbit*, *President Myers / Ghost Squad*, *Major Mira Killian*, or the *Red/Blue/Purple Pill* choice during Act II.

---

## 7. Codebase Integration Architecture

When building Act II episodes and systems, extend the existing engine cleanly rather than inventing parallel frameworks:

1. **Campaign Flags (`src/core/CampaignState.ts`):**
   - Namespace all Act II progression flags under `act2.*`:
     - `act2.phase` (`1 | 2 | 3 | 4`)
     - `act2.bunkerUnlocked` (`boolean`)
     - `act2.bunkerHasNewDialogue` (`boolean`)
     - `act2.jcInBunker` (`boolean` — `true` after Recruit JC, `false` during Parting of Ways, `true` after JC Quest)
     - `act2.pondsmithInBrig` (`boolean`)
     - `act2.skyeDeparted` (`boolean`)
     - `act2.princessReconciled` (`boolean`)
     - Per-mission completion flags: `act2.done.<mission_id>` (`boolean`)
     - Unread burner messages: `act2.messages.seen.<msg_id>` (`boolean`)
   - Extend `PlayerStateData` in `src/core/Types.ts` with optional backwards-compatible `cyberware?: string[]` and `weaponUpgrades?: Record<string, number>` (defaulting cleanly for old saves in `SaveManager.ts`).
2. **Dynamic Map Pins (`src/data/baystateMapData.ts` & `src/ui/BaystateMapUI.ts`):**
   - Replace the current preview/single-pin stub in `getActiveBaystatePins(state)` with a **declarative Pin Registry** evaluating each pin's `requiredFlags`, `hideWhenFlag`, and `phase` against `CampaignStateReader`.
   - Support multiple simultaneous `main_mission` (cyan), `side_gig` (amber/magenta for optional Jade Parker), and `bunker` (emerald, with `hasNewDialogue` pulse) pins on the Holomap.
   - Add a `Point of No Return` confirmation modal hook inside `BaystateMapUI.ts` before emitting `map:travel` for `act2_nanodigital_hq` when Jade's optional track is unfinished.
3. **The Bunker as a Reusable `LevelController` (`src/levels/bunker/`):**
   - Register `'act2_the_bunker'` as a special non-combat hub `LevelId` (excluded from linear chapter numbering, accessible from the Baystate Map and Level Select once unlocked) reusing the exact BG3-camp pattern proven in `AtlanticCrossingController.ts`.
4. **Episode-by-Episode Expansion (`src/data/campaign.ts`):**
   - Replace the 3 placeholder Act II `coming_soon` stubs incrementally as each real Act II mission is designed and built, keeping tests and Level Select clean at every milestone.
