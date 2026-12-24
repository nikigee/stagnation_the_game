import type { EvidenceItem, LoreEntry } from '@/core/Types';

export const EVIDENCE_LIST: EvidenceItem[] = [
  // ================= EP. 1 — THE GRIZZLY GROTTO =================
  {
    id: 'grotto_cctv',
    levelId: 'act1_halo_grotto',
    order: 1,
    shortTitle: 'Bar CCTV — Bridge Surveillance',
    title: '1. Owner’s Office CCTV — Hooded Figures on the Bridge',
    detail:
      'Grainy monochrome footage from the Grizzly Grotto’s exterior cameras: unmarked vans idling across the bridge and masked ENS spotters watching the entrance through the rain.',
    loreUnlocks: ['grizzly_grotto'],
  },
  {
    id: 'grotto_techscanner',
    levelId: 'act1_halo_grotto',
    order: 2,
    shortTitle: 'Techscanner Microcomp',
    title: '2. Owner’s Bedroom — Handheld Techscanner',
    detail:
      'A pocket diagnostic microcomp fitted with I/O probes and schematic overlays. Useful for diagnosing cyberware faults and slicing low-security electronic keylocks faster.',
    loreUnlocks: ['techscanner_lore'],
  },
  {
    id: 'grotto_damian_upload',
    levelId: 'act1_halo_grotto',
    order: 3,
    shortTitle: 'Damian’s Emergency Upload',
    title: '3. Damian’s Corpse — Unidentified Bio-Tech Virus Transfer',
    detail:
      'Before ENS assassins gunned him down beside the DJ stage, runaway programmer Damian forcibly jacked his cable into Skye’s neural port—dumping an unstable, unfinished bio-tech virus whose purpose remains unknown.',
    loreUnlocks: ['damian_hacker'],
  },
  {
    id: 'grotto_ens_phone',
    levelId: 'act1_halo_grotto',
    order: 4,
    shortTitle: 'ENS Burner — Suites La Rosière',
    title: '4. ENS Assassin’s Burner Phone — Bituitus Orders',
    detail:
      'Encrypted SMS from "Bituitus": "Confirm target Damian eliminated at Grizzly Grotto. Next cleanup squad moves on his hideout at Suites La Rosière (opposite Arasake Noodle Soup) at 19:30."',
    loreUnlocks: ['suites_la_rosiere', 'ens'],
  },

  // ================= EP. 2 — SUITES LA ROSIÈRE =================
  {
    id: 'server',
    levelId: 'act1_suites_la_rosiere',
    order: 1,
    shortTitle: 'Server Rack — Athena & Hades',
    title: '1. Server Rack Terminal — Athena Virus & "Hades"',
    detail:
      'Unfinished, self-evolving ML virus built to neutralize PROJECT: Athena. Confined to local hardware—no Net traversal yet—and rapidly spiking memory usage inside Skye’s nanomachines. Contains a lightweight encrypted chat client showing one contact: "Hades" [OFFLINE], whose history auto-wipes.',
    loreUnlocks: ['project_athena', 'hades'],
  },
  {
    id: 'balcony',
    levelId: 'act1_suites_la_rosiere',
    order: 2,
    shortTitle: 'Balcony Desk — Hades’s Code',
    title: '2. Balcony Desk — "Hades’s Code" & Surveillance Photos',
    detail:
      'Printed screenshots of dense source modules labelled "Hades’s code" stacked beside dozens of telephoto balcony photos: black sedans, unmarked vans, and hover cars cruising past Arasake Noodle Soup.',
    loreUnlocks: ['hades'],
  },
  {
    id: 'conspiracy',
    levelId: 'act1_suites_la_rosiere',
    order: 3,
    shortTitle: 'Conspiracy Wall & Burners',
    title: '3. Conspiracy Wall & Off-Grid Burner Stash',
    detail:
      'Cash-only euro stacks, piles of burner phones, an air-gapped local router, and frantic clippings on decommissioned Area 51 and a covert NASA Mars colony nuclear strike cover-up. Damian lived totally dark since "dying" in America.',
  },
  {
    id: 'nopoz',
    levelId: 'act1_suites_la_rosiere',
    order: 4,
    shortTitle: 'No-Poz Vials & Mother Cans',
    title: '4. No-Poz Vials, Stims & Mother Energy Cans',
    detail:
      'Expensive NanoDigital Neuropozyne (No-Poz) vials for Neuroprosthesis Rejection Syndrome—patents bought from Arasaka years ago—tossed beside spent stim-injectors and towers of empty Mother energy cans.',
    loreUnlocks: ['nanodigital_nopoz'],
  },
  {
    id: 'selfdestruct',
    levelId: 'act1_suites_la_rosiere',
    order: 5,
    shortTitle: 'Self-Destruct Protocol Notes',
    title: '5. Self-Destruct Protocol Notes',
    detail:
      'Hand-scribbled margin notes: the virus cannot be deleted or forcefully purged externally. It will only execute its internal self-destruct code once it finds a direct path to PROJECT: Athena and terminates the process.',
    loreUnlocks: ['project_athena'],
  },

  // ================= EP. 3 — OXXO CONVENIENCE STORE =================
  {
    id: 'oxxo_houston_stance',
    levelId: 'act1_oxxo',
    order: 1,
    shortTitle: 'Verge Interrogation — Houston’s Stance',
    title: '1. Verge Interrogation — Houston’s Stance',
    detail:
      'After Kostika’s arrest outside Suites La Rosière, Pliskin pressed Verge operative Houston on his motives. Houston admitted Verge has been tracking ENS anomalies independently—leaving his standing with the Renegades defined by Pliskin’s judgment.',
  },
  {
    id: 'oxxo_psycho_chrome',
    levelId: 'act1_oxxo',
    order: 2,
    shortTitle: 'Cyber-Psycho — Failing Augments & Wrist Gun',
    title: '2. Cyber-Psycho — Failing Augments & Wrist Gun',
    detail:
      'Neutralized inside OXXO after an EU Military convoy stopped for free coffee. Post-combat diagnostics reveal cascading humanity loss across mismatched chrome: Cyberarm, Cyberleg, Techhair, cracked Cyberoptic Eyes, and a military-grade pop-out wrist gun.',
    loreUnlocks: ['cyberpsychosis_2083'],
  },
  {
    id: 'oxxo_vercingetorix_painting',
    levelId: 'act1_oxxo',
    order: 3,
    shortTitle: 'ENS Barracks — Vercingetorix Painting & La Pitt Flyers',
    title: '3. ENS Barracks — Vercingetorix Painting & La Pitt Flyers',
    detail:
      'Inside the hidden ENS safe house behind OXXO: a towering oil painting of Gallic chieftain Vercingetorix hangs above metal bunks beside stacks of flyers recruiting disenfranchised French citizens to "La Pitt" in the East Side Combat Zone.',
    loreUnlocks: ['vercingetorix_gallic', 'la_pitt_combat_zone'],
  },
  {
    id: 'oxxo_ping_intel',
    levelId: 'act1_oxxo',
    order: 4,
    shortTitle: 'Zhan Ping’s Confession — ENS Structure & Old Gods',
    title: '4. Zhan Ping’s Confession — ENS Structure & Old Gods',
    detail:
      'Using the "No-week Special" / "Caesar" passphrase broke shopkeeper Zhan Ping’s cover. He revealed ENS casts the EU as modern Rome and France as Gaul, relies on Shroud psychics, worships Gallic Old Gods Toutatis and Dis Pater, and funnels recruits through Bituitus at La Pitt.',
    loreUnlocks: ['vercingetorix_gallic', 'old_gods_shroud', 'la_pitt_combat_zone'],
  },

  // ================= EP. 4 — STATE OF EMERGENCY & EASTERN COMBAT ZONE =================
  {
    id: 'ep4_state_of_emergency',
    levelId: 'act1_combat_zone',
    order: 1,
    shortTitle: 'State of Emergency — 10 PM Curfew & ENS Link',
    title: '1. State of Emergency — Mayor Delanoë’s 10 PM Curfew & ENS Link',
    detail:
      'Emergency feeds linked the blue-haired psychic suspect in the Joy de Bolle / Eden Club attack directly to the ENS. Paris Mayor Jean Delanoë declared a Metropolitan State of Emergency, handed security control to the EU Military Garrison, enacted a strict 10:00 PM curfew, and opened the National Security Hotline.',
    loreUnlocks: ['state_of_emergency_2083'],
  },
  {
    id: 'ep4_nomad_visas',
    levelId: 'act1_combat_zone',
    order: 2,
    shortTitle: 'Shelter Paris East — Fake VISAs & ENS Displacement',
    title: '2. Shelter Paris East — Fake VISAs, Passports & ENS Refugee Logs',
    detail:
      'Forged EU VISAs, counterfeit passports, and encrypted instant messages recovered inside Shelter Paris East reveal the Nomads were driven out of their outlands home by Vercingetorix’s ENS into a losing war—desperate for quick cash from luxury nano-augs to buy passage out of France.',
    loreUnlocks: ['outlands_nomads'],
  },
  {
    id: 'ep4_jade_vip_card',
    levelId: 'act1_combat_zone',
    order: 3,
    shortTitle: 'Jade Parker — 90s Holdout & Extraction',
    title: '3. Jade Parker — 90-Second Trauma Team Holdout & Extraction',
    detail:
      'Stripping the neck signal blocker from A-list popstar Jade Parker (daughter of Petrochem CEO Trenton Parker) restored her Platinum biosig—triggering a 90-second wave holdout against swarming Outlands Nomads until a Trauma Team AV-4 breached the skylights, neutralized every remaining attacker, and extracted her from Shelter Paris East.',
    loreUnlocks: ['jade_parker', 'trauma_team_2083'],
  },
  {
    id: 'ep4_c208_coordinates',
    levelId: 'act1_combat_zone',
    order: 4,
    shortTitle: 'Place de l’Est — Grey-Poncho Disarm & La Pitt Coords',
    title: '4. Place de l’Est — Silent Grey-Poncho Figure & La Pitt Coordinates',
    detail:
      'Beneath Mr. Duncan Hammerhead’s towering 3–4 story hologram in Place de l’Est, an unidentified woman in a grey rain poncho effortlessly disarmed Pliskin in a blur of silent CQC, beamed La Pitt’s exact alleyway coordinates directly into his optics, kicked his pistol back, and vanished into the rain without speaking a word.',
    loreUnlocks: ['duncan_hammerhead', 'poncho_assassin_mystery'],
  },

  // ================= EP. 5 — LA PITT =================
  {
    id: 'ep5_louis_history',
    levelId: 'act1_la_pitt',
    order: 1,
    shortTitle: 'Louis’s Testimony — Pre-ENS Gangs & Eric Dupond',
    title: '1. Emperor of the Rats — How the ENS Took Over Paris’s Underworld',
    detail:
      'Louis, Hobo King of the Metro beneath La Pitt, explained how Paris’s old gangs stayed weak to avoid EU Military air-strikes—until the ideological ENS swept in from the Badlands, seized control of La Pitt after Pons leader Eric Dupond died in the Eden Club attack, and began preparing a war against "Caesar’s Empire".',
    loreUnlocks: ['louis_hobo_king', 'eric_dupond_pons'],
  },
  {
    id: 'ep5_madame_reading',
    levelId: 'act1_la_pitt',
    order: 2,
    shortTitle: 'Madame’s Reading — Shroud Resonance & Bituitus’s Line',
    title: '2. Madame the Psychic — Skye’s Shroud Trace & Bituitus’s Burner',
    detail:
      'Well-respected Metro psychic Madame sensed the volatile bio-tech virus burning inside Skye’s mind and provided Bituitus’s private contact frequency—warning that Bituitus trades away the dignity of Paris’s outcast psychics to court wealthy black-market tourists.',
    loreUnlocks: ['madame_psychic'],
  },
  {
    id: 'ep5_hideout_access',
    levelId: 'act1_la_pitt',
    order: 3,
    shortTitle: 'Bituitus’s Secret Hideout — Keypad Tunnel & Ledgers',
    title: '3. Secret Riverfront Tunnel — Corporate-Funded Penthouse Access',
    detail:
      'Piecing together leads across La Pitt’s Surface and Metro exposed Bituitus’s hidden keypad shutter: a reinforced service tunnel leading into a luxury riverfront penthouse bankrolled by black-market taxes and sell-out corporate money.',
    loreUnlocks: ['bituitus_fixer'],
  },
  {
    id: 'ep5_nanodigital_athena',
    levelId: 'act1_la_pitt',
    order: 4,
    shortTitle: 'Bituitus’s Confession — NanoDigital & PROJECT: Athena',
    title: '4. Bituitus’s Confession — NanoDigital Is Bankrolling the ENS',
    detail:
      'Defeated inside his luxury penthouse, Bituitus confessed that NanoDigital—the largest megacorporation on Earth—has been funding the ENS and gave Vercingetorix access to PROJECT: Athena, a super AI built around the Shroud.',
    loreUnlocks: ['nanodigital_ens_conspiracy'],
  },
  {
    id: 'ep5_notre_dame_plot',
    levelId: 'act1_la_pitt',
    order: 5,
    shortTitle: 'Notre Dame Midnight Plot & Seine RPG Ambush',
    title: '5. Midnight Attack on Notre Dame — Silenced by the Grey-Poncho Assassin',
    detail:
      'Seconds after revealing Vercingetorix’s midnight terror attack at Notre Dame, Bituitus was obliterated when the grey-poncho woman—standing impossibly on top of the Seine River—fired an RPG through the penthouse glass, hurling the Renegades into the river right into ForeignLegion’s Rayner.',
    loreUnlocks: ['notre_dame_threat', 'foreignlegion_rayner'],
  },
  // ================= ACT I, EPISODE 6 — FOREIGNLEGION: EIFFEL TOWER =================
  {
    id: 'ep6_foreignlegion_bounty',
    levelId: 'act1_eiffel_tower',
    order: 1,
    shortTitle: 'ForeignLegion’s Contract — Peacetime Profiteering',
    title: '1. VP Enora — Why ForeignLegion & the EU Let the ENS Grow',
    detail:
      'Atop the Eiffel Tower, ForeignLegion Vice President Enora admitted her PMC tracked Bituitus and the ENS for months without moving—deliberately waiting for the EU to raise the bounty before intervening, furious that outsiders undercut what she calls ForeignLegion’s exclusive contract.',
    loreUnlocks: ['vp_enora_foreignlegion', 'peacetime_pmc_economy'],
  },
  {
    id: 'ep6_kostika_leverage',
    levelId: 'act1_eiffel_tower',
    order: 2,
    shortTitle: 'Kostika Leverage & Notre Dame Cordon Clearance',
    title: '2. Bionic Compliance Chip — ForeignLegion’s Leash on Kostika',
    detail:
      'Enora flashed a live holding-bay feed of Kostika—pulled from EU police custody via "clerical errors" and implanted with a bionic compliance chip—forcing the Renegades to accept ForeignLegion’s off-the-books contract and perimeter pass into Notre Dame before midnight.',
    loreUnlocks: ['vp_enora_foreignlegion'],
  },
  {
    id: 'ep6_conspiracy_web',
    levelId: 'act1_eiffel_tower',
    order: 3,
    shortTitle: 'Eiffel Roundtable — NanoDigital, Verge & The Phantom',
    title: '3. Unfolding Conspiracy — Megacorp Turf War & Unanswered Questions',
    detail:
      'Alone over the Paris skyline, the crew pieced the web together: NanoDigital arming anti-EU psychics with super AI PROJECT: Athena, ForeignLegion profiting off the escalation, Enora’s military-intel blind spot on Verge fixer Houston, and the true agenda of the silent grey-poncho woman.',
    loreUnlocks: ['verge_shadow_interest'],
  },
  {
    id: 'ep6_mitch_ny_flight',
    levelId: 'act1_eiffel_tower',
    order: 4,
    shortTitle: 'Mitch’s Red-Eye Flight — Damian’s Server Data to NYPD',
    title: '4. Mitch’s Departure — Taking Damian’s Server Files to the Commissioner',
    detail:
      'With Damian’s server data from Suites La Rosière backed up by Bituitus’s NanoDigital confession and ForeignLegion’s complicity, Detective Mitch decided to catch the late flight back to New York to bring the case straight to the NYPD Commissioner while staying live on Codec 140.85.',
    loreUnlocks: ['damian_server_commissioner'],
  },

  // ================= ACT I, EPISODE 7 — NOTRE DAME FINALE =================
  {
    id: 'ep7_cathedral_siege',
    levelId: 'act1_notre_dame',
    order: 1,
    shortTitle: 'Notre Dame Parvis — ENS Lockdown & Shroud Relays',
    title: '1. Cathédrale Notre-Dame — ENS Siege Perimeter & Crypt Relays',
    detail:
      'Behind the EU curfew perimeter, Equites Novi Saeculi converted the storm-damaged ruins of Notre Dame into a fortified psychic staging ground—sealing the High Altar behind subterranean Shroud Signal Relays and an entrenched force of Zealots, Breachers, and Psy-Mages.',
    loreUnlocks: ['notre_dame_ruins_2083'],
  },
  {
    id: 'ep7_athena_shroud_nature',
    levelId: 'act1_notre_dame',
    order: 2,
    shortTitle: 'Vercingetorix — PROJECT: Athena Hosted Inside The Shroud',
    title: '2. The Spiritual Computer — PROJECT: Athena Runs Inside The Shroud',
    detail:
      'Confronted at the High Altar, ENS leader Vercingetorix revealed the true nature of PROJECT: Athena: a calculation engine hosted on servers within The Shroud itself, fusing paranormal psychic signals with global network packets so he could hijack any technological structure on Earth.',
    loreUnlocks: ['vercingetorix_prophet', 'athena_shroud_servers'],
  },
  {
    id: 'ep7_airliner_saved',
    levelId: 'act1_notre_dame',
    order: 3,
    shortTitle: 'Altar Hijack Consoles — German Airliner & Parliament Saved',
    title: '3. Hijack Severed — German Civilian Airliner & France’s Parliament Saved',
    detail:
      'Vercingetorix hijacked a German civilian airliner via Athena and aimed it straight at France’s Parliament to force a fatal EU standoff. Slicing both Altar Hijack Consoles mid-battle broke Athena’s remote grip and restored manual control to the pilots seconds before impact.',
  },
  {
    id: 'ep7_mitch_last_call',
    levelId: 'act1_notre_dame',
    order: 4,
    shortTitle: 'Codec 140.85 — Unmasked Assassin & Mitch’s Final Cutoff',
    title: '4. Plasma Breach — The Unmasked Assassin & Mitch’s Final Call ("It’s Ol—")',
    detail:
      'A stream of plasma deposited the unmasked cybernetic assassin directly onto the High Altar. After recognizing her over the open Codec feed, Detective Mitch screamed a warning—"I know what this is. It’s Ol—"—as she decapitated Vercingetorix and a blinding explosion turned frequency 140.85 to dead static. After deflecting every shot in an unwinnable duel and skewering Houston, she stalked the Renegades all the way back to Pont au Double.',
    loreUnlocks: ['c208_unmasked_assassin'],
  },
  {
    id: 'ep7_hades_lifeline',
    levelId: 'act1_notre_dame',
    order: 5,
    shortTitle: 'Hades [ONLINE] — Baystate City & NanoDigital Manhunt',
    title: '5. Neural Chat Ping — Hades Comes Online & Summons Crew to Baystate City',
    detail:
      'As Notre Dame burned and ForeignLegion AVs claimed credit, the encrypted chat client inside Skye’s virus flared online. Netrunner Hades confirmed NanoDigital is behind PROJECT: Athena and the cyborg assassin—warning that the crew is now hunted forever unless they find her in Baystate City, prompting Pliskin to call Air-Rich for covert passage across the Atlantic.',
    loreUnlocks: ['hades_extraction_pact'],
  },
];

