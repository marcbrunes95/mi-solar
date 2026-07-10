import { describe, it, expect } from 'vitest';
import { NORM } from '../src/state.js';

describe('NORM (taula PGOU marc 2025 sobre 820,56 m2)', () => {
  it('valors oficials', () => {
    expect(NORM.areaSolar).toBe(820.56);
    expect(NORM.ocupMax).toBe(164.11);
    expect(NORM.edifRatio).toBe(0.30);
    expect(NORM.edifMax).toBe(246.17);
    expect(NORM.espaiLliure).toBe(287.20);
  });
});
