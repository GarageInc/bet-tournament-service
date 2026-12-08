/** Pure helpers mirroring SimService demo amounts — keeps totals unique. */

const seatBase = [11, 29, 47] as const;

function demoWinAmount(seat: number, i: number): number {
  return seatBase[seat] + i * 7 + seat * 3;
}

describe('demo seed amounts', () => {
  it('does not produce identical seat totals for a quick demo', () => {
    const count = 9;
    const totals = [0, 0, 0];
    const rollbackAt = Math.floor(count / 2);

    for (let i = 0; i < count; i++) {
      const seat = i % 3;
      const points = demoWinAmount(seat, i); // USD-equivalent proxy for uniqueness
      if (i === rollbackAt) continue;
      totals[seat] += points;
    }

    expect(new Set(totals).size).toBe(3);
  });

  it('keeps unique totals across two back-to-back demos (different seats)', () => {
    const run = () => {
      const totals = [0, 0, 0];
      for (let i = 0; i < 9; i++) {
        const seat = i % 3;
        if (i === 4) continue;
        totals[seat] += demoWinAmount(seat, i);
      }
      return totals;
    };
    // Same formula each run by design; uniqueness is across seats, not across runs.
    expect(new Set(run()).size).toBe(3);
    expect(run()).toEqual(run());
  });
});
