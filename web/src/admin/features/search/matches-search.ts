/** Lowercase, without accents, so "elodie" finds "Élodie". */
function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

/**
 * Whether a record matches a free-text query: every word of the query must appear in one of the
 * fields. An empty query matches everything.
 */
export function matchesSearch(
  query: string,
  fields: readonly (string | null | undefined)[],
): boolean {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = normalize(fields.filter(Boolean).join('\n'));
  return terms.every((term) => haystack.includes(term));
}
