import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MovieAPI, ShowAPI, WatchPartyAPI } from '../api';
import { Layout } from '../components';
import { WatchPartyChat } from '../components/WatchPartyChat';
import { WatchPartyInvites } from '../components/WatchPartyInvites';
import { WatchPartyMembers } from '../components/WatchPartyMembers';
import { WatchPartyPolls } from '../components/WatchPartyPolls';
import { useAuth } from '../context/AuthContext';

export function WatchPartiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { customerUser } = useAuth();

  const [groupCode, setGroupCode] = useState(() => searchParams.get('code') || '');
  const [notice, setNotice] = useState({ message: '', kind: 'info' });

  // Create / Join form state
  const [movies, setMovies] = useState([]);
  const [partyName, setPartyName] = useState('');
  const [selectedMovieId, setSelectedMovieId] = useState('');
  const [shows, setShows] = useState([]);
  const [showsPlaceholder, setShowsPlaceholder] = useState('Choose a movie first');
  const [loadingShows, setLoadingShows] = useState(false);
  const [selectedShowId, setSelectedShowId] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Invites
  const [invites, setInvites] = useState([]);
  const [loadingInvites, setLoadingInvites] = useState(true);
  const [invitesError, setInvitesError] = useState('');

  // Active group workspace
  const [groupState, setGroupState] = useState(null);
  const [messages, setMessages] = useState([]);
  const [polls, setPolls] = useState([]);
  const [pollsError, setPollsError] = useState('');
  const [syncText, setSyncText] = useState('Waiting for updates');
  const [syncError, setSyncError] = useState(false);

  const messageCursorRef = useRef(0);
  const refreshInFlightRef = useRef(false);
  const activeCodeRef = useRef(groupCode);

  useEffect(() => {
    activeCodeRef.current = groupCode;
  }, [groupCode]);

  const showNotice = useCallback((message, kind = 'info') => {
    setNotice({ message, kind });
  }, []);

  const loadInvites = useCallback(async () => {
    if (!customerUser?.id) return;
    try {
      const list = await WatchPartyAPI.pendingInvites();
      setInvites(Array.isArray(list) ? list : []);
      setInvitesError('');
    } catch (error) {
      setInvitesError(error.message || 'Could not load invitations.');
    } finally {
      setLoadingInvites(false);
    }
  }, [customerUser?.id]);

  const refreshGroup = useCallback(
    async (targetCode, silent = false) => {
      if (!targetCode) return false;
      if (refreshInFlightRef.current) return true;
      refreshInFlightRef.current = true;
      try {
        const state = await WatchPartyAPI.getState(targetCode);
        if (targetCode !== activeCodeRef.current) return false;
        setGroupState(state);

        const newMessages = await WatchPartyAPI.getMessages(
          targetCode,
          messageCursorRef.current || null
        );
        if (targetCode !== activeCodeRef.current) return false;

        if (Array.isArray(newMessages) && newMessages.length > 0) {
          setMessages((prev) => {
            const seen = new Set(prev.map((m) => Number(m.id)));
            const merged = [...prev];
            newMessages.forEach((m) => {
              const id = Number(m.id);
              if (!seen.has(id) && id > messageCursorRef.current) {
                merged.push(m);
                messageCursorRef.current = Math.max(messageCursorRef.current, id);
              }
            });
            return merged;
          });
        }

        setSyncText(
          `Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
        );
        setSyncError(false);
        if (!silent) showNotice('Watch Party loaded.', 'success');
        return true;
      } catch (error) {
        setSyncText('Reconnecting…');
        setSyncError(true);
        if (!silent) showNotice(error.message, 'error');
        return false;
      } finally {
        refreshInFlightRef.current = false;
      }
    },
    [showNotice]
  );

  const loadPolls = useCallback(async (targetCode) => {
    if (!targetCode) return;
    try {
      const list = await WatchPartyAPI.getPolls(targetCode);
      setPolls(Array.isArray(list) ? list : []);
      setPollsError('');
    } catch (error) {
      setPollsError(error.message || 'Could not load polls.');
    }
  }, []);

  const openGroup = useCallback(
    async (code) => {
      if (!code) return;
      if (activeCodeRef.current !== code) {
        messageCursorRef.current = 0;
        setMessages([]);
        setGroupState(null);
      }
      activeCodeRef.current = code;
      setGroupCode(code);
      await refreshGroup(code, false);
      await loadPolls(code);
    },
    [refreshGroup, loadPolls]
  );

  // Initial load: movies + invites + initial group if ?code= present
  useEffect(() => {
    if (!customerUser?.id) return;

    MovieAPI.getAll()
      .then((list) => setMovies(Array.isArray(list) ? list : []))
      .catch((error) => showNotice(`Could not load movies: ${error.message}`, 'error'));

    loadInvites();
    const inviteTimer = setInterval(() => {
      if (!document.hidden) loadInvites();
    }, 15000);

    if (groupCode) {
      openGroup(groupCode);
    }

    return () => clearInterval(inviteTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerUser?.id]);

  // Group polling timers
  useEffect(() => {
    if (!customerUser?.id || !groupCode) return;

    const refreshTimer = setInterval(() => {
      if (!document.hidden) refreshGroup(groupCode, true);
    }, 2500);
    const pollTimer = setInterval(() => {
      if (!document.hidden) loadPolls(groupCode);
    }, 5000);

    const onVisibility = () => {
      if (!document.hidden) {
        loadInvites();
        refreshGroup(groupCode, true);
        loadPolls(groupCode);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(refreshTimer);
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [customerUser?.id, groupCode, refreshGroup, loadPolls, loadInvites]);

  const handleMovieChange = async (movieId) => {
    setSelectedMovieId(movieId);
    setSelectedShowId('');
    setShows([]);
    if (!movieId) {
      setShowsPlaceholder('Choose a movie first');
      return;
    }
    setLoadingShows(true);
    setShowsPlaceholder('Loading showtimes…');
    try {
      const list = await ShowAPI.getByMovie(movieId);
      const today = new Date().toLocaleDateString('en-CA');
      const upcoming = (Array.isArray(list) ? list : [])
        .filter((s) => s.showDate >= today)
        .sort(
          (a, b) => a.showDate.localeCompare(b.showDate) || a.startTime.localeCompare(b.startTime)
        );
      setShows(upcoming);
      setShowsPlaceholder(upcoming.length ? 'Choose a showtime' : 'No upcoming showtimes');
    } catch (error) {
      setShowsPlaceholder('Could not load showtimes');
      showNotice(error.message, 'error');
    } finally {
      setLoadingShows(false);
    }
  };

  const handleCreateParty = async (event) => {
    event.preventDefault();
    try {
      const created = await WatchPartyAPI.create({
        movieId: Number(selectedMovieId),
        showId: Number(selectedShowId),
        groupName: partyName.trim(),
      });
      const code = created.groupCode;
      setSearchParams({ code }, { replace: true });
      await openGroup(code);
      showNotice(`Watch Party created. Share code ${code} with friends.`, 'success');
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleJoinParty = async (event) => {
    event.preventDefault();
    const code = joinCode.trim().toUpperCase();
    try {
      await WatchPartyAPI.join(code, {});
      setSearchParams({ code }, { replace: true });
      await openGroup(code);
      showNotice('You joined the Watch Party.', 'success');
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleRespondInvite = async (inviteId, response) => {
    try {
      const invite = await WatchPartyAPI.respondInvite(inviteId, { response });
      await loadInvites();
      if (response === 'ACCEPTED') {
        setSearchParams({ code: invite.groupCode }, { replace: true });
        await openGroup(invite.groupCode);
      }
      showNotice(
        response === 'ACCEPTED' ? 'Invite accepted. You joined the chat.' : 'Invite declined.',
        'success'
      );
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleSaveRsvp = async (payload) => {
    try {
      await WatchPartyAPI.updateRsvp(groupCode, payload);
      await refreshGroup(groupCode, true);
      showNotice(
        'Your RSVP and seat preference were saved. Seat preferences do not reserve seats.',
        'success'
      );
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleSendMessage = async (content) => {
    try {
      const message = await WatchPartyAPI.sendMessage(groupCode, { content });
      setMessages((prev) => {
        const id = Number(message.id);
        if (prev.some((m) => Number(m.id) === id)) return prev;
        messageCursorRef.current = Math.max(messageCursorRef.current, id || 0);
        return [...prev, message];
      });
    } catch (error) {
      showNotice(error.message, 'error');
      throw error;
    }
  };

  const handleCreatePoll = async (payload) => {
    try {
      await WatchPartyAPI.createPoll(groupCode, payload);
      await loadPolls(groupCode);
      await refreshGroup(groupCode, true);
      showNotice('Poll created.', 'success');
    } catch (error) {
      showNotice(error.message, 'error');
      throw error;
    }
  };

  const handleVotePoll = async (pollId, optionId) => {
    try {
      await WatchPartyAPI.votePoll(groupCode, pollId, { optionId });
      await loadPolls(groupCode);
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleClosePoll = async (pollId) => {
    try {
      await WatchPartyAPI.closePoll(groupCode, pollId);
      await loadPolls(groupCode);
    } catch (error) {
      showNotice(error.message, 'error');
    }
  };

  const handleCopyCode = async () => {
    const codeText = groupState?.group?.groupCode || groupCode;
    try {
      await navigator.clipboard.writeText(codeText);
      showNotice('Group code copied.', 'success');
    } catch {
      showNotice(`Share this code: ${codeText}`, 'info');
    }
  };

  const handleShareLink = async () => {
    const inviteUrl = `${window.location.origin}/watch-parties?code=${encodeURIComponent(groupCode)}`;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      showNotice('Invite link copied. Friends can open it after signing in.', 'success');
    } catch {
      showNotice(`Share this link: ${inviteUrl}`, 'info');
    }
  };

  const group = groupState?.group;
  const members = groupState?.members || [];
  const goingCount = members.filter((m) => m.rsvpStatus === 'GOING').length;
  const estimatedTotal = goingCount * Number(group?.ticketPrice || 0);
  const isHost = members.some(
    (m) => Number(m.userId) === Number(customerUser?.id) && m.role === 'HOST'
  );

  return (
    <Layout bodyClass="watch-party-page">
      <main className="container watch-party-shell">
        <header className="watch-party-hero">
          <div>
            <p className="eyebrow">MOVIE NIGHT, TOGETHER</p>
            <h1>Watch Parties</h1>
            <p>Create a group, invite Tixify friends, choose a showtime and plan together.</p>
          </div>
          <div className="watch-party-mark" aria-hidden="true">
            T
          </div>
        </header>

        <div
          id="watch-party-notice"
          className={`watch-party-notice${notice.message ? ` is-${notice.kind}` : ''}`}
          role="status"
          hidden={!notice.message}
        >
          {notice.message}
        </div>

        {!customerUser?.id ? (
          <section id="watch-party-login" className="watch-party-panel">
            <h2>Sign in to use Watch Parties</h2>
            <p>Log in first so your group and invitations are linked to your Tixify account.</p>
            <Link className="btn btn-primary" to="/login">
              Log in
            </Link>
          </section>
        ) : (
          <section id="watch-party-app">
            <div className="watch-party-columns">
              <section className="watch-party-panel">
                <div className="watch-party-panel-heading">
                  <div>
                    <p className="eyebrow">START A PLAN</p>
                    <h2>Create a Watch Party</h2>
                  </div>
                </div>
                <form
                  id="create-party-form"
                  className="watch-party-form"
                  onSubmit={handleCreateParty}
                >
                  <label>
                    Group name
                    <input
                      id="party-name"
                      maxLength={80}
                      required
                      placeholder="Weekend Movie Crew"
                      value={partyName}
                      onChange={(e) => setPartyName(e.target.value)}
                    />
                  </label>
                  <label>
                    Movie
                    <select
                      id="party-movie"
                      required
                      value={selectedMovieId}
                      onChange={(e) => handleMovieChange(e.target.value)}
                    >
                      <option value="">Choose a movie</option>
                      {movies.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Showtime
                    <select
                      id="party-show"
                      required
                      disabled={loadingShows || shows.length === 0}
                      value={selectedShowId}
                      onChange={(e) => setSelectedShowId(e.target.value)}
                    >
                      <option value="">{showsPlaceholder}</option>
                      {shows.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.screen?.theater?.name || 'Theatre'} · {s.showDate} · {s.startTime}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="btn btn-primary" type="submit">
                    Create party
                  </button>
                </form>

                <div className="watch-party-divider">
                  <span>or join a friend</span>
                </div>

                <form
                  id="join-party-form"
                  className="watch-party-join-form"
                  onSubmit={handleJoinParty}
                >
                  <label className="sr-only" htmlFor="join-code">
                    Watch Party code
                  </label>
                  <input
                    id="join-code"
                    maxLength={16}
                    placeholder="TXF-ABC234DEF567"
                    required
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value)}
                  />
                  <button className="btn btn-outline" type="submit">
                    Join by code
                  </button>
                </form>
              </section>

              <WatchPartyInvites
                invites={invites}
                error={invitesError}
                loading={loadingInvites}
                onRefresh={loadInvites}
                onRespond={handleRespondInvite}
              />
            </div>

            <section id="group-workspace" className="watch-party-workspace" hidden={!groupCode}>
              <header className="watch-party-group-header">
                <div>
                  <p className="eyebrow">YOUR WATCH PARTY</p>
                  <h2 id="group-title">{group ? group.groupName : 'Loading Watch Party…'}</h2>
                  <p id="group-meta" className="watch-party-muted">
                    {group
                      ? `${group.movieTitle} · ${group.theaterName} · ${group.showDate} at ${group.showTime}`
                      : ''}
                  </p>
                  <p id="group-split-estimate" className="watch-party-split-estimate">
                    {group
                      ? goingCount
                        ? `Estimated tickets: ₹${estimatedTotal.toFixed(2)} total · about ₹${Number(group.ticketPrice || 0).toFixed(2)} per going member. Each person books and pays separately.`
                        : 'No members have RSVP’d Going yet.'
                      : ''}
                  </p>
                </div>

                <div className="watch-party-code-wrap">
                  <span>INVITE CODE</span>
                  <strong id="group-code">{group?.groupCode || groupCode}</strong>
                  <div className="watch-party-share-actions">
                    <button
                      id="copy-code"
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={handleCopyCode}
                    >
                      Copy code
                    </button>
                    <button
                      id="share-group-link"
                      type="button"
                      className="btn btn-sm btn-outline"
                      onClick={handleShareLink}
                    >
                      Copy invite link
                    </button>
                  </div>
                  <Link
                    id="group-book-link"
                    className="btn btn-sm btn-primary"
                    to={
                      group
                        ? `/movie-detail?id=${encodeURIComponent(group.movieId)}&showId=${encodeURIComponent(group.showId)}&groupCode=${encodeURIComponent(group.groupCode)}`
                        : '#'
                    }
                  >
                    Choose seats together
                  </Link>
                </div>
              </header>

              <div className="watch-party-columns watch-party-main-columns">
                <WatchPartyMembers
                  members={members}
                  currentUserId={customerUser.id}
                  groupId={group?.id}
                  onSaveRsvp={handleSaveRsvp}
                  onInvitesSent={() => showNotice('Invites sent to your selected friends.', 'success')}
                  onNotice={showNotice}
                />

                <WatchPartyChat
                  messages={messages}
                  currentUserId={customerUser.id}
                  syncText={syncText}
                  syncError={syncError}
                  onRefresh={async () => {
                    const ok = await refreshGroup(groupCode, true);
                    if (!ok) {
                      showNotice(
                        'Could not refresh this Watch Party. Retrying automatically.',
                        'error'
                      );
                      return;
                    }
                    await loadPolls(groupCode);
                    await loadInvites();
                    showNotice('Watch Party updated.', 'success');
                  }}
                  onSendMessage={handleSendMessage}
                />
              </div>

              <WatchPartyPolls
                polls={polls}
                error={pollsError}
                currentUserId={customerUser.id}
                isHost={isHost}
                onCreatePoll={handleCreatePoll}
                onVotePoll={handleVotePoll}
                onClosePoll={handleClosePoll}
              />
            </section>
          </section>
        )}
      </main>
    </Layout>
  );
}
