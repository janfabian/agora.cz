import { assertEquals, assert, assertStringIncludes } from 'jsr:@std/assert@1';
import {
  buildRequest,
  extractSpec,
  validateSpecInput,
  coerceLowSpec,
  getToolInput,
  isValidUserText,
  validCoord,
  SPEC_TOOL,
} from './spec.ts';

function promptText(r: ReturnType<typeof buildRequest>): string {
  const content = (r.messages[0] as { content: { type: string; text?: string }[] }).content;
  return content.find((b) => b.type === 'text')?.text ?? '';
}

// --- helper: odpověď Anthropic s tool_use blokem ---
function toolResponse(input: unknown) {
  return { content: [{ type: 'tool_use', name: 'submit_spec', input }] };
}

const goodInput = {
  workType: 'Výměna obkladů koupelny',
  scope: ['demontáž obkladu', 'položení nového obkladu'],
  materials: ['obklad 8 m²', 'lepidlo'],
  openQuestions: ['stav izolace?'],
  confidence: 'ok',
};

Deno.test('buildRequest — vynucuje strict tool a nese obrázek', () => {
  const r = buildRequest('BASE64DATA', 'image/jpeg', 'claude-sonnet-5');
  assertEquals(r.model, 'claude-sonnet-5');
  assertEquals(r.tool_choice, { type: 'tool', name: 'submit_spec' });
  assertEquals(r.output_config, { effort: 'low' });
  assertEquals(r.tools[0], SPEC_TOOL);
  const content = (r.messages[0] as { content: unknown[] }).content;
  const img = content[0] as { type: string; source: { data: string; media_type: string } };
  assertEquals(img.type, 'image');
  assertEquals(img.source.data, 'BASE64DATA');
  assertEquals(img.source.media_type, 'image/jpeg');
});

Deno.test('buildRequest — user text jde do promptu jako neověřený kontext', () => {
  const r = buildRequest('B', 'image/jpeg', 'claude-sonnet-5', 'low', 'teče odpad pod umyvadlem');
  const t = promptText(r);
  assertStringIncludes(t, 'teče odpad pod umyvadlem');
  assertStringIncludes(t, 'NEOVĚŘENÝ');
});

Deno.test('buildRequest — bez user textu prostý prompt (žádný prázdný kontext)', () => {
  const t = promptText(buildRequest('B', 'image/jpeg', 'claude-sonnet-5', 'low', ''));
  assert(!t.includes('NEOVĚŘENÝ'));
  assertStringIncludes(t, 'submit_spec');
});

Deno.test('validCoord — rozsah + zaokrouhlení na 3 desetiny, jinak null', () => {
  assertEquals(validCoord(50.0874766, -90, 90), 50.087);
  assertEquals(validCoord(14.4212355, -180, 180), 14.421);
  assertEquals(validCoord(-33.86882, -90, 90), -33.869);
  assertEquals(validCoord(200, -180, 180), null); // mimo rozsah
  assertEquals(validCoord(NaN, -90, 90), null);
  assertEquals(validCoord('50', -90, 90), null); // ne-číslo
  assertEquals(validCoord(null, -90, 90), null);
});

Deno.test('isValidUserText — min 3 / max 500 po ořezu', () => {
  assert(isValidUserText('abc'));
  assert(!isValidUserText('ab'));
  assert(!isValidUserText('  '));
  assert(!isValidUserText('a'.repeat(501)));
  assert(isValidUserText('a'.repeat(500)));
  assert(!isValidUserText(123 as unknown as string));
});

Deno.test('extractSpec — validní tool_use', () => {
  const res = extractSpec(toolResponse(goodInput));
  assert(res.ok);
  if (res.ok) {
    assertEquals(res.spec.workType, 'Výměna obkladů koupelny');
    assertEquals(res.spec.scope.length, 2);
    assertEquals(res.spec.confidence, 'ok');
  }
});

Deno.test('extractSpec — confidence=low → low_confidence', () => {
  const res = extractSpec(toolResponse({ ...goodInput, confidence: 'low' }));
  assertEquals(res, { ok: false, reason: 'low_confidence' });
});

Deno.test('extractSpec — bez tool_use bloku', () => {
  const res = extractSpec({ content: [{ type: 'text', text: 'nazdar' }] });
  assertEquals(res, { ok: false, reason: 'no_tool_use' });
});

Deno.test('extractSpec — nesmyslná odpověď → parse_error', () => {
  assertEquals(extractSpec(null), { ok: false, reason: 'parse_error' });
  assertEquals(extractSpec({}), { ok: false, reason: 'parse_error' });
});

Deno.test('validateSpecInput — prázdný workType/scope → low_confidence (nefabrikovat)', () => {
  assertEquals(validateSpecInput({ ...goodInput, workType: '' }), { ok: false, reason: 'low_confidence' });
  assertEquals(validateSpecInput({ ...goodInput, scope: [] }), { ok: false, reason: 'low_confidence' });
});

Deno.test('validateSpecInput — čistí prázdné/ne-string položky', () => {
  const res = validateSpecInput({ ...goodInput, scope: ['ok', '', 3, '  ', 'druhý'] });
  assert(res.ok);
  if (res.ok) assertEquals(res.spec.scope, ['ok', 'druhý']);
});

Deno.test('coerceLowSpec — vždy confidence=low, snese částečná data', () => {
  const s = coerceLowSpec({ workType: 'Něco', scope: ['a'], materials: null, openQuestions: ['q'] });
  assertEquals(s.confidence, 'low');
  assertEquals(s.workType, 'Něco');
  assertEquals(s.materials, []);
  assertEquals(s.openQuestions, ['q']);
  // prázdný vstup nespadne
  const empty = coerceLowSpec(null);
  assertEquals(empty, { workType: '', scope: [], materials: [], openQuestions: [], confidence: 'low' });
});

Deno.test('getToolInput — vrátí surový vstup nebo null', () => {
  assertEquals(getToolInput(toolResponse(goodInput)), goodInput);
  assertEquals(getToolInput({ content: [] }), null);
  assertEquals(getToolInput(null), null);
});
