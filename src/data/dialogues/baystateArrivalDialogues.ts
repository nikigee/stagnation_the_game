import type { CampaignStateReader, DialogueChoice, DialogueNode } from '@/core/Types';
import {
  hasCheckedGang,
  isPrincessConsensusReady,
  type BaystateGangId,
} from '@/levels/baystateArrival/baystateArrivalRules';

export interface BaystateArrivalCallbacks {
  onRamenIntroDone: () => void;
  onDexLeadUnlocked: () => void;
  onStartMaelstromFight: () => void;
  onGangChecked: (gang: BaystateGangId) => void;
  onReturnToDatatermHub: () => void;
  onPrincessLeadUnlocked: () => void;
  onOpenBaystateMap: () => void;
}

// =========================================================================
// OPENING SCENE — SU-SU RAMEN (BAYSTATE TOUCHDOWN -> CALL RICH -> CALL DEX)
// Follows examples/startofact2_plan.md cleanly!
// =========================================================================

export function buildBaystateRamenOpeningDialogue(
  cb: BaystateArrivalCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'NARRATOR',
      portrait: 'system',
      mode: 'narration',
      freq: 'BAYSTATE CITY // 4:40 AM',
      text: 'Warm steam curls out from beneath the awning of a cramped waterfront ramen stall while sour rain hammers the neon boulevard. Beyond the overpass, five-story holograms bleed cyan and crimson across wet concrete—a world away from stagnant Paris.',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '*(Marcus pokes listlessly at a bowl of synth-udon, staring up at the towering Skyway.)* “Jesus... Paris felt like a museum compared to this. Whole sky’s an ad. And we’re supposed to find *one* netrunner in all of this?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Two problems. One: we have zero leads on ‘Hades’. Two: we’re bleeding credits just sitting at this counter. If we don’t pick up local work soon, we won’t have enough to stay off the street—let alone buy information.”',
    },
    {
      speaker: 'SKYE',
      portrait: 'skye',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Local gangs might know where she hides.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Wait. Let me try Rich first—might know somebody plugged into this city.”',
    },
    // Pliskin phones up Air-Rich from the ramen counter
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'codec',
      freq: 'ENCRYPTED LINE // AIR-RICH',
      sfx: 'phone_ring',
      text: '*(Turbine whine hums faintly on the other end as Rich’s VTOL climbs north out of East Marina.)* “Miss me already, Pliskin? Barely cleared the coastline.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Need work. And a lead on a local netrunner. Know anyone in Baystate?”',
    },
    {
      speaker: 'RICH [PILOT]',
      portrait: 'rich',
      mode: 'codec',
      freq: 'ENCRYPTED LINE // AIR-RICH',
      text: '“Not a Baystate native myself—I just drop cargo and haul ass before air-traffic starts asking questions. Tell you what, though. I *do* know a fixer who just got back into town. Heavy hitter. Name’s Dexter DeShawn. Sending his line over—if anybody’s got work and street ears, it’s him.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Appreciate it, Rich. Keep your transponder cold.”',
    },
    // Pliskin dials Dexter DeShawn immediately
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'codec',
      freq: 'FIXER // BAYSTATE NET',
      sfx: 'codec',
      text: '*(Two rings, then a smooth, booming voice cuts through the static.)* “Well, well—if it ain’t the ghosts of Paris. Air-Rich said y’all might be ringing my bell.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“You know us?”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'codec',
      freq: 'FIXER // BAYSTATE NET',
      text: '“Word from *La Pitt* travels mighty fast across my lines, Mr. Pliskin—especially when a crew drops Bituitus and walks out of Paris breathing. Me? Just staging a hell of a comeback in this fine city. Heard you’re hunting a netrunner goes by ‘Hades’?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Know where she is?”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'codec',
      freq: 'FIXER // BAYSTATE NET',
      text: '“Not off the top of my head—girl keeps her footprints clean. Tell you what, though: I’ll put some feelers out for ya. In the meantime, y’all need work and I got a job. Gang violence, crazies on the street, no jobs worth a damn—I give you jobs, you give me bodies, we rise above all that smog.”',
    },
    {
      speaker: 'DEXTER DESHAWN',
      portrait: 'dex',
      mode: 'codec',
      freq: 'FIXER // BAYSTATE NET',
      text: '“Simple hardware pickup up in **Northside District**. Need you to steal a Flathead-model robot from a gang called **Maelstrom**. Technically I already paid ’em for it—allegedly—only the borg freaks decided they’d rather keep both my credits and my bot. Dropping the coordinates on your map.”',
      choices: [
        {
          label: '“Send the pin. We’ll look it over.”',
          badge: 'PRAGMATIC',
          next: [
            {
              speaker: 'DEXTER DESHAWN',
              portrait: 'dex',
              mode: 'codec',
              freq: 'FIXER // BAYSTATE NET',
              text: '“Music to my ears, Mr. Pliskin. Get me that Flathead and I’ll keep my ears open for your netrunner. Coordinates are live.”',
            },
          ],
        },
        {
          label: '“‘Allegedly’ paid for it?”',
          badge: 'SKEPTICAL',
          next: [
            {
              speaker: 'DEXTER DESHAWN',
              portrait: 'dex',
              mode: 'codec',
              freq: 'FIXER // BAYSTATE NET',
              text: '“Heh—semantics, my friend. Maelstrom don’t honor receipts anyway. Coordinates are live on your map whenever you’re ready to make some real credits.”',
            },
          ],
        },
      ],
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      onEnter: () => cb.onDexLeadUnlocked(),
      text: '*(Marcus leans back on his stool as the line clicks dead.)* “Smooth talker. Dunno if I want all our eggs in some fixer’s basket, though—especially one sending us straight into a borg nest.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Skye’s got a point—maybe we check up on the local gangs ourselves, too. See who actually runs these districts, who’s hiring, and who might know Hades.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Fair enough. Public Dataterm’s east down the boulevard. Let’s pull the local gang index before we commit to Dex’s job.”',
      onDone: () => cb.onRamenIntroDone(),
    },
  ];
}

