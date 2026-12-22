export function validateAndBuildTierLayout(
  tierRows,
  totalSeats,
  bookingRules,
  blockedSeats = []
) {
  if (!tierRows.length) {
    return {
      error: '',
      summary: 'No custom row prices. The show’s base ticket price will be used.',
      seatLayoutJson: null,
    };
  }

  const tiers = [];
  const usedRows = new Set();
  let count = 0;
  let error = '';

  tierRows.forEach((row, index) => {
    const name = (row.name || '').trim();
    const rows = String(row.rowsText || '')
      .split(/[\s,]+/)
      .map((v) => v.trim().toUpperCase())
      .filter(Boolean);
    const seatsPerRow = Number(row.seatsPerRow);
    const price = Number(row.price);
    const color = /^#[0-9a-f]{6}$/i.test(row.color || '') ? row.color : '#2563eb';

    if (
      !name ||
      !rows.length ||
      !Number.isInteger(seatsPerRow) ||
      seatsPerRow < 1 ||
      seatsPerRow > 30 ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      error ||=
        'Complete each price section with a name, row labels, seat count, and price.';
    }
    if (rows.some((r) => !/^[A-Z]{1,3}$/.test(r))) {
      error ||= 'Use row labels made from letters, such as A, B, or AA.';
    }
    if (rows.some((r) => usedRows.has(r))) {
      error ||= 'Each screen row can belong to only one price section.';
    }

    rows.forEach((r) => usedRows.add(r));
    count += rows.length * (Number.isInteger(seatsPerRow) ? seatsPerRow : 0);
    tiers.push({
      tierId: `section-${index + 1}`,
      name,
      price,
      color,
      rows,
      seatsPerRow,
      minSeats: 1,
      maxSeats: 10,
    });
  });

  const capacity = Number(totalSeats);
  if (capacity && count !== capacity) {
    error ||= `These rows add up to ${count} seats; this screen is set to ${capacity}. Adjust the row sections to match.`;
  }

  const names = tiers.map((t) => t.name.toLocaleLowerCase());
  if (new Set(names).size !== names.length) {
    error ||= 'Give each price section a different name.';
  }

  const seatLayoutJson = JSON.stringify({ tiers, bookingRules, blockedSeats });
  const summary =
    error ||
    `${tiers.length} price section${tiers.length === 1 ? '' : 's'} · ${count} seats configured. Prices are checked again at checkout.`;

  return { error, summary, seatLayoutJson };
}

export function ScreenTierEditor({
  tierRows,
  totalSeats,
  bookingRules,
  blockedSeats,
  onAddRow,
  onUpdateRow,
  onRemoveRow,
}) {
  const { error, summary } = validateAndBuildTierLayout(
    tierRows,
    totalSeats,
    bookingRules,
    blockedSeats
  );

  return (
    <div className="form-group">
      <label>Seat rows and prices</label>
      <p className="portal-form-hint">
        Create price sections and assign rows. Rows in the same section share its ticket price.
      </p>

      <div id="theatre-screen-tier-editor" className="screen-tier-editor" aria-live="polite">
        {tierRows.map((row, index) => (
          <div key={row.key} className="screen-tier-row">
            <div className="screen-tier-fields">
              <label>
                Section name
                <input
                  className="screen-tier-name"
                  maxLength={40}
                  placeholder="Premium"
                  value={row.name}
                  onChange={(e) => onUpdateRow(index, 'name', e.target.value)}
                  required
                />
              </label>
              <label>
                Rows
                <input
                  className="screen-tier-rows"
                  placeholder="A, B"
                  value={row.rowsText}
                  onChange={(e) => onUpdateRow(index, 'rowsText', e.target.value)}
                  required
                />
              </label>
              <label>
                Seats in each row
                <input
                  className="screen-tier-seats"
                  type="number"
                  min={1}
                  max={30}
                  value={row.seatsPerRow}
                  onChange={(e) => onUpdateRow(index, 'seatsPerRow', e.target.value)}
                  required
                />
              </label>
              <label>
                Price per seat (₹)
                <input
                  className="screen-tier-price"
                  type="number"
                  min={1}
                  max={100000}
                  step="0.01"
                  placeholder="250"
                  value={row.price}
                  onChange={(e) => onUpdateRow(index, 'price', e.target.value)}
                  required
                />
              </label>
              <label>
                Seat color
                <input
                  className="screen-tier-color"
                  type="color"
                  value={/^#[0-9a-f]{6}$/i.test(row.color || '') ? row.color : '#2563eb'}
                  aria-label={`${row.name || 'Section'} seat color`}
                  onChange={(e) => onUpdateRow(index, 'color', e.target.value)}
                />
              </label>
            </div>
            <button
              className="btn btn-outline btn-sm screen-tier-remove"
              type="button"
              aria-label="Remove price section"
              onClick={() => onRemoveRow(index)}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div className="screen-tier-toolbar">
        <button
          className="btn btn-outline btn-sm"
          id="add-screen-tier"
          type="button"
          onClick={onAddRow}
        >
          Add price section
        </button>
        <span
          id="screen-tier-summary"
          className={`portal-form-hint${error ? ' is-error' : ''}`}
        >
          {summary}
        </span>
      </div>
    </div>
  );
}
