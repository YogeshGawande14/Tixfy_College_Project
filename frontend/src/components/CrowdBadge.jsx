import { useEffect, useState } from 'react';
import { ShowAPI } from '../api';

function formatCrowd(occupancy) {
  if (!occupancy || occupancy.totalSeats <= 0) {
    return { className: 'crowd-badge crowd-unavailable', text: 'Crowd data unavailable' };
  }
  const percentage = Number(occupancy.occupancyPercentage || 0);
  if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    return { className: 'crowd-badge crowd-unavailable', text: 'Crowd data unavailable' };
  }
  const percentLabel = `${Number.isInteger(percentage) ? percentage : percentage.toFixed(1)}%`;
  const level = occupancy.crowdLevel;
  const messages = {
    LOW: `Low Crowd (${percentLabel} Full - Plenty of seats)`,
    MODERATE: `Moderate Crowd (${percentLabel} Full)`,
    HIGH: `High Crowd (${percentLabel} Full - Filling Fast)`,
    FULL: 'Housefull',
  };
  return {
    className: `crowd-badge crowd-${String(level || 'unavailable').toLowerCase()}`,
    text: messages[level] || 'Crowd data unavailable',
  };
}

export function CrowdBadge({ showId, active = true, id = undefined }) {
  const [state, setState] = useState({
    className: 'crowd-badge crowd-loading',
    text: 'Checking live crowd…',
  });

  useEffect(() => {
    if (!showId) {
      setState(formatCrowd(null));
      return;
    }
    if (!active) return;
    let cancelled = false;

    const fetchOccupancy = async () => {
      try {
        const occupancy = await ShowAPI.getOccupancy(showId);
        if (!cancelled) setState(formatCrowd(occupancy));
      } catch {
        if (!cancelled) setState(formatCrowd(null));
      }
    };

    setState({ className: 'crowd-badge crowd-loading', text: 'Checking live crowd…' });
    fetchOccupancy();
    const timer = setInterval(fetchOccupancy, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [showId, active]);

  return (
    <span id={id} className={state.className} aria-live="polite">
      {state.text}
    </span>
  );
}
