import { useState } from 'react';

export function WatchPartyPolls({
  polls = [],
  error = '',
  currentUserId,
  isHost = false,
  onCreatePoll,
  onVotePoll,
  onClosePoll,
}) {
  const [question, setQuestion] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const options = optionsText
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (!question.trim() || options.length === 0 || creating) return;
    setCreating(true);
    try {
      await onCreatePoll({ question: question.trim(), options });
      setQuestion('');
      setOptionsText('');
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="watch-party-panel watch-party-polls-panel">
      <div className="watch-party-panel-heading">
        <div>
          <p className="eyebrow">DECIDE TOGETHER</p>
          <h3>Showtime polls</h3>
        </div>
      </div>

      <form id="create-poll-form" className="watch-party-poll-form" onSubmit={handleSubmit}>
        <input
          id="poll-question"
          maxLength={200}
          placeholder="Ask the group…"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          required
        />
        <input
          id="poll-options"
          placeholder="Options separated by commas (e.g. 6:30 PM, 9:15 PM)"
          value={optionsText}
          onChange={(e) => setOptionsText(e.target.value)}
          required
        />
        <button className="btn btn-outline" type="submit" disabled={creating}>
          Create poll
        </button>
      </form>

      <div id="group-polls" className="watch-party-polls">
        {error ? (
          <p className="watch-party-muted">{error}</p>
        ) : polls.length === 0 ? (
          <p className="watch-party-muted">No polls yet. Ask the group about a showtime.</p>
        ) : (
          polls.map((poll) => {
            const canClose =
              poll.status === 'OPEN' &&
              (Number(poll.createdByUserId) === Number(currentUserId) || isHost);

            return (
              <article key={poll.id} className="watch-party-poll">
                <div className="watch-party-poll-head">
                  <h4>{poll.question}</h4>
                  <span>
                    {poll.status} · {poll.totalVotes} votes
                  </span>
                </div>

                {(poll.options || []).map((option) => {
                  const voted = Number(poll.myOptionId) === Number(option.id);
                  return (
                    <button
                      key={option.id}
                      className={`watch-party-poll-option${voted ? ' is-voted' : ''}`}
                      type="button"
                      aria-pressed={voted}
                      disabled={poll.status === 'CLOSED'}
                      onClick={() => onVotePoll(poll.id, option.id)}
                    >
                      <span>{option.label}</span>
                      <i style={{ width: `${option.percentage}%` }} />
                      <b>
                        {option.votes} · {option.percentage}%
                      </b>
                    </button>
                  );
                })}

                {canClose && (
                  <button
                    className="btn btn-sm btn-outline"
                    type="button"
                    onClick={() => onClosePoll(poll.id)}
                  >
                    Close poll
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
