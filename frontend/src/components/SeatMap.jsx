import { useMemo } from 'react';
import { tierForSeat } from '../utils/seatLayout';
import { EmptyState } from './EmptyState';
import { LoadingSpinner } from './LoadingSpinner';

export function SeatMap({
  allSeats = [],
  availableIdsSet,
  selectedSeatIds = [],
  seatLayoutConfig = null,
  promoSeatNumber = null,
  friendSeatOwners = new Map(),
  loading = false,
  error = false,
  onToggleSeat,
}) {
  const configuredBlockedCodes = useMemo(
    () => new Set((seatLayoutConfig?.blockedSeats || []).map((c) => String(c).toUpperCase())),
    [seatLayoutConfig]
  );

  const selectedSet = useMemo(() => new Set(selectedSeatIds), [selectedSeatIds]);

  const rows = useMemo(() => {
    const grouped = {};
    allSeats.forEach((seat) => {
      const r = seat.row || seat.seatNumber?.charAt(0) || '?';
      if (!grouped[r]) grouped[r] = [];
      grouped[r].push(seat);
    });
    return Object.keys(grouped)
      .sort()
      .map((rowKey) => ({
        rowKey,
        seats: [...grouped[rowKey]].sort((a, b) => (a.col || 0) - (b.col || 0)),
      }));
  }, [allSeats]);

  if (loading) {
    return (
      <div className="seat-map" id="seat-map">
        <LoadingSpinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="seat-map" id="seat-map">
        <EmptyState message="Could not load seats" />
      </div>
    );
  }

  const hasConfiguredTiers = Boolean(seatLayoutConfig?.tiers?.length);

  return (
    <div
      className={`seat-map${hasConfiguredTiers ? ' has-configured-tiers' : ''}`}
      id="seat-map"
    >
      {rows.map(({ rowKey, seats }) => {
        const rowTier = (seatLayoutConfig?.tiers || []).find((tier) =>
          (tier.rows || []).some((r) => String(r).toUpperCase() === rowKey.toUpperCase())
        );

        return (
          <div key={rowKey} className="seat-row" data-tier={rowTier?.tierId || ''}>
            <span className="seat-row-label">{rowKey}</span>

            {seats.map((seat) => {
              const isAvailable = availableIdsSet.has(seat.id);
              const isSelected = selectedSet.has(seat.id);
              const tier = tierForSeat(seat, seatLayoutConfig);
              const seatCode = String(seat.seatNumber || `${rowKey}${seat.col || ''}`).toUpperCase();
              const isPromoSeat = seatCode === String(promoSeatNumber || '').trim().toUpperCase();
              const owners = friendSeatOwners.get(seatCode) || [];
              const isBlocked = configuredBlockedCodes.has(seatCode);

              const stateClass = isBlocked
                ? 'blocked'
                : isSelected
                  ? 'selected'
                  : isAvailable
                    ? 'available'
                    : 'booked';

              const hasAisle =
                seat.col === Number(tier?.aisleAfterColumn) ||
                (tier?.aislesAfterColumns || []).map(Number).includes(Number(seat.col));

              const style =
                tier?.color && /^#[0-9a-f]{6}$/i.test(tier.color)
                  ? { '--seat-tier-color': tier.color }
                  : undefined;

              return (
                <button
                  key={seat.id}
                  type="button"
                  className={`seat ${stateClass}${isPromoSeat ? ' promo-seat' : ''}${owners.length ? ' friend-seat' : ''}${hasAisle ? ' aisle-after' : ''}`}
                  style={style}
                  disabled={!isAvailable || isBlocked}
                  aria-label={`${seatCode}, ${isBlocked ? 'unavailable' : isAvailable ? 'available' : 'booked'}${isPromoSeat ? ', ₹1 special ticket' : ''}${tier ? `, ${tier.name}` : ''}`}
                  title={
                    [isPromoSeat ? '₹1 special ticket' : '', owners.length ? `Friend preference: ${owners.join(', ')} (not reserved)` : '']
                      .filter(Boolean).join(' · ') || undefined
                  }
                  onClick={() => isAvailable && !isBlocked && onToggleSeat?.(seat)}
                >
                  {seat.col || seat.seatNumber}
                </button>
              );
            })}

            <span className="seat-row-label">{rowKey}</span>
          </div>
        );
      })}
    </div>
  );
}
