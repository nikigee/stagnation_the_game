import type { EvidenceItem, LoreEntry } from '@/core/Types';

export const EVIDENCE_LIST: EvidenceItem[] = [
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
];

export const LORE_BY_ID: Record<string, LoreEntry> = Object.fromEntries(
  LORE_ENTRIES.map((entry) => [entry.id, entry]),
);
