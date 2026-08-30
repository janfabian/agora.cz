// Doménové typy Agora MVP.

/**
 * Profesionální zadání vygenerované AI z fotky.
 * Jádro produktu — musí vypadat profesionálně a NIKDY nefabrikovat fakta.
 */
export interface AiSpec {
  /** Typ práce, např. "Výměna obkladů koupelny". */
  workType: string;
  /** Rozsah — konkrétní úkony vyčtené z fotky. */
  scope: string[];
  /** Materiál / rozměry — co je z fotky vidět (plocha, ks, stav povrchu). */
  materials: string[];
  /** Co z fotky nejde určit — otázky pro řemeslníka. */
  openQuestions: string[];
  /** Jistota AI. 'low' => v UI ukázat "uprav ručně", ne jako hotový fakt. */
  confidence: 'ok' | 'low';
}

export type JobStatus =
  | 'pending'
  | 'processing'
  | 'done'
  | 'error'
  | 'draft'
  | 'submitted';

export interface JobRequest {
  id: string;
  user_id: string;
  photos: string[];
  user_text: string | null;
  lat: number | null;
  lng: number | null;
  ai_spec: AiSpec | null;
  edited_spec: AiSpec | null;
  status: JobStatus;
  error: string | null;
  created_at: string;
  updated_at: string;
}
