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
    title: '2. ForeignLegion Holding Cell — Enora’s Leverage Over Kostika',
    detail:
      'Enora slid a matte-black tablet across the table showing Kostika locked alone in a cell after she pulled him out of EU prison using her government ties—strong-arming the Renegades into hitting Notre Dame under ForeignLegion’s curfew pass.',
    loreUnlocks: ['vp_enora_foreignlegion'],
  },
  {
    id: 'ep6_conspiracy_web',
    levelId: 'act1_eiffel_tower',
    order: 3,
    shortTitle: 'Eiffel Roundtable — NanoDigital, Verge & “C208”',
    title: '3. Unfolding Conspiracy — Megacorp Turf War & Barcode “C208”',
    detail:
      'While Houston stepped away for a troubling private call from his Verge bosses, the crew mapped the web with Mitch on 140.85: NanoDigital arming the ENS with PROJECT: Athena, EU-PMC symbiosis, Verge’s mysterious motives, and Marcus’s sighting of the barcode “C208” on the cyborg ninja’s bodysuit arm.',
    loreUnlocks: ['verge_shadow_interest'],
  },
  {
    id: 'ep6_mitch_ny_flight',
    levelId: 'act1_eiffel_tower',
    order: 4,
    shortTitle: 'Mitch’s Red-Eye Flight — Damian’s Drives to NY DA',
    title: '4. Mitch’s Departure — Hand-Carrying Damian’s Server Data to New York',
    detail:
      'Cross-referencing Damian’s Suites La Rosière server drives with his NYPD case files and Bituitus’s NanoDigital link, Detective Mitch boarded the last red-eye out of Charles de Gaulle to deliver the ironclad evidence straight to the New York DA’s office while staying live on Codec 140.85.',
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
    shortTitle: 'Codec 140.85 — C208 & Mitch’s Final Cutoff',
    title: '4. Plasma Breach — C208 Unmasked & Mitch’s Final Call ("It’s Ol—")',
    detail:
      'A stream of plasma deposited C208—unmasked—directly onto the High Altar. After recognizing her over the open Codec feed, Detective Mitch screamed a warning—"I know what this is. It’s Ol—"—as she decapitated Vercingetorix and a blinding explosion turned frequency 140.85 to dead static. After deflecting every shot in an unwinnable duel and skewering Houston, she stalked the Renegades all the way back to Pont au Double.',
    loreUnlocks: ['c208_unmasked_assassin'],
  },
  {
    id: 'ep7_hades_lifeline',
    levelId: 'act1_notre_dame',
    order: 5,
    shortTitle: 'Hades [ONLINE] — Baystate City & NanoDigital Manhunt',
    title: '5. Neural Chat Ping — Hades Comes Online & Summons Crew to Baystate City',
    detail:
      'As Notre Dame burned and ForeignLegion AVs claimed credit, the encrypted chat client inside Skye’s virus flared online. Netrunner Hades confirmed NanoDigital is behind PROJECT: Athena and C208—warning that the crew is now hunted forever unless they find her in Baystate City, prompting Pliskin to call Air-Rich for covert passage across the Atlantic.',
    loreUnlocks: ['hades_extraction_pact'],
  },

  // ================= ACT II, EPISODE 8 — ACROSS THE ATLANTIC (VTOL) =================
  {
    id: 'ep8_marcus_crew',
    levelId: 'act2_atlantic_crossing',
    order: 1,
    shortTitle: 'Marcus — Neo-Jacobins in Exile & Murals',
    title: '1. Marcus — Neo-Jacobins in Germany & Leaving Paris Behind',
    detail:
      'Aboard Rich’s VTOL, Marcus opened up about his muralist roots and the fallout from Paris: his Neo-Jacobin “amis” had to flee to Germany with Elise’s grandmother, and Dominique was picked up by EU authorities before making parole. Mitch’s death cracked Marcus’s black-and-white view of authority—locking all his anger onto PROJECT: Athena instead.',
    loreUnlocks: ['neo_jacobins_exile'],
  },
  {
    id: 'ep8_houston_silence',
    levelId: 'act2_atlantic_crossing',
    order: 2,
    shortTitle: 'Houston — Quiet Stoicism Over the Atlantic',
    title: '2. Houston — Bandaged Rib, Cold Control & Unspoken Weight',
    detail:
      'Nursing a bandaged torso from C208’s blade inside Notre Dame, Houston sat stiffly apart in the cargo bay—quiet, offbeat, and masking whatever weighed on him behind clipped composure and dry deflections.',
  },
  {
    id: 'ep8_skye_virus_ocean',
    levelId: 'act2_atlantic_crossing',
    order: 3,
    shortTitle: 'Skye — Quiet Over Open Ocean & No-Poz',
    title: '3. Skye — Virus Hum Easing Over Open Water',
    detail:
      'Tucked quietly in the rear of the VTOL with headphones half-off, Skye noted Damian’s unstable virus buzzed slightly quieter far from city networks—though they’ll need fresh Neuropozyne soon once boots hit Baystate City.',
  },
  {
    id: 'ep8_baystate_approach',
    levelId: 'act2_atlantic_crossing',
    order: 4,
    shortTitle: 'Air-Rich — Baystate City Smuggling Approach',
    title: '4. Air-Rich — Dropping Under Radar into Baystate City',
    detail:
      'Banking low beneath Atlantic cloud cover, Air-Rich outlined the target ahead: Baystate City—the world’s first megacity, swallowing the length of Massachusetts from the Atlantic coast to the Badlands—and a quiet nocturnal approach toward East Marina.',
    loreUnlocks: ['baystate_city_megacity'],
  },

  // ================= ACT II, EPISODE 9 — THE OTHER SIDE OF MIDNIGHT =================
  {
    id: 'ep9_east_marina_touchdown',
    levelId: 'act2_baystate_arrival',
    order: 1,
    shortTitle: 'Su-Su Ramen — Touchdown & Rich’s Referral',
    title: '1. Baystate City Touchdown — Ramen Shop & Air-Rich’s Tip',
    detail:
      'Over synth-udon beneath Baystate City’s towering neon billboards, the crew realized they had zero leads on Hades and dwindling credits. Pliskin phoned Air-Rich—who isn’t a Baystate local, but passed along heavyweight fixer Dexter DeShawn’s encrypted line.',
    loreUnlocks: ['baystate_city_megacity'],
  },
  {
    id: 'ep9_dex_deshawn_call',
    levelId: 'act2_baystate_arrival',
    order: 2,
    shortTitle: 'Dexter DeShawn — Northside Flathead Job',
    title: '2. Dexter DeShawn — Steal a Flathead Robot From Maelstrom',
    detail:
      'Fixer Dexter DeShawn already knew the crew’s buzz from La Pitt. He offered to put feelers out for Hades—and pitched a starter gig to steal a Flathead-model robot from Maelstrom in Northside District (hardware Dex “allegedly” already paid for).',
    loreUnlocks: ['dexter_deshawn'],
  },
  {
    id: 'ep9_maelstrom_welcome',
    levelId: 'act2_baystate_arrival',
    order: 3,
    shortTitle: 'Maelstrom Ambush at Dataterm Plaza',
    title: '3. Maelstrom Street Welcome — Chrome Fanatics by the Dataterm',
    detail:
      'Walking east down the boulevard on Marcus’s suggestion to check the local gangs, the Renegades walked straight into four heavily borged Maelstrom fanatics stripping a courier van beside the public Dataterm.',
    loreUnlocks: ['gang_maelstrom'],
  },
  {
    id: 'ep9_baystate_gang_index',
    levelId: 'act2_baystate_arrival',
    order: 4,
    shortTitle: 'Dataterm Gang Index — Interview Joytoys for Princess',
    title: '4. Public Dataterm — Princess’s Gang & Medical Center Lead',
    detail:
      'Indexing Baystate City’s five major gangs ruled out Maelstrom, the Bozos, Tyger Claws, and the Weng Fang Tong. Only Princess’s Gang seemed halfway reasonable—and since Princess runs the city’s sex industry, interviewing Joytoys in Medical Center is the cleanest way to earn an introduction.',
    loreUnlocks: ['gang_bozos', 'gang_tyger_claws', 'gang_weng_fang_tong', 'gang_princess'],
  },

  // ================= ACT II, EPISODE 10A — ALL-FOODS: THE FLATHEAD =================
  {
    id: 'ep10a_all_foods_breach',
    levelId: 'act2_flathead',
    order: 1,
    shortTitle: 'All-Foods Plant — Maelstrom Stronghold',
    title: '1. Northside All-Foods — Red-Lit Synth-Meat Slaughterhouse',
    detail:
      'Maelstrom turned an abandoned Northside All-Foods synth-meat processing plant into an armed chop-shop—guards crammed into loading bays and conveyor floors under pulsing crimson industrial strobes.',
  },
  {
    id: 'ep10a_flathead_bot',
    levelId: 'act2_flathead',
    order: 2,
    shortTitle: 'Flathead Spider-Bot Recovered From Royce',
    title: '2. Flathead Prototype — Dropped Royce & Secured the Hardware',
    detail:
      'After dropping heavily chromed Maelstrom lieutenant Royce in the back cyber-vault, the Renegades secured Dexter DeShawn’s sleek wall-climbing Flathead combat-recon robot.',
    loreUnlocks: ['flathead_bot'],
  },
  {
    id: 'ep10a_dex_penthouse_pitch',
    levelId: 'act2_flathead',
    order: 3,
    shortTitle: 'Dexter’s Medical Center Penthouse — Big Job Ahead',
    title: '3. High Above the Smog — Dex Pays Out & Teases the Next Big Score',
    detail:
      'High above Baystate City behind panoramic skyline glass, Dexter DeShawn paid $1,500 for the Flathead and promised a “big-boy mission” ahead once his feelers catch wind of Hades.',
  },

  // ================= ACT II, EPISODE 10B — MEDICAL CENTER: STREET INQUIRIES =================
  {
    id: 'ep10b_medical_center_pulse',
    levelId: 'act2_interview_joytoys',
    order: 1,
    shortTitle: 'Medical Center — Skyscraper Megacity Reality',
    title: '1. Medical Center — Neon Towers, Skyways & The Grand Illusion',
    detail:
      'Packed with solos, tech workers, and corporate clinics, Medical Center is Baystate City’s beating neon core—home to The Grand Illusion rock club, Crisis Medical Center, and hundreds of desperate workers trying to stay above water.',
    loreUnlocks: ['grand_illusion_club'],
  },
  {
    id: 'ep10b_princess_protection',
    levelId: 'act2_interview_joytoys',
    order: 2,
    shortTitle: 'Joytoy Interviews — Princess’s Protection Tax & Origins',
    title: '2. Street Word — From Back Alley Brawlers to Princess’s Gang',
    detail:
      'Interviewing Joytoys along the strip revealed why locals respect Princess over the Weng Fang Tong: she murdered the abusive leader of the decayed Back Alley Brawlers and turned the crew into a protective syndicate—though once you pay her protection tax, pulling out isn’t easy.',
    loreUnlocks: ['back_alley_brawlers'],
  },
  {
    id: 'ep10b_princess_warning',
    levelId: 'act2_interview_joytoys',
    order: 3,
    shortTitle: 'Princess’s Gang Soldiers — Back Off Warning',
    title: '3. Armed Warning — Princess’s Enforcers Clock the Crew',
    detail:
      'Asking too many questions brought three sharp, armed former Joytoys stepping out of the rain to warn the Renegades off the strip—putting Pliskin and the crew squarely on Princess’s radar.',
  },

  // ================= EP. 11 — SHORT CIRCUIT =================
  {
    id: 'ep11_netrunner_culture',
    levelId: 'act2_short_circuit',
    order: 1,
    shortTitle: 'Short Circuit — Netrunner Bar & Culture',
    title: '1. Short Circuit — Above Argus Inc., Deep-Dive Burnouts & Black ICE',
    detail:
      'Dexter DeShawn’s tip led to Short Circuit, a glass-walled rooftop netrunner bar above Argus Inc. owned by Livewire. Everyone drinks off the grid, trades horror stories about Black ICE and failing ice-bath rigs, and stays well clear of open corporate subnets.',
    loreUnlocks: ['short_circuit_bar', 'livewire_bartender'],
  },
  {
    id: 'ep11_hades_streetcred',
    levelId: 'act2_short_circuit',
    order: 2,
    shortTitle: 'Word on Hades — Top 10 NA, Gone Silent',
    title: '2. Netrunner Chatter — Talented Newcomer, Radio Silent Since New Year',
    detail:
      'Livewire actually knows Hades personally—calling her seriously talented for her age, though he’s quietly worried after she went completely silent on the net-forums around the start of the year. The regulars place “Hades” in the top ten on the North American Net: helpful, capable, still a newcomer beside the late greats—and most assume she’s a guy.',
  },
  {
    id: 'ep11_princess_suv_ambush',
    levelId: 'act2_short_circuit',
    order: 3,
    shortTitle: 'Street Exit — Black SUV Ambush',
    title: '3. Argus Inc. Alley — Princess’s Gang Pulls Up',
    detail:
      'Stepping out into the rain behind Argus Inc., the crew was boxed in by a black SUV and armed soldiers from Princess’s Gang. No gunfire—just an invitation that wasn’t really a question: get in the back. Princess wants to talk.',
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
    title: 'Verge & Houston’s “Bad Work Call”',
    summary:
      'Claiming to be a journalist investigating psychic activity for social-media giant Verge, Houston stepped away during the Eiffel Tower debrief for a private call with his bosses—returning pale and shaky to announce he’d been assigned to the Renegades full-time.',
  },
  {
    id: 'damian_server_commissioner',
    category: 'person',
    title: 'Damian’s Server Archive (NY DA Evidence Package)',
    summary:
      'Encrypted server drives pulled from Damian’s Suites La Rosière terminal cross-referenced with NYPD case files and the ENS’s NanoDigital link. Detective Mitch boarded the last red-eye out of Charles de Gaulle to hand-carry the drives directly to the New York DA’s office.',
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
    title: 'C208 (Unmasked)',
    summary:
      'Pale, violet-haired cybernetic killer bearing the barcode “C208” who stepped out of a plasma sphere inside Notre Dame with twin mono-katanas—decapitating Vercingetorix in a single cross-blade strike, calmly answering “I know.” when told they didn’t have to fight, deflecting every bullet, and skewering Houston before stalking the fleeing crew across the cathedral to Pont au Double.',
  },
  {
    id: 'hades_extraction_pact',
    category: 'faction',
    title: 'Hades [ONLINE] — Baystate City Summons',
    summary:
      'Breaking silence through the chat window embedded inside Skye’s virus minutes after Notre Dame burned, netrunner Hades revealed NanoDigital is behind PROJECT: Athena and challenged the hunted Renegades to find her in Baystate City—leaving Pliskin to call Air-Rich for a no-questions-asked flight across the Atlantic.',
  },
  {
    id: 'neo_jacobins_exile',
    category: 'faction',
    title: 'The Neo-Jacobins (Marcus’s Paris Crew)',
    summary:
      'A tight-knit Paris street gang formed by Marcus and his “amis” (Elise, Dominique, Jean, Ralph, Guy, and Louie)—originally funding petty rebellion by salvaging discarded implants. Caught in the EU crackdown after Notre Dame, the crew fled to Germany to lay low with Elise’s grandmother while Dominique remains out on parole.',
  },
  {
    id: 'baystate_city_megacity',
    category: 'location',
    title: 'Baystate City (World’s First Megacity)',
    summary:
      'A colossal east-coast sprawl swallowing Massachusetts from the Atlantic docks of East Marina and New Harbor’s self-contained Megatower out to the western Badlands. Home to NanoDigital’s global headquarters at the center of Corporate Centre, dense skyscraper medical blocks, decaying Old Boston, and Little China’s pre-corporate pedestrian alleys.',
  },
  {
    id: 'gang_maelstrom',
    category: 'faction',
    title: 'Maelstrom (Baystate Borg Fanatics)',
    summary:
      'Hyper-augmented industrial cyber-gang infamous for ripping out their own faces for red multi-optic sensor arrays, hijacking corporate shipments, and flirting openly with cyberpsychosis.',
  },
  {
    id: 'gang_bozos',
    category: 'faction',
    title: 'The Bozos (Biosculpted Prank Killers)',
    summary:
      'A deeply unhinged biosculpted clown gang haunting Baystate’s alleys and transit corridors. Their idea of a street prank runs straight through acid seltzers, booby-trapped payphones, and lethal ambushes.',
  },
  {
    id: 'gang_tyger_claws',
    category: 'faction',
    title: 'Tyger Claws (Japantown Syndicate)',
    summary:
      'A territorial, razor-disciplined street syndicate running clubs, protection rackets, and neon bike crews across Japantown. High-end hardware, zero patience for outsiders.',
  },
  {
    id: 'gang_weng_fang_tong',
    category: 'faction',
    title: 'Weng Fang Tong (Little China Cartel)',
    summary:
      'A ruthless organized crime cartel entrenched in Little China’s gambling dens, loan-sharking rings, and coercive trafficking joints—locked in a bitter turf struggle over the district.',
  },
  {
    id: 'gang_princess',
    category: 'faction',
    title: 'Princess’s Gang',
    summary:
      'Led by the sharp-tongued street boss Princess, this fast-growing crew protects sex workers across Baystate City, hates corporations, and recently planted an outpost in Little China’s Hong Kong Market. Ruthless if crossed—but far saner than the rest of the street.',
  },
  {
    id: 'dexter_deshawn',
    category: 'person',
    title: 'Dexter DeShawn (Baystate Fixer)',
    summary:
      'A smooth-talking, heavyweight fixer recently returned to Baystate City after time off the grid. Well-connected across black-market networks from Massachusetts to Paris’s La Pitt, always hunting hungry crews for high-payout corporate gigs.',
  },
  {
    id: 'flathead_bot',
    category: 'tech',
    title: 'Flathead Recon Spider-Bot',
    summary:
      'A compact military-grade spider-bot engineered to crawl ventilation shafts, bypass physical locks, and jack directly into closed corporate subnets—highly prized by fixers planning high-security hotel or vault heists.',
  },
  {
    id: 'back_alley_brawlers',
    category: 'faction',
    title: 'Back Alley Brawlers & Slaughterhouse',
    summary:
      'Originally street vigilantes formed after the psychotic Slaughterhouse gang massacred a Baystate subway station, the Brawlers rotted into a brutal forced trafficking ring—until their leader’s abused partner killed him and rebuilt the syndicate into Princess’s Gang.',
  },
  {
    id: 'grand_illusion_club',
    category: 'location',
    title: 'The Grand Illusion (Medical Center)',
    summary:
      'One of the hottest rock clubs on the East Coast, tucked into Medical Center’s neon core. Famously strict weapon-check trust policy at the door—rumored to have been quietly bankrolled decades ago by rock legends Johnny Silverhand and Kerry Eurodyne.',
  },
  {
    id: 'short_circuit_bar',
    category: 'location',
    title: 'Short Circuit (Argus Inc. Rooftop Bar)',
    summary:
      'A dimly lit, rain-lashed rooftop bar perched above Argus Inc. in Medical Center where Baystate City’s working netrunners drink off the clock. Known for lukewarm synth-whiskey, chilled ice-bath booths in the back, and a strict house rule: leave your decks holstered on the floor.',
  },
  {
    id: 'livewire_bartender',
    category: 'person',
    title: 'Livewire (Owner of Short Circuit)',
    summary:
      'A smooth, jazzy veteran ex-runner who traded deep-dives for bartending above Argus Inc. Pours slow, speaks easy, and actually knows Hades in person—growing quietly worried ever since she vanished off the net-forums around the start of the year.',
  },
];

export const LORE_BY_ID: Record<string, LoreEntry> = Object.fromEntries(
  LORE_ENTRIES.map((entry) => [entry.id, entry]),
);
