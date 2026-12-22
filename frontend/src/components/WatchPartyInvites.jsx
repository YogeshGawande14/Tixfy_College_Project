export function WatchPartyInvites({
  invites = [],
  error = '',
  loading = false,
  onRefresh,
  onRespond,
}) {
  return (
    <section className="watch-party-panel">
      <div className="watch-party-panel-heading">
        <div>
          <p className="eyebrow">YOUR INVITATIONS</p>
          <h2>
            Pending invites{' '}
            <span id="pending-count" className="watch-party-count">
              {invites.length}
            </span>
          </h2>
        </div>
        <button
          className="btn btn-sm btn-outline"
          id="refresh-invites"
          type="button"
          onClick={onRefresh}
        >
          Refresh
        </button>
      </div>

      <div id="pending-invites" className="watch-party-invites">
        {loading ? (
          <p className="watch-party-muted">Loading invitations…</p>
        ) : error ? (
          <p className="watch-party-muted">{error}</p>
        ) : invites.length === 0 ? (
          <p className="watch-party-muted">No pending invites right now.</p>
        ) : (
          invites.map((invite) => (
            <article key={invite.inviteId} className="watch-party-invite">
              <div>
                <strong>{invite.senderName}</strong>
                <span>
                  {' '}
                  invited you to <b>{invite.groupName}</b>
                </span>
                <small>
                  {invite.movieTitle} · code {invite.groupCode}
                </small>
              </div>
              <div className="watch-party-invite-actions">
                <button
                  className="btn btn-sm btn-primary"
                  type="button"
                  onClick={() => onRespond(invite.inviteId, 'ACCEPTED')}
                >
                  Accept &amp; join
                </button>
                <button
                  className="btn btn-sm btn-outline"
                  type="button"
                  onClick={() => onRespond(invite.inviteId, 'DECLINED')}
                >
                  Decline
                </button>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
