(() => {
  const user = getLoggedInUser();
  const app = document.getElementById('watch-party-app');
  const login = document.getElementById('watch-party-login');
  let groupCode = new URLSearchParams(location.search).get('code') || '';
  let groupState = null;
  let renderedGroupCode = '';
  let selectedFriends = new Map();
  let messageCursor = 0;
  let refreshTimer = null;
  let pollTimer = null;
  let inviteTimer = null;
  let groupRefreshInFlight = false;
  let searchTimer = null;
  let friendSearchSequence = 0;

  const $ = (id) => document.getElementById(id);
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const notice = (message, kind = 'info') => {
    const node = $('watch-party-notice');
    node.textContent = message;
    node.className = `watch-party-notice is-${kind}`;
    node.hidden = false;
  };

  if (!user?.id) {
    login.hidden = false;
    return;
  }
  app.hidden = false;

  async function loadMovies() {
    const select = $('party-movie');
    try {
      const movies = await MovieAPI.getAll();
      movies.forEach(movie => select.add(new Option(movie.title, movie.id)));
    } catch (error) { notice(`Could not load movies: ${error.message}`, 'error'); }
  }

  $('party-movie').addEventListener('change', async (event) => {
    const movieId = event.target.value;
    const select = $('party-show');
    select.replaceChildren(new Option(movieId ? 'Loading showtimes…' : 'Choose a movie first', ''));
    select.disabled = true;
    if (!movieId) return;
    try {
      const shows = await ShowAPI.getByMovie(movieId);
      const today = new Date().toLocaleDateString('en-CA');
      const upcoming = shows.filter(show => show.showDate >= today).sort((a, b) => a.showDate.localeCompare(b.showDate) || a.startTime.localeCompare(b.startTime));
      select.replaceChildren(new Option(upcoming.length ? 'Choose a showtime' : 'No upcoming showtimes', ''));
      upcoming.forEach(show => select.add(new Option(`${show.screen?.theater?.name || 'Theatre'} · ${show.showDate} · ${show.startTime}`, show.id)));
      select.disabled = !upcoming.length;
    } catch (error) {
      select.replaceChildren(new Option('Could not load showtimes', ''));
      notice(error.message, 'error');
    }
  });

  $('create-party-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const movieId = Number($('party-movie').value);
      const created = await WatchPartyAPI.create({ movieId, showId: Number($('party-show').value), groupName: $('party-name').value.trim() });
      groupCode = created.groupCode;
      history.replaceState(null, '', `watch-parties.html?code=${encodeURIComponent(groupCode)}`);
      await openGroup(groupCode);
      notice(`Watch Party created. Share code ${groupCode} with friends.`, 'success');
    } catch (error) { notice(error.message, 'error'); }
  });

  $('join-party-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = $('join-code').value.trim().toUpperCase();
    try {
      await WatchPartyAPI.join(code, {});
      groupCode = code;
      history.replaceState(null, '', `watch-parties.html?code=${encodeURIComponent(groupCode)}`);
      await openGroup(groupCode);
      notice('You joined the Watch Party.', 'success');
    } catch (error) { notice(error.message, 'error'); }
  });

  $('refresh-invites').addEventListener('click', loadInvites);
  async function loadInvites() {
    try {
      const invites = await WatchPartyAPI.pendingInvites();
      $('pending-count').textContent = invites.length;
      $('pending-invites').innerHTML = invites.length ? invites.map(invite => `
        <article class="watch-party-invite" data-invite="${invite.inviteId}">
          <div><strong>${escapeHtml(invite.senderName)}</strong><span> invited you to <b>${escapeHtml(invite.groupName)}</b></span><small>${escapeHtml(invite.movieTitle)} · code ${escapeHtml(invite.groupCode)}</small></div>
          <div class="watch-party-invite-actions"><button class="btn btn-sm btn-primary" data-accept="${invite.inviteId}" type="button">Accept &amp; join</button><button class="btn btn-sm btn-outline" data-decline="${invite.inviteId}" type="button">Decline</button></div>
        </article>`).join('') : '<p class="watch-party-muted">No pending invites right now.</p>';
      $('pending-invites').querySelectorAll('[data-accept]').forEach(button => button.addEventListener('click', () => respondInvite(button.dataset.accept, 'ACCEPTED')));
      $('pending-invites').querySelectorAll('[data-decline]').forEach(button => button.addEventListener('click', () => respondInvite(button.dataset.decline, 'DECLINED')));
    } catch (error) { $('pending-invites').innerHTML = `<p class="watch-party-muted">${escapeHtml(error.message)}</p>`; }
  }

  async function respondInvite(inviteId, response) {
    try {
      const invite = await WatchPartyAPI.respondInvite(inviteId, { response });
      await loadInvites();
      if (response === 'ACCEPTED') { groupCode = invite.groupCode; await openGroup(groupCode); }
      notice(response === 'ACCEPTED' ? 'Invite accepted. You joined the chat.' : 'Invite declined.', 'success');
    } catch (error) { notice(error.message, 'error'); }
  }

  async function openGroup(code) {
    if (!code) return;
    if (renderedGroupCode !== code) {
      renderedGroupCode = code;
      messageCursor = 0;
      selectedFriends.clear();
      $('group-chat').replaceChildren();
    }
    groupCode = code;
    $('group-workspace').hidden = false;
    $('group-title').textContent = 'Loading Watch Party…';
    try {
      await refreshGroup();
      await loadPolls();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(() => { if (!document.hidden) refreshGroup(true); }, 2500);
      clearInterval(pollTimer);
      pollTimer = setInterval(() => { if (!document.hidden) loadPolls(); }, 5000);
    } catch (error) { notice(error.message, 'error'); }
  }

  async function refreshGroup(silent = false) {
    if (!groupCode) return false;
    if (groupRefreshInFlight) return true;
    groupRefreshInFlight = true;
    const requestedCode = groupCode;
    try {
      groupState = await WatchPartyAPI.getState(requestedCode);
      if (requestedCode !== groupCode) return false;
      const group = groupState.group;
      $('group-title').textContent = group.groupName;
      $('group-meta').textContent = `${group.movieTitle} · ${group.theaterName} · ${group.showDate} at ${group.showTime}`;
      $('group-code').textContent = group.groupCode;
      $('group-book-link').href = `movie-detail.html?id=${encodeURIComponent(group.movieId)}&showId=${encodeURIComponent(group.showId)}&groupCode=${encodeURIComponent(group.groupCode)}`;
      $('member-count').textContent = groupState.members.length;
      const goingCount = groupState.members.filter(member => member.rsvpStatus === 'GOING').length;
      const estimatedTotal = goingCount * Number(group.ticketPrice || 0);
      $('group-split-estimate').textContent = goingCount
        ? `Estimated tickets: ₹${estimatedTotal.toFixed(2)} total · about ₹${Number(group.ticketPrice || 0).toFixed(2)} per going member. Each person books and pays separately.`
        : 'No members have RSVP’d Going yet.';
      $('group-members').innerHTML = groupState.members.map(member => `
        <div class="watch-party-member"><span class="watch-party-avatar">${escapeHtml((member.displayName || '?').slice(0, 1).toUpperCase())}</span><div><strong>${escapeHtml(member.displayName)}</strong><small>${member.role === 'HOST' ? 'Host' : 'Member'} · ${escapeHtml(member.rsvpStatus)}</small>${member.selectedSeats?.length ? `<small>Seat preference: ${escapeHtml(member.selectedSeats.join(', '))}</small>` : ''}</div><span class="watch-party-rsvp-pill ${member.rsvpStatus.toLowerCase()}">${escapeHtml(member.rsvpStatus)}</span></div>`).join('');
      const me = groupState.members.find(member => Number(member.userId) === Number(user.id));
      if (me) {
        $('rsvp-status').value = me.rsvpStatus;
        $('seat-preference').value = me.selectedSeats?.join(', ') || '';
        $('friend-search').closest('.watch-party-invite-box').hidden = me.role !== 'HOST';
      }
      const newMessages = await WatchPartyAPI.getMessages(requestedCode, messageCursor || null);
      if (requestedCode !== groupCode) return false;
      renderMessages(newMessages);
      const syncStatus = $('watch-party-sync-status');
      syncStatus.querySelector('span').textContent = `Synced ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      syncStatus.classList.remove('is-error');
      if (!silent) notice('Watch Party loaded.', 'success');
      return true;
    } catch (error) {
      $('watch-party-sync-status').querySelector('span').textContent = 'Reconnecting…';
      $('watch-party-sync-status').classList.add('is-error');
      if (!silent) notice(error.message, 'error');
      return false;
    } finally {
      groupRefreshInFlight = false;
    }
  }

  $('refresh-party').addEventListener('click', async () => {
    if (!await refreshGroup(true)) {
      notice('Could not refresh this Watch Party. Retrying automatically.', 'error');
      return;
    }
    await loadPolls();
    await loadInvites();
    notice('Watch Party updated.', 'success');
  });

  function renderMessages(messages) {
    const root = $('group-chat');
    const oldHeight = root.scrollHeight;
    messages.forEach(message => {
      if (Number(message.id) <= messageCursor) return;
      const row = document.createElement('article');
      row.className = `watch-party-message ${message.messageType === 'SYSTEM' ? 'system' : ''} ${Number(message.senderUserId) === Number(user.id) ? 'mine' : ''}`;
      const time = message.timestamp ? new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
      row.innerHTML = `<strong>${escapeHtml(message.senderName)}</strong><p>${escapeHtml(message.content)}</p><time>${escapeHtml(time)}</time>`;
      root.appendChild(row);
      messageCursor = Math.max(messageCursor, Number(message.id) || 0);
    });
    if (root.scrollHeight !== oldHeight) root.scrollTop = root.scrollHeight;
  }

  $('chat-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const input = $('chat-message');
    try {
      const message = await WatchPartyAPI.sendMessage(groupCode, { content: input.value.trim() });
      input.value = '';
      renderMessages([message]);
    } catch (error) { notice(error.message, 'error'); }
  });

  $('rsvp-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const seats = $('seat-preference').value.split(',').map(value => value.trim()).filter(Boolean);
      await WatchPartyAPI.updateRsvp(groupCode, { rsvpStatus: $('rsvp-status').value, selectedSeats: seats });
      await refreshGroup(true);
      notice('Your RSVP and seat preference were saved. Seat preferences do not reserve seats.', 'success');
    } catch (error) { notice(error.message, 'error'); }
  });

  $('friend-search').addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(searchFriends, 350);
  });
  async function searchFriends() {
    const requestSequence = ++friendSearchSequence;
    const query = $('friend-search').value.trim();
    if (query.length < 2) { $('friend-results').innerHTML = '<p class="watch-party-muted">Type at least 2 characters to find users.</p>'; return; }
    try {
      const friends = await WatchPartyAPI.searchUsers(query);
      if (requestSequence !== friendSearchSequence) return;
      $('friend-results').innerHTML = friends.length ? friends.map(friend => `<label class="watch-party-friend"><input type="checkbox" value="${friend.id}" ${selectedFriends.has(Number(friend.id)) ? 'checked' : ''}><span>${escapeHtml(friend.name)}</span></label>`).join('') : '<p class="watch-party-muted">No matching Tixify users.</p>';
      $('friend-results').querySelectorAll('input').forEach(box => box.addEventListener('change', () => {
        const id = Number(box.value);
        if (box.checked) selectedFriends.set(id, true); else selectedFriends.delete(id);
        $('send-invites').disabled = selectedFriends.size === 0;
      }));
    } catch (error) { if (requestSequence === friendSearchSequence) $('friend-results').innerHTML = `<p class="watch-party-muted">${escapeHtml(error.message)}</p>`; }
  }
  $('send-invites').addEventListener('click', async () => {
    try {
      await WatchPartyAPI.invite(groupState.group.id, { recipientUserIds: [...selectedFriends.keys()] });
      selectedFriends.clear();
      $('friend-search').value = '';
      $('friend-results').innerHTML = '<p class="watch-party-muted">Invitations sent.</p>';
      $('send-invites').disabled = true;
      notice('Invites sent to your selected friends.', 'success');
    } catch (error) { notice(error.message, 'error'); }
  });

  $('create-poll-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const options = $('poll-options').value.split(',').map(value => value.trim()).filter(Boolean);
      await WatchPartyAPI.createPoll(groupCode, { question: $('poll-question').value.trim(), options });
      $('poll-question').value = ''; $('poll-options').value = '';
      await loadPolls(); await refreshGroup(true);
      notice('Poll created.', 'success');
    } catch (error) { notice(error.message, 'error'); }
  });

  async function loadPolls() {
    if (!groupCode) return;
    try {
      const polls = await WatchPartyAPI.getPolls(groupCode);
      const root = $('group-polls');
      root.innerHTML = polls.length ? polls.map(poll => `
        <article class="watch-party-poll" data-poll="${poll.id}"><div class="watch-party-poll-head"><h4>${escapeHtml(poll.question)}</h4><span>${escapeHtml(poll.status)} · ${poll.totalVotes} votes</span></div>
          ${poll.options.map(option => `<button class="watch-party-poll-option${Number(poll.myOptionId) === Number(option.id) ? ' is-voted' : ''}" type="button" data-vote-option="${option.id}" aria-pressed="${Number(poll.myOptionId) === Number(option.id)}" ${poll.status === 'CLOSED' ? 'disabled' : ''}><span>${escapeHtml(option.label)}</span><i style="width:${option.percentage}%"></i><b>${option.votes} · ${option.percentage}%</b></button>`).join('')}
          ${poll.status === 'OPEN' && (Number(poll.createdByUserId) === Number(user.id) || groupState?.members?.some(member => Number(member.userId) === Number(user.id) && member.role === 'HOST')) ? `<button class="btn btn-sm btn-outline" data-close-poll="${poll.id}" type="button">Close poll</button>` : ''}</article>`).join('') : '<p class="watch-party-muted">No polls yet. Ask the group about a showtime.</p>';
      root.querySelectorAll('[data-vote-option]').forEach(button => button.addEventListener('click', async () => {
        try { await WatchPartyAPI.votePoll(groupCode, button.closest('[data-poll]').dataset.poll, { optionId: Number(button.dataset.voteOption) }); await loadPolls(); }
        catch (error) { notice(error.message, 'error'); }
      }));
      root.querySelectorAll('[data-close-poll]').forEach(button => button.addEventListener('click', async () => {
        try { await WatchPartyAPI.closePoll(groupCode, button.dataset.closePoll); await loadPolls(); }
        catch (error) { notice(error.message, 'error'); }
      }));
    } catch (error) { $('group-polls').innerHTML = `<p class="watch-party-muted">${escapeHtml(error.message)}</p>`; }
  }

  $('copy-code').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('group-code').textContent); notice('Group code copied.', 'success'); }
    catch { notice(`Share this code: ${$('group-code').textContent}`, 'info'); }
  });

  $('share-group-link').addEventListener('click', async () => {
    const inviteUrl = new URL(`watch-parties.html?code=${encodeURIComponent(groupCode)}`, location.href).href;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      notice('Invite link copied. Friends can open it after signing in.', 'success');
    } catch {
      notice(`Share this link: ${inviteUrl}`, 'info');
    }
  });

  loadMovies();
  loadInvites();
  inviteTimer = setInterval(() => {
    if (!document.hidden) loadInvites();
  }, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      loadInvites();
      if (groupCode) {
        refreshGroup(true);
        loadPolls();
      }
    }
  });
  window.addEventListener('pagehide', () => {
    clearInterval(refreshTimer);
    clearInterval(pollTimer);
    clearInterval(inviteTimer);
    clearTimeout(searchTimer);
  }, { once: true });
  if (groupCode) openGroup(groupCode);
})();