// =========================================================================
// OPTIONAL STREET IMMERSION NPCS
// =========================================================================

export function buildNoodleVendorDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'NOODLE VENDOR',
      portrait: 'street_vendor',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Another bowl of synth-udon, or you just warming my stools? BCPD sweep rolled past five minutes ago and I’m not eating another loitering fine.”',
    },
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“Just heading down to the public Dataterm.”',
    },
    {
      speaker: 'NOODLE VENDOR',
      portrait: 'street_vendor',
      mode: 'npc',
      freq: 'SU-SU RAMEN',
      text: '“East end of the strip, past the Skyway pylons. Watch yourself over there—heard a pack of Maelstrom freaks pulled a courier van into the plaza and started tearing it open.”',
    },
  ];
}

export function buildStreetRunnerDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'STREET RUNNER',
      portrait: 'street_runner',
      mode: 'npc',
      freq: 'SOUTH CONCOURSE',
      text: '*(A hooded kid yanks a frayed interface cable from an alley box and eyes your coats.)* “Out-of-towners? Fresh off the docks? You’re glowing like tourists.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'SOUTH CONCOURSE',
      text: '“Looking for a netrunner. Goes by ‘Hades’.”',
    },
    {
      speaker: 'STREET RUNNER',
      portrait: 'street_runner',
      mode: 'npc',
      freq: 'SOUTH CONCOURSE',
      text: '*(The runner freezes, jams the cable into their pocket, and takes two fast steps back.)* “Never heard the name. Don’t say it on this block unless you want corporate sweepers or the Tong asking questions. We’re done.”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'SOUTH CONCOURSE',
      text: '“Cold-asking on the street won’t get us anywhere. Head for the Dataterm.”',
    },
  ];
}

// =========================================================================
// MAELSTROM AMBUSH AT DATATERM PLAZA
// =========================================================================

export function buildMaelstromAmbushDialogue(
  cb: BaystateArrivalCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MAELSTROM BORG',
      portrait: 'maelstrom_gang',
      mode: 'alert',
      freq: 'DATATERM PLAZA',
      sfx: 'alarm',
      text: '*(Four chrome-mangled figures pivot away from a pried-open courier van right beside the Dataterm, clusters of glowing red optics snapping onto you in unison.)* “Fresh meat off the pier! Look at the coats—barely even chromed right!”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '“Guess that’s the Maelstrom Dex was talking about. Weapons up.”',
      onDone: () => cb.onStartMaelstromFight(),
    },
  ];
}

