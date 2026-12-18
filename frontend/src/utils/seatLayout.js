export function parseSeatLayout(raw) {
  if (!raw) return null;
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return value && Array.isArray(value.tiers) ? value : null;
  } catch {
    return null;
  }
}

export function tierForSeat(seat, seatLayoutConfig) {
  return (
    (seatLayoutConfig?.tiers || []).find((tier) =>
      (tier.rows || []).some((row) => String(row).toUpperCase() === String(seat.row).toUpperCase())
    ) || null
  );
}

export function createsSingleSeatGap(candidate, allSeats, availableIdsSet, selectedIds) {
  const rowSeats = allSeats
    .filter((item) => item.row === candidate.row)
    .sort((a, b) => (a.col || 0) - (b.col || 0));

  const occupied = new Set(
    rowSeats.filter((item) => !availableIdsSet.has(item.id)).map((item) => Number(item.col))
  );

  const seatById = new Map(allSeats.map((s) => [s.id, s]));
  selectedIds
    .map((id) => seatById.get(id))
    .filter(Boolean)
    .forEach((item) => occupied.add(Number(item.col)));
  occupied.add(Number(candidate.col));

  return rowSeats.some((item) => {
    const column = Number(item.col);
    if (occupied.has(column) || !availableIdsSet.has(item.id)) return false;
    return occupied.has(column - 1) && occupied.has(column + 1);
  });
}

export function evaluateSeatSelection(selectedSeats, seatLayoutConfig, fallbackPrice = 0, promoSeatNumber = null) {
  const rules = seatLayoutConfig?.bookingRules || {};
  const minSeats = Math.max(1, Number(rules.minSeatsRequired) || 1);
  const maxSeats = Math.min(10, Number(rules.maxSeatsPerBooking) || 10);

  const selectedTiers = new Map();
  selectedSeats.forEach((seat) => {
    const tier = tierForSeat(seat, seatLayoutConfig);
    const key = tier?.tierId || '__default';
    selectedTiers.set(key, (selectedTiers.get(key) || 0) + 1);
  });

  const invalidTierCount = (seatLayoutConfig?.tiers || []).some((tier) => {
    const count = selectedTiers.get(tier.tierId) || 0;
    return (
      count > 0 &&
      (count < (Number(tier.minSeats) || 1) ||
        count > Math.min(maxSeats, Number(tier.maxSeats) || maxSeats))
    );
  });

  const validSelection =
    selectedSeats.length >= minSeats &&
    selectedSeats.length <= maxSeats &&
    !invalidTierCount &&
    (rules.allowCrossTierSelection !== false || selectedTiers.size <= 1);

  const promoCode = String(promoSeatNumber || '').trim().toUpperCase();
  const priceForSeat = (seat) =>
    String(seat.seatNumber || '').trim().toUpperCase() === promoCode && promoCode
      ? 1
      : Number(tierForSeat(seat, seatLayoutConfig)?.price ?? fallbackPrice ?? 0);
  const total = selectedSeats.reduce((sum, seat) => sum + priceForSeat(seat), 0);
  const prices = [
    ...new Set(selectedSeats.map(priceForSeat)),
  ];
  const seatCodes = selectedSeats
    .map((seat) => seat.seatNumber)
    .sort()
    .join(', ');

  return { validSelection, minSeats, maxSeats, total, prices, seatCodes };
}
