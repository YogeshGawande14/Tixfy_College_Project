import { useMemo, useState } from 'react';
import { CityPicker } from './CityPicker';
import { CrowdBadge } from './CrowdBadge';
import { EmptyState } from './EmptyState';
import { LoadingSpinner } from './LoadingSpinner';

function getTodayLocalIso() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

function isUpcoming(show) {
  if (!show.showDate || !show.startTime) return false;
  const startsAt = new Date(`${show.showDate}T${show.startTime}`);
  return Number.isFinite(startsAt.getTime()) && startsAt.getTime() >= Date.now();
}

export function ShowSelector({
  shows = [],
  cities = [],
  selectedCity,
  onSelectCity,
  loading = false,
  error = false,
  onSelectShow,
  pauseCrowdRefresh = false,
}) {
  const [dateFilter, setDateFilter] = useState('');
  const today = useMemo(() => getTodayLocalIso(), []);

  const filteredShows = useMemo(() => {
    const cityId = selectedCity?.id ? String(selectedCity.id) : '';
    return shows
      .filter((show) => {
        const showCityId = show.screen?.theater?.city?.id;
        return (
          isUpcoming(show) &&
          (!cityId || String(showCityId) === cityId) &&
          (!dateFilter || show.showDate === dateFilter)
        );
      })
      .sort(
        (left, right) =>
          left.showDate.localeCompare(right.showDate) ||
          left.startTime.localeCompare(right.startTime)
      );
  }, [shows, selectedCity?.id, dateFilter, today]);

  const emptyMessage = dateFilter
    ? `No showtimes on ${dateFilter}. Choose another date or view all dates.`
    : selectedCity?.id
      ? `No upcoming shows in ${selectedCity.name || 'this city'}. Try another city or check back soon.`
      : 'No upcoming shows are available yet. Please check back soon.';

  return (
    <>
      <div className="show-browser-heading">
        <div>
          <p className="eyebrow">PLAN YOUR VISIT</p>
          <h2 className="section-title">Showtimes near you</h2>
        </div>
        <div className="show-browser-filters">
          <label htmlFor="show-city-filter">City</label>
          <div id="show-city-filter">
            <CityPicker
              cities={cities}
              selectedId={selectedCity?.id || ''}
              onSelect={onSelectCity}
              allLabel="All cities"
              ariaLabel="Filter showtimes by city"
            />
          </div>
          <label htmlFor="show-date-filter">Date</label>
          <input
            type="date"
            id="show-date-filter"
            min={today}
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          <button
            type="button"
            className="btn btn-sm btn-outline"
            id="clear-show-date"
            onClick={() => setDateFilter('')}
          >
            All dates
          </button>
        </div>
      </div>

      <div id="shows-list" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <EmptyState message="Could not load showtimes. Please retry." />
        ) : filteredShows.length === 0 ? (
          <EmptyState message={emptyMessage} />
        ) : (
          filteredShows.map((s) => (
            <div key={s.id} className="show-card">
              <div className="show-info">
                <h4>
                  {s.screen?.theater?.name || 'Theater'} - {s.screen?.name || 'Screen'}
                </h4>
                <p>
                  Date: {s.showDate} &nbsp; Time: {s.startTime}
                  {s.endTime ? ` - ${s.endTime}` : ''}
                </p>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {s.screen?.theater?.city?.name || ''} · {s.screen?.theater?.address || ''}
                </p>
                <CrowdBadge showId={s.id} active={!pauseCrowdRefresh} />
              </div>
              <div className="show-meta">
                <div className="price">₹{s.ticketPrice || 0}</div>
                {s.promoSeatNumber && <small className="promo-seat-note">One seat per show for ₹1</small>}
                <button
                  type="button"
                  className="btn btn-sm btn-primary"
                  style={{ marginTop: '0.5rem' }}
                  onClick={() => onSelectShow(s)}
                >
                  Select Seats
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  );
}
