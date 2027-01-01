import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSeatSelection } from './seatLayout.js';

test('promo seat is ₹1 while other selected seats keep their normal price', () => {
  const seats = [
    { id: 1, seatNumber: 'A1', row: 'A', col: 1 },
    { id: 2, seatNumber: 'A2', row: 'A', col: 2 },
  ];
  const result = evaluateSeatSelection(seats, null, 250, 'a1');

  assert.equal(result.total, 251);
  assert.deepEqual(result.prices.sort((a, b) => a - b), [1, 250]);
});

test('seat prices still follow configured tiers outside the promo seat', () => {
  const seats = [
    { id: 1, seatNumber: 'A1', row: 'A', col: 1 },
    { id: 2, seatNumber: 'B1', row: 'B', col: 1 },
  ];
  const layout = { tiers: [
    { tierId: 'front', rows: ['A'], price: 200 },
    { tierId: 'premium', rows: ['B'], price: 350 },
  ] };
  const result = evaluateSeatSelection(seats, layout, 250, 'A1');

  assert.equal(result.total, 351);
  assert.deepEqual(result.prices.sort((a, b) => a - b), [1, 350]);
});