export const EVIDENCE_BY_ID: Record<string, EvidenceItem> = Object.fromEntries(
  EVIDENCE_LIST.map((item) => [item.id, item]),
);

export const LORE_ENTRIES: LoreEntry[] = [
  {
    id: 'age_of_stagnation_2083',
    category: 'location',
    title: '2083 — The Age of Stagnation',
    summary:
      'Earth decays beneath risen seas and mega-city overcrowding after the Northern Arctic ice melted in the 2050s. Strangest of all, real technological progression has mysteriously stalled since the mid-2060s—twenty years of slick ads masking hollow, marginal revisions.',
    unlockedByDefault: true,
  },
  {
    id: 'three_superpowers',
    category: 'faction',
    title: 'The Three Superpowers & Scottish Proxy War',
    summary:
      'A frozen Cold War divides the globe between the United States & Allies, the federalized European Union (formed in 2035), and the Sino-Russian Confederacy. Tensions boiled over in the 2058–2061 Scottish Proxy War until a devastating storm shattered England’s economic centers.',
    unlockedByDefault: true,
  },
  {
    id: 'the_incursion',
    category: 'tech',
    title: 'The Incursion (2060–2065)',
    summary:
      'Global psionic storms tore through technological infrastructure worldwide, abruptly halting a looming World War III and exposing humanity to an immaterial psionic realm called The Shroud—and pockets of psychic energy that changed reality forever.',
    unlockedByDefault: true,
  },
  {
    id: 'megacorps_2083',
    category: 'faction',
    title: 'The Big Three Megacorps',
    summary:
      'NanoDigital (US — invented functional nanomachines in 2036), ZhengIO (China — robotics & nano-augmentations), and ForeignLegion (France — massive PMC forged during the Scottish War and now the EU’s premier military contractor).',
    unlockedByDefault: true,
  },
  {
    id: 'air_rich',
    category: 'person',
    title: 'Rich ("Air-Rich" Smuggler Pilot)',
    summary:
      'Pliskin’s eccentric twin-engine VTOL pilot who runs covert, no-bag-check drops into restricted EU airspace. "Civvy stuff has better amenities, but I don’t check your bags on boarding."',
    unlockedByDefault: true,
  },
  {
    id: 'grizzly_grotto',
    category: 'location',
    title: 'The Grizzly Grotto',
    summary:
      'A dim, sticky-floored Paris bar perched beside a rainy bridge over the Seine. Lit mostly by blinding ad screens and glitchy vending machines—and home to ambient DJ Skye.',
    unlockedByDefault: true,
  },
  {
    id: 'ens',
    category: 'faction',
    title: 'Equites Novi Saeculi (ENS)',
    summary:
      'A radical European psychic cult and terrorist syndicate steeped in Shroud Spiritualism. Rumored to understand the Shroud better than even the megacorps, they killed Damian at the Grizzly Grotto to bury his research.',
    unlockedByDefault: true,
  },
  {
    id: 'the_shroud',
    category: 'tech',
    title: 'The Shroud',
    summary:
      'An immaterial dimension tied to human consciousness and psychic phenomena. Most scientists dismiss it as unmeasurable noise—yet ENS psy-mages draw terrifying combat power from it.',
    unlockedByDefault: true,
  },
  {
    id: 'mitch',
    category: 'person',
    title: 'Detective Mitch (NYPD)',
    summary:
      'Pliskin’s former war buddy from UN Peacekeeping in England, the Marines in Morocco, and covert ops in DC. Left the service 10 years ago to join the NYPD; tracked ENS corruption from New York all the way to Paris.',
    unlockedByDefault: true,
  },
  {
    id: 'suites_la_rosiere',
    category: 'location',
    title: 'Suites La Rosière & Arasake Noodle Soup',
    summary:
      'A barebones Paris apartment block housing a dozen off-grid tenants, guarded by heavily chromed bouncer Sav. Directly opposite the garishly lit Arasake Noodle Soup ramen shop and beside an elevated overpass bridge.',
    unlockedByDefault: true,
  },
  {
    id: 'project_athena',
    category: 'tech',
    title: 'PROJECT: Athena',
    summary:
      'A name pulled from Damian’s Suite La Rosière terminal. What Athena actually is—a weapon, a black project, something worse—and why the ENS wants it buried remain complete mysteries.',
  },
  {
    id: 'hades',
    category: 'person',
    title: 'Hades (Netrunner)',
    summary:
      'Damian’s mysterious U.S.-based collaborator. Encrypted chat logs auto-delete, leaving only code modules labelled "Hades’s code" and an offline handle.',
  },
  {
    id: 'nanodigital_nopoz',
    category: 'faction',
    title: 'NanoDigital & Neuropozyne (No-Poz)',
    summary:
      'Global megacorporation holding near-exclusive patents on Nano-Augmentations and Neuropozyne—the expensive immunosuppressant needed by anyone suffering from Neuroprosthesis Rejection Syndrome.',
  },
  {
    id: 'bituitus_oxxo',
    category: 'faction',
    title: 'Bituitus & OXXO Safe House',
    summary:
      'Recovered from the ENS hit squad’s burner phone: "Bituitus" ordered the cleanup of Damian’s suite and instructed operatives to regroup at an OXXO Convenience Store safe house.',
  },
  {
    id: 'damian_hacker',
    category: 'person',
    title: 'Damian (Runaway Programmer)',
    summary:
      'A paranoid U.S. programmer who faked his death and vanished into Paris. Hunted down and murdered by the ENS at the Grizzly Grotto—moments after uploading an unfinished virus into Skye’s skull.',
  },
  {
    id: 'techscanner_lore',
    category: 'tech',
    title: 'Techscanner & Kibble',
    summary:
      'Techscanners are handheld diagnostic microcomps capable of probing electronics and schematics. Kibble is the mass-produced nutrient paste that looks, smells, and tastes suspiciously like dry pet food.',
  },
  {
    id: 'vercingetorix_gallic',
    category: 'person',
    title: 'Vercingetorix & The New Gaul Doctrine',
    summary:
      'Ancient Gallic chieftain Vercingetorix united warring tribes against Julius Caesar’s Roman legions. Equites Novi Saeculi (ENS) casts the federalized European Union as modern Rome and France as occupied Gaul—rallying behind a new masked leader bearing Vercingetorix’s name.',
  },
  {
    id: 'old_gods_shroud',
    category: 'faction',
    title: 'Old Gods of The Shroud (Toutatis & Dis Pater)',
    summary:
      'ENS initiates believe psychic entities dwelling within The Shroud are the ancient Gallic gods reborn—chiefly Toutatis, protector of the tribe, and Dis Pater, lord of the underworld. ENS psy-mages channel these manifestations directly into combat.',
  },
  {
    id: 'la_pitt_combat_zone',
    category: 'location',
    title: 'La Pitt (East Side Combat Zone)',
    summary:
      'A lawless underworld market inside Paris’s East Side Combat Zone beyond the EU military curfew perimeter. According to Zhan Ping, ENS lieutenant Bituitus operates out of La Pitt, recruiting economically disenfranchised French citizens into the cult.',
  },
  {
    id: 'cyberpsychosis_2083',
    category: 'tech',
    title: 'Cyberpsychosis (2083 Augments & Humanity Loss)',
    summary:
      'Severe dissociative psychosis triggered by stacking incompatible or poorly maintained neuralware and chrome—such as Cyberarms, Cyberlegs, Techhair, Cyberoptic Eyes, and concealed pop-out wrist guns—until empathy collapses into violent rampage.',
  },
  {
    id: 'maria_mitch_wife',
    category: 'person',
    title: 'Maria (Mitch’s Late Wife)',
    summary:
      'Detective Mitch’s late wife Maria died alongside their unborn son in an alleged subway train suicide while working a secretive AI research contract tied to PROJECT: Athena. Mitch never believed the official ruling—and suspects ENS’s mysterious protector is connected.',
  },
  {
    id: 'state_of_emergency_2083',
    category: 'location',
    title: 'Paris State of Emergency & 10 PM Curfew',
    summary:
      'Declared by Mayor Jean Delanoë after authorities tied the blue-haired Eden Club attacker (Joy de Bolle case) to the ENS. Places Paris under EU Military Garrison command from 10:00 PM onward and activates the National Security Hotline—polarizing citizens between fear of psychics and distrust of EU authoritarianism.',
  },
  {
    id: 'outlands_nomads',
    category: 'faction',
    title: 'Outlands Nomads (Displaced Tribes)',
    summary:
      'Augmentation-obsessed scavengers pushed out of the neighboring outlands by Vercingetorix’s ENS expansion. Sporting mismatched cyberware, they barter forged VISAs and passports or harvest black-market nano-augs inside abandoned Combat Zone hotels just to afford escape.',
  },
  {
    id: 'jade_parker',
    category: 'person',
    title: 'Jade Parker (A-List Popstar)',
    summary:
      'Chart-topping A-list popstar and daughter of Petrochem CEO Trenton Parker. Kidnapped by Outlands Nomads at Shelter Paris East for her luxury nano-augmentations until Pliskin’s crew purged the neck signal blocker restricting her Trauma Team Platinum link.',
  },
  {
    id: 'trauma_team_2083',
    category: 'faction',
    title: 'Trauma Team International (Platinum Coverage)',
    summary:
      'Elite corporate armed medical extraction service. When a Platinum client’s flatline or biosig blocker clears, heavily armed Trauma Team medics breach the perimeter by AV within seconds—neutralizing hostiles and treating everyone else inside the zone as a threat.',
  },
  {
    id: 'duncan_hammerhead',
    category: 'person',
    title: 'Mr. Duncan Hammerhead (NanoDigital CEO)',
    summary:
      'Slicked-back, blue-trench-coated CEO of NanoDigital and grandson of the megacorp’s founder. His 3–4 story interactive hologram dominates Hammerhead Square in the Eastern Combat Zone, tracking passersby as it preaches technological solutionism over ecological collapse.',
  },
  {
    id: 'poncho_assassin_mystery',
    category: 'person',
    title: 'Silent Figure in the Grey Rain Poncho',
    summary:
      'A mysterious individual encountered beneath Mr. Hammerhead’s hologram. Obscured beneath a full-body grey rain poncho, she disarmed Pliskin without firing a shot, pushed La Pitt’s exact coordinates straight into his optics, and disappeared into the downpour without a single spoken word.',
  },
  {
    id: 'louis_hobo_king',
    category: 'person',
    title: 'Louis (Emperor of the Rats)',
    summary:
      'Self-styled Hobo King ruling the displaced vagrants and outcast psychics pushed down into the Metro tunnels beneath La Pitt. Distrustful of wealthy black-market "tourists", he watches the ENS’s rapid rise with dread.',
  },
  {
    id: 'eric_dupond_pons',
    category: 'faction',
    title: 'Eric Dupond & The Pons',
    summary:
      'Before the ENS seized La Pitt, Eric Dupond’s Pons syndicate was Paris’s last major underworld counterweight. Dupond’s death during the Eden Club attack cleared the board for Vercingetorix and Bituitus to take total control of the Pitt.',
  },
  {
    id: 'madame_psychic',
    category: 'person',
    title: 'Madame (La Pitt Psychic)',
    summary:
      'A respected Metro clairvoyant who shelters young psychics shut out of corporate jobs. She holds Bituitus’s private contact number and senses the unstable Shroud-adjacent signature of the virus trapped in Skye’s skull.',
  },
  {
    id: 'bituitus_fixer',
    category: 'person',
    title: 'Bituitus (ENS Operations Fixer)',
    summary:
      'Vercingetorix’s pragmatic, business-minded right-hand man—formerly a hedge-fund janitor fired after mind-reading his sleazy boss’s illegal financial schemes. He ran La Pitt’s tax-free black market from a corporate-funded riverfront penthouse before being killed by an RPG from the Seine.',
  },
  {
    id: 'nanodigital_ens_conspiracy',
    category: 'faction',
    title: 'NanoDigital’s Secret Backing of the ENS',
    summary:
      'According to Bituitus’s final confession, NanoDigital—the largest megacorporation in the world—has been secretly bankrolling the ENS and granted Vercingetorix access to PROJECT: Athena, an unprecedented super AI.',
  },
  {
    id: 'notre_dame_threat',
    category: 'location',
    title: 'Notre Dame — Midnight Terror Plot',
    summary:
      'Vercingetorix is staging a catastrophic midnight attack from the ruins of Cathédrale Notre-Dame de Paris using PROJECT: Athena to ignite open war against the European Union.',
  },
  {
    id: 'foreignlegion_rayner',
    category: 'person',
    title: 'Rayner (ForeignLegion District Operations)',
    summary:
      'A towering 6’5" ForeignLegion enforcer heavily enhanced with nano-augmentations and twin red optical cameras that shift in and out of his skull. Intercepted the drenched Renegades on the Seine riverbed to haul them before his boss at the Eiffel Tower.',
  },
  {
    id: 'vp_enora_foreignlegion',
    category: 'person',
    title: 'Enora (Vice President of ForeignLegion)',
    summary:
      'Cold, sharp-tongued Vice President of ForeignLegion sporting a sleek blonde ponytail, metallic facial cyberware seams, icy blue optics, and an utter disregard for non-smoking signs. Views every terror crisis in Europe through margins, contracts, and leverage.',
  },
  {
    id: 'peacetime_pmc_economy',
    category: 'faction',
    title: 'Soldiers of Peacetime (PMC War Economics)',
    summary:
      'In stagnant 2083, private military megacorps like ForeignLegion thrive when instability simmers just hot enough to keep government bounties rising. Waiting for the EU’s State of Emergency before moving on the ENS maximized ForeignLegion’s payout—at Paris’s expense.',
  },
  {
    id: 'verge_shadow_interest',
    category: 'faction',
    title: 'Verge & Houston’s Clean Cover',
    summary:
      'Even ForeignLegion’s military intelligence files came up strangely empty on Verge operative Houston—raising sharp questions about how Verge got entangled between NanoDigital’s funding of the ENS, the Eden Club incident, and Europe’s sudden lockdown.',
  },
  {
    id: 'damian_server_commissioner',
    category: 'person',
    title: 'Damian’s Server Archive (NYPD Evidence Package)',
    summary:
      'Encrypted server logs pulled from Damian’s Suites La Rosière terminal linking U.S.-side corruption, PROJECT: Athena, and the ENS. Detective Mitch carried the complete dossier onto a late-night flight to New York to present directly to the NYPD Commissioner.',
  },
  {
    id: 'notre_dame_ruins_2083',
    category: 'location',
    title: 'Cathédrale Notre-Dame de Paris (2083 Ruins)',
    summary:
      'Storm-battered gothic shell overlooking the Seine. Abandoned after years of urban decay, its hollow nave and ossuary crypts were commandeered by Equites Novi Saeculi as a heavily fortified Shroud relay site for Vercingetorix’s midnight attack.',
  },
  {
    id: 'vercingetorix_prophet',
    category: 'person',
    title: 'Vercingetorix ("Scion of the Shroud")',
    summary:
      'Charismatic psychic zealot and supreme leader of the ENS. Viewing NanoDigital’s prototype machine not as a corporate leash but as a tool of rebellion, he sought to ignite a European war and carve out a spiritual "New Gaul" before being executed inside Notre Dame.',
  },
  {
    id: 'athena_shroud_servers',
    category: 'tech',
    title: 'PROJECT: Athena — The Spiritual Computer',
    summary:
      'Hosted on a cluster of servers bridged directly inside The Shroud itself, PROJECT: Athena fuses paranormal psychic consciousness with global network packets—allowing a calculation engine outside normal physical law to hijack airliners, grids, and military channels.',
  },
  {
    id: 'c208_unmasked_assassin',
    category: 'person',
    title: 'The Unmasked Cyber-Assassin',
    summary:
      'Pale, violet-haired cybernetic killer who stepped out of a plasma sphere inside Notre Dame with twin mono-katanas—decapitating Vercingetorix in a single cross-blade strike, calmly answering “I know.” when told they didn’t have to fight, deflecting every bullet, and skewering Houston before stalking the fleeing crew across the cathedral to Pont au Double.',
  },
  {
    id: 'hades_extraction_pact',
    category: 'faction',
    title: 'Hades [ONLINE] — Baystate City Summons',
    summary:
      'Breaking silence through the chat window embedded inside Skye’s virus minutes after Notre Dame burned, netrunner Hades revealed NanoDigital is behind PROJECT: Athena and challenged the hunted Renegades to find her in Baystate City—leaving Pliskin to call Air-Rich for a no-questions-asked flight across the Atlantic.',
  },
];

export const LORE_BY_ID: Record<string, LoreEntry> = Object.fromEntries(
  LORE_ENTRIES.map((entry) => [entry.id, entry]),
);
