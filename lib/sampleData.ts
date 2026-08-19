import type { AiSpec, JobRequest } from './types';

// Ukázková data odpovídající mockupu (Agora Mockups.dc.html).
// Nahradí se reálnými daty ze Supabase, až bude napojený backend (T2/T4).

export const sampleSpec: AiSpec = {
  workType: 'Rekonstrukce koupelny — obklady, podlaha a sanita',
  scope: [
    'Demontáž stávajících obkladů a dlažby',
    'Nová hydroizolace sprchového koutu',
    'Obklad stěn do výšky 2,1 m, dlažba na celou podlahu',
    'Výměna umyvadla, baterie a WC',
  ],
  materials: [
    'Obklad 30×60 cm, matný — dodá zadavatel',
    'Lepidlo, spárovací hmota, hydroizolační stěrka — řemeslník',
  ],
  openQuestions: [
    'Zvládnete i odvoz a likvidaci suti?',
    'Je v ceně přesun sanity nebo jen výměna na místě?',
    'Kdy nejdřív máte volnou kapacitu?',
  ],
  confidence: 'ok',
};

export const sampleLowConfidenceSpec: AiSpec = {
  workType: 'Rekonstrukce koupelny — obklady a sanita',
  // Řádky končící „?" jsou místa, kde si AI nebyla jistá → v UI dostanou DOPLNIT.
  scope: [
    'Demontáž obkladů a dlažby',
    'Obklad stěn do výšky cca 2 m?',
    'Stav rozvodů vody a odpadu neznámý?',
  ],
  materials: [],
  openQuestions: [
    'Zvládnete i odvoz a likvidaci suti?',
    'Je v ceně přesun sanity nebo jen výměna na místě?',
    'Kdy nejdřív máte volnou kapacitu?',
  ],
  confidence: 'low',
};

export interface RequestListItem {
  id: string;
  title: string;
  meta: string;
  accent?: boolean; // meta zvýrazněná akcentem (koncept k doplnění)
}

export const sampleRequests: RequestListItem[] = [
  {
    id: '1',
    title: 'Rekonstrukce koupelny — obklady a sanita',
    meta: 'KONCEPT · 2 MÍSTA K DOPLNĚNÍ',
    accent: true,
  },
  { id: '2', title: 'Oprava praskliny na fasádě, štít domu', meta: 'ODESLÁNO · 12. 8.' },
  { id: '3', title: 'Výměna zásuvek v kuchyni (4 ks)', meta: 'ODESLÁNO · 4. 8.' },
  { id: '4', title: 'Nová podlaha v ložnici, vinyl', meta: 'KONCEPT · 1. 8.' },
];

// Typový placeholder, až se napojí Supabase.
export const emptyRequests: JobRequest[] = [];
