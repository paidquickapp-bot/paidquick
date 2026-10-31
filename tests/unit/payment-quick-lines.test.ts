import { describe, expect, it } from 'vitest';
import { splitPaymentInstructions } from '@/lib/pdf/invoice-layout';

describe('quick', () => {
  it('parses', () => {
    const r = splitPaymentInstructions(
      'Venmo @TestLawn\nZelle: 904-555-0142\nCash App - $test\nThanks for your business!',
    );
    expect(r.instructions.map((i) => `${i.label}=${i.value}`)).toEqual([
      'Venmo=@TestLawn',
      'Zelle=904-555-0142',
      'Cash App=$test',
    ]);
    expect(r.notes).toBe('Thanks for your business!');
  });
});