export function buildPostMaelstromDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '*(Marcus stares down at a twitching red multi-optic visor lying in a neon puddle.)* “The hell was *wrong* with their faces...? And Dex wants us walking into their turf in Northside?”',
    },
    {
      speaker: 'HOUSTON',
      portrait: 'houston',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '“Maelstrom. Half of them are one bad implant away from cyberpsychosis.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '“Welcome to America. Dataterm’s clear—let’s see if any gang in this city is actually sane.”',
    },
  ];
}

// =========================================================================
// PUBLIC BAYSTATE DATATERM — 5-GANG DIRECTORY HUB
// =========================================================================

export function buildDatatermHubDialogue(
  state: CampaignStateReader,
  cb: BaystateArrivalCallbacks,
): DialogueNode[] {
  const ready = isPrincessConsensusReady(state);

  const badgeFor = (gang: BaystateGangId, base: string) =>
    hasCheckedGang(state, gang) ? `${base} ✓` : base;

  const choices: DialogueChoice[] = [
    {
      label: '[DIR 01] MAELSTROM — Northside Borg Fanatics',
      badge: badgeFor('maelstrom', 'GANG'),
      next: [
        {
          speaker: 'BAYSTATE DATATERM',
          portrait: 'system',
          mode: 'codec',
          freq: 'NET // STREET INDEX',
          sfx: 'holo_beep',
          text: 'MAELSTROM // THREAT: EXTREME. Hyper-augmented cyber-fanatics entrenched in Northside District. Known for stripping faces for red multi-optic arrays, hijacking corp hardware, and rampant cyberpsychosis.',
          onEnter: () => cb.onGangChecked('maelstrom'),
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Yeah, just met ’em. Definitely not asking them for directions.”',
          onDone: () => cb.onReturnToDatatermHub(),
        },
      ],
    },
    {
      label: '[DIR 02] THE BOZOS — Biosculpted Terror Clowns',
      badge: badgeFor('bozos', 'GANG'),
      next: [
        {
          speaker: 'BAYSTATE DATATERM',
          portrait: 'system',
          mode: 'codec',
          freq: 'NET // STREET INDEX',
          sfx: 'holo_beep',
          text: 'THE BOZOS // THREAT: UNPREDICTABLE. Surgically biosculpted clown gang haunting transit corridors and outer blocks. Known for lethal “pranks,” acid traps, and psychotic street ambushes.',
          onEnter: () => cb.onGangChecked('bozos'),
        },
        {
          speaker: 'PLISKIN',
          portrait: 'pliskin',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Clowns.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Lethal ones. Moving on.”',
          onDone: () => cb.onReturnToDatatermHub(),
        },
      ],
    },
    {
      label: '[DIR 03] TYGER CLAWS — Japantown Syndicate',
      badge: badgeFor('tyger_claws', 'GANG'),
      next: [
        {
          speaker: 'BAYSTATE DATATERM',
          portrait: 'system',
          mode: 'codec',
          freq: 'NET // STREET INDEX',
          sfx: 'holo_beep',
          text: 'TYGER CLAWS // THREAT: HIGH. Tightly disciplined syndicate controlling Japantown’s clubs, protection rackets, and neon bike crews. Heavily armed and openly hostile to unvetted outsiders.',
          onEnter: () => cb.onGangChecked('tyger_claws'),
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Insular and territorial. Walking into Japantown cold gets us shot before we finish a sentence.”',
          onDone: () => cb.onReturnToDatatermHub(),
        },
      ],
    },
    {
      label: '[DIR 04] WENG FANG TONG — Little China Cartel',
      badge: badgeFor('weng_fang_tong', 'GANG'),
      next: [
        {
          speaker: 'BAYSTATE DATATERM',
          portrait: 'system',
          mode: 'codec',
          freq: 'NET // STREET INDEX',
          sfx: 'holo_beep',
          text: 'WENG FANG TONG // THREAT: HIGH. Entrenched organized crime cartel dominating Little China’s gambling dens, loan-sharking rings, and coercive trafficking joints.',
          onEnter: () => cb.onGangChecked('weng_fang_tong'),
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Hmpf. Same trafficking scum, different neon sign. Not touching ’em.”',
          onDone: () => cb.onReturnToDatatermHub(),
        },
      ],
    },
    {
      label: '[DIR 05] PRINCESS’S GANG — Citywide Sex-Work Syndicate',
      badge: badgeFor('princess', 'GANG'),
      next: [
        {
          speaker: 'BAYSTATE DATATERM',
          portrait: 'system',
          mode: 'codec',
          freq: 'NET // STREET INDEX',
          sfx: 'holo_beep',
          text: 'PRINCESS’S GANG // STATUS: RISING POWER. Led by street boss “Princess.” Runs and protects Baystate City’s sex industry, fiercely anti-corporate, and keeps strict rules on its turf.',
          onEnter: () => cb.onGangChecked('princess'),
        },
        {
          speaker: 'MARCUS',
          portrait: 'marcus',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Wait... a gang that actually protects its people and hates corps? Only ones on this whole terminal who don’t sound completely out of their minds.”',
        },
        {
          speaker: 'HOUSTON',
          portrait: 'houston',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Still a major syndicate—don’t get naive. But Princess runs the sex industry across Baystate. If we want an introduction without kicking down a door, we hit **Medical Center** and interview some of the local Joytoys.”',
        },
        {
          speaker: 'SKYE',
          portrait: 'skye',
          mode: 'npc',
          freq: 'DATATERM PLAZA',
          text: '“Better than walking in blind.”',
          onDone: () => cb.onReturnToDatatermHub(),
        },
      ],
    },
    {
      label: ready
        ? '[LOG OUT] Lock in Medical Center Joytoys lead & pull up the Baystate Map.'
        : '[LOG OUT] Step back from the Dataterm.',
      badge: ready ? 'MAP READY' : 'EXIT',
      onSelect: () => {
        if (ready) {
          cb.onPrincessLeadUnlocked();
        }
      },
    },
  ];

  const promptText = ready
    ? 'BAYSTATE CITY PUBLIC NET-LINK // 5 GANG DOSSIERS INDEXED. Princess’s Gang stands out as the only halfway-reasonable outfit—browse remaining files or log out to pull up the city map.'
    : 'BAYSTATE CITY PUBLIC NET-LINK // STREET FACTION DIRECTORY. Review local gangs to see who isn’t completely insane—check Princess’s Gang alongside at least two others.';

  return [
    {
      speaker: 'BAYSTATE DATATERM',
      portrait: 'system',
      mode: 'codec',
      freq: 'PUBLIC NET-LINK',
      text: promptText,
      choices,
    },
  ];
}

