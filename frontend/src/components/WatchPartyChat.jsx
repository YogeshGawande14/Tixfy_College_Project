import { useEffect, useRef, useState } from 'react';

export function WatchPartyChat({
  messages = [],
  currentUserId,
  syncText = 'Waiting for updates',
  syncError = false,
  onRefresh,
  onSendMessage,
}) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const chatRef = useRef(null);

  useEffect(() => {
    const root = chatRef.current;
    if (root) {
      root.scrollTop = root.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      await onSendMessage(content);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="watch-party-panel watch-party-chat-panel">
      <div className="watch-party-panel-heading">
        <div>
          <p className="eyebrow">GROUP DISCUSSION</p>
          <h3>Party chat</h3>
        </div>
        <div className="watch-party-sync-controls">
          <span
            className={`watch-party-live${syncError ? ' is-error' : ''}`}
            id="watch-party-sync-status"
            role="status"
          >
            <i />
            <span>{syncText}</span>
          </span>
          <button
            className="btn btn-sm btn-outline"
            id="refresh-party"
            type="button"
            onClick={onRefresh}
          >
            Refresh
          </button>
        </div>
      </div>

      <div id="group-chat" ref={chatRef} className="watch-party-chat" aria-live="polite">
        {messages.map((message) => {
          const isSystem = message.messageType === 'SYSTEM';
          const isMine = Number(message.senderUserId) === Number(currentUserId);
          const time = message.timestamp
            ? new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })
            : '';
          return (
            <article
              key={message.id}
              className={`watch-party-message${isSystem ? ' system' : ''}${isMine ? ' mine' : ''}`}
            >
              <strong>{message.senderName}</strong>
              <p>{message.content}</p>
              <time>{time}</time>
            </article>
          );
        })}
      </div>

      <form id="chat-form" className="watch-party-chat-form" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="chat-message">
          Message
        </label>
        <input
          id="chat-message"
          maxLength={1000}
          placeholder="Write a message…"
          autoComplete="off"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          required
        />
        <button className="btn btn-primary" type="submit" disabled={sending}>
          Send
        </button>
      </form>
    </section>
  );
}
