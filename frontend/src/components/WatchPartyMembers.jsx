import { useEffect, useState } from 'react';
import { WatchPartyAPI } from '../api';

export function WatchPartyMembers({
  members = [],
  currentUserId,
  groupId,
  onSaveRsvp,
  onInvitesSent,
  onNotice,
}) {
  const me = members.find((m) => Number(m.userId) === Number(currentUserId));
  const isHost = me?.role === 'HOST';

  const [rsvpStatus, setRsvpStatus] = useState('GOING');
  const [seatPreference, setSeatPreference] = useState('');
  const [savingRsvp, setSavingRsvp] = useState(false);

  const [friendQuery, setFriendQuery] = useState('');
  const [friendResults, setFriendResults] = useState([]);
  const [friendMessage, setFriendMessage] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [sendingInvites, setSendingInvites] = useState(false);

  useEffect(() => {
    if (me) {
      setRsvpStatus(me.rsvpStatus || 'GOING');
      setSeatPreference(me.selectedSeats?.join(', ') || '');
    }
  }, [me?.rsvpStatus, me?.selectedSeats?.join(', ')]);

  useEffect(() => {
    setSelectedIds([]);
    setFriendQuery('');
    setFriendResults([]);
    setFriendMessage('');
  }, [groupId]);

  useEffect(() => {
    const q = friendQuery.trim();
    if (!isHost) return;
    if (q.length < 2) {
      setFriendResults([]);
      setFriendMessage(q.length > 0 ? 'Type at least 2 characters to find users.' : '');
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const friends = await WatchPartyAPI.searchUsers(q);
        if (cancelled) return;
        const list = Array.isArray(friends) ? friends : [];
        setFriendResults(list);
        setFriendMessage(list.length === 0 ? 'No matching Tixify users.' : '');
      } catch (error) {
        if (!cancelled) {
          setFriendResults([]);
          setFriendMessage(error.message || 'Search failed.');
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [friendQuery, isHost]);

  const handleRsvpSubmit = async (event) => {
    event.preventDefault();
    setSavingRsvp(true);
    try {
      const selectedSeats = seatPreference
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
      await onSaveRsvp({ rsvpStatus, selectedSeats });
    } finally {
      setSavingRsvp(false);
    }
  };

  const toggleFriend = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSendInvites = async () => {
    if (!groupId || selectedIds.length === 0) return;
    setSendingInvites(true);
    try {
      await WatchPartyAPI.invite(groupId, { recipientUserIds: selectedIds });
      setSelectedIds([]);
      setFriendQuery('');
      setFriendResults([]);
      setFriendMessage('Invitations sent.');
      onInvitesSent?.();
    } catch (error) {
      onNotice?.(error.message, 'error');
    } finally {
      setSendingInvites(false);
    }
  };

  return (
    <section className="watch-party-panel watch-party-members-panel">
      <div className="watch-party-panel-heading">
        <div>
          <p className="eyebrow">THE SQUAD</p>
          <h3>
            Members{' '}
            <span id="member-count" className="watch-party-count">
              {members.length}
            </span>
          </h3>
        </div>
      </div>

      <div id="group-members" className="watch-party-members">
        {members.map((member) => (
          <div key={member.userId} className="watch-party-member">
            <span className="watch-party-avatar">
              {(member.displayName || '?').slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{member.displayName}</strong>
              <small>
                {member.role === 'HOST' ? 'Host' : 'Member'} · {member.rsvpStatus}
              </small>
              {member.selectedSeats?.length > 0 && (
                <small>Seat preference: {member.selectedSeats.join(', ')}</small>
              )}
            </div>
            <span
              className={`watch-party-rsvp-pill ${String(member.rsvpStatus || '').toLowerCase()}`}
            >
              {member.rsvpStatus}
            </span>
          </div>
        ))}
      </div>

      <form id="rsvp-form" className="watch-party-rsvp-form" onSubmit={handleRsvpSubmit}>
        <label>
          Your RSVP
          <select
            id="rsvp-status"
            value={rsvpStatus}
            onChange={(e) => setRsvpStatus(e.target.value)}
          >
            <option value="GOING">Going</option>
            <option value="MAYBE">Maybe</option>
            <option value="DECLINED">Can't go</option>
          </select>
        </label>
        <label>
          Seat preference <span className="watch-party-muted">(optional, not reserved)</span>
          <input
            id="seat-preference"
            maxLength={80}
            placeholder="A1, A2"
            value={seatPreference}
            onChange={(e) => setSeatPreference(e.target.value)}
          />
        </label>
        <button className="btn btn-outline" type="submit" disabled={savingRsvp}>
          {savingRsvp ? 'Saving…' : 'Save my plan'}
        </button>
      </form>

      <div className="watch-party-invite-box" hidden={!isHost}>
        <h3>Invite Tixify friends</h3>
        <input
          id="friend-search"
          type="search"
          minLength={2}
          placeholder="Search name or email"
          value={friendQuery}
          onChange={(e) => setFriendQuery(e.target.value)}
        />
        <div id="friend-results" className="watch-party-friend-results">
          {friendResults.length > 0 ? (
            friendResults.map((friend) => {
              const id = Number(friend.id);
              return (
                <label key={id} className="watch-party-friend">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(id)}
                    onChange={() => toggleFriend(id)}
                  />
                  <span>{friend.name}</span>
                </label>
              );
            })
          ) : friendMessage ? (
            <p className="watch-party-muted">{friendMessage}</p>
          ) : null}
        </div>
        <button
          id="send-invites"
          className="btn btn-primary"
          type="button"
          disabled={selectedIds.length === 0 || sendingInvites}
          onClick={handleSendInvites}
        >
          Send selected invites
        </button>
      </div>
    </section>
  );
}
