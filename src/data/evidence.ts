import type { EvidenceItem, LoreEntry } from '@/core/Types';

export const EVIDENCE_LIST: EvidenceItem[] = [
  // ================= CH. 1 — THE GRIZZLY GROTTO =================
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
    title: '3. Damian’s Corpse — Unfinished Bio-Tech Virus Transfer',
    detail:
      'Before ENS assassins gunned him down beside the DJ stage, runaway programmer Damian forcibly jacked his cable into Skye’s neural port—dumping an unstable, unfinished bio-tech virus built against something called "Athena".',
    loreUnlocks: ['damian_hacker', 'project_athena'],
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

  // ================= CH. 2 — SUITES LA ROSIÈRE =================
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
      'A classified superweapon or AI that obsessed Damian in hiding. Sparse notes hint it was "his mistake"—and that the virus lodged in Skye’s head is the only weapon built to neutralize it.',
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
];

export const LORE_BY_ID: Record<string, LoreEntry> = Object.fromEntries(
  LORE_ENTRIES.map((entry) => [entry.id, entry]),
);
