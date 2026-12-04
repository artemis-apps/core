import { describe, expect, it } from 'vitest';
import { matchesSearch } from '../../../../src/admin/features/search/matches-search';

describe('matchesSearch', () => {
  it('matches everything on an empty query', () => {
    expect(matchesSearch('  ', ['Ada Lovelace'])).toBe(true);
  });

  it('needs every word, in any field, ignoring case and accents', () => {
    const fields = ['Élodie Durand', 'elodie@example.com'];
    expect(matchesSearch('elodie EXAMPLE', fields)).toBe(true);
    expect(matchesSearch('elodie martin', fields)).toBe(false);
  });

  it('skips absent fields', () => {
    expect(matchesSearch('notes', ['Notes', null, undefined])).toBe(true);
  });
});
