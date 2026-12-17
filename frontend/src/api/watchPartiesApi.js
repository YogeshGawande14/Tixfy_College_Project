import { apiGet, apiPost } from './client';

export const WatchPartyAPI = {
  create: (data) => apiPost('/groups/create', data),
  getByCode: (code) => apiGet(`/groups/${encodeURIComponent(code)}`),
  join: (code, data) => apiPost(`/groups/join/${encodeURIComponent(code)}`, data),
  searchUsers: (query) => apiGet(`/users/search?query=${encodeURIComponent(query)}`),
  invite: (groupId, data) => apiPost(`/groups/${groupId}/invite`, data),
  pendingInvites: () => apiGet('/invites/pending'),
  pending: () => apiGet('/invites/pending'),
  respondInvite: (inviteId, data) => apiPost(`/invites/${inviteId}/respond`, data),
  getState: (code) => apiGet(`/groups/${encodeURIComponent(code)}/state`),
  getMessages: (code, afterId) =>
    apiGet(
      `/groups/${encodeURIComponent(code)}/messages${afterId ? `?afterId=${encodeURIComponent(afterId)}` : ''}`
    ),
  sendMessage: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/messages`, data),
  updateRsvp: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/rsvp`, data),
  getPolls: (code) => apiGet(`/groups/${encodeURIComponent(code)}/polls`),
  createPoll: (code, data) => apiPost(`/groups/${encodeURIComponent(code)}/polls`, data),
  votePoll: (code, pollId, data) =>
    apiPost(`/groups/${encodeURIComponent(code)}/polls/${pollId}/vote`, data),
  closePoll: (code, pollId) =>
    apiPost(`/groups/${encodeURIComponent(code)}/polls/${pollId}/close`, {}),
};