// =========================================================================
// POST-DATATERM WRAP-UP -> LAUNCH LIVE 2-PIN BAYSTATE CITY HOLOMAP
// =========================================================================

export function buildLaunchBaystateMapDialogue(
  cb: BaystateArrivalCallbacks,
): DialogueNode[] {
  return [
    {
      speaker: 'MARCUS',
      portrait: 'marcus',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '“Alright. Two real plays on the board now: steal Dex’s Flathead bot off Maelstrom up in **Northside**, or head into **Medical Center** and talk to some Joytoys to get an in with **Princess**.”',
    },
    {
      speaker: 'PLISKIN',
      portrait: 'pliskin',
      mode: 'npc',
      freq: 'DATATERM PLAZA',
      text: '“Pull up the city map. Let’s see what we’re looking at.”',
      onDone: () => cb.onOpenBaystateMap(),
    },
  ];
}

export function buildBaystateCodecHotkeyDialogue(): DialogueNode[] {
  return [
    {
      speaker: 'CODEC 140.85 // NO CARRIER',
      portrait: 'system',
      mode: 'alert',
      freq: '140.85 // STATIC',
      sfx: 'codec_static',
      text: 'Dry static hisses on frequency 140.85. Mitch isn’t on the line—and Hades hasn’t given you a direct channel yet.',
    },
  ];
}
