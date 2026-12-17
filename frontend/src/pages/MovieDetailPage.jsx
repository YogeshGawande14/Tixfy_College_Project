import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookingAPI,
  DemoPaymentAPI,
  MovieAPI,
  PaymentAPI,
  SeatAPI,
  ShowAPI,
  WatchPartyAPI,
} from '../api';
import { EmptyState, Layout, LoadingSpinner, Modal } from '../components';
import { CrowdBadge } from '../components/CrowdBadge';
import { DemoPaymentModal } from '../components/DemoPaymentModal';
import { SeatMap } from '../components/SeatMap';
import { ShowSelector } from '../components/ShowSelector';
import { useAuth } from '../context/AuthContext';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';
import { loadRazorpayCheckout } from '../utils/externalScripts';
import { TixifyRecommendations } from '../utils/recommendations';
import {
  createsSingleSeatGap,
  evaluateSeatSelection,
  parseSeatLayout,
  tierForSeat,
} from '../utils/seatLayout';

export function MovieDetailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { customerUser } = useAuth();
  const { cities, selectedCity, selectCity } = useCity();
  const { showToast } = useToast();

  const movieId = searchParams.get('id');
  const watchPartyCode = searchParams.get('groupCode');
  const requestedShowId = searchParams.get('showId');

  const [movie, setMovie] = useState(null);
  const [loadingMovie, setLoadingMovie] = useState(true);
  const [movieError, setMovieError] = useState(false);
  const [posterMissing, setPosterMissing] = useState(false);

  const [moreLikeThis, setMoreLikeThis] = useState([]);
  const [shows, setShows] = useState([]);
  const [loadingShows, setLoadingShows] = useState(true);
  const [showsError, setShowsError] = useState(false);

  // Seat modal state
  const [currentShow, setCurrentShow] = useState(null);
  const [allSeats, setAllSeats] = useState([]);
  const [availableSeats, setAvailableSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(false);
  const [seatsError, setSeatsError] = useState(false);
  const [selectedSeatIds, setSelectedSeatIds] = useState([]);
  const [friendSeatOwners, setFriendSeatOwners] = useState(new Map());
  const [groupSeatHint, setGroupSeatHint] = useState('');
  const [hasFriendLegend, setHasFriendLegend] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState('');
  const [holdStatusText, setHoldStatusText] = useState('');
  const [holdExpired, setHoldExpired] = useState(false);
  const [razorpayBusy, setRazorpayBusy] = useState(false);
  const [razorpayLabel, setRazorpayLabel] = useState('Proceed to Pay with Razorpay');
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoSession, setDemoSession] = useState(null);

  const pendingOrderRef = useRef(null);
  const pendingSelectionRef = useRef('');
  const holdTimerRef = useRef(null);
  const openedRequestedShowRef = useRef(false);

  const seatLayoutConfig = useMemo(
    () => parseSeatLayout(currentShow?.screen?.seatLayoutJson),
    [currentShow]
  );

  const seatById = useMemo(() => new Map(allSeats.map((s) => [s.id, s])), [allSeats]);
  const availableIdsSet = useMemo(
    () => new Set(availableSeats.map((s) => s.id)),
    [availableSeats]
  );

  const stopSeatHoldCountdown = useCallback(() => {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const startSeatHoldCountdown = useCallback(
    (layoutConfig) => {
      const seconds = Math.max(
        60,
        Math.min(1800, Number(layoutConfig?.bookingRules?.seatHoldTimeoutSeconds) || 600)
      );
      const expiresAt = Date.now() + seconds * 1000;
      setHoldExpired(false);
      stopSeatHoldCountdown();

      const tick = () => {
        const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
        if (!remaining) {
          stopSeatHoldCountdown();
          setHoldExpired(true);
          setHoldStatusText('Your seat hold expired. Close checkout and select seats again.');
          return;
        }
        setHoldStatusText(
          `Seats held for ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')} while you complete payment.`
        );
      };

      tick();
      holdTimerRef.current = setInterval(tick, 1000);
    },
    [stopSeatHoldCountdown]
  );

  useEffect(() => () => stopSeatHoldCountdown(), [stopSeatHoldCountdown]);

  const selectShow = useCallback(
    async (show) => {
      if (!customerUser) {
        showToast('Please login to book tickets', 'error');
        setTimeout(() => navigate('/login'), 1000);
        return;
      }

      setCurrentShow(show);
      setSelectedSeatIds([]);
      setAllSeats([]);
      setAvailableSeats([]);
      setFriendSeatOwners(new Map());
      setGroupSeatHint('');
      setHasFriendLegend(false);
      setPaymentMessage('');
      setHoldStatusText('');
      setHoldExpired(false);
      setRazorpayLabel('Proceed to Pay with Razorpay');
      setLoadingSeats(true);
      setSeatsError(false);

      const layout = parseSeatLayout(show.screen?.seatLayoutJson);

      try {
        const [screenSeats, openSeats] = await Promise.all([
          SeatAPI.getByScreen(show.screen.id),
          BookingAPI.getAvailableSeats(show.id),
        ]);
        setAllSeats(Array.isArray(screenSeats) ? screenSeats : []);
        setAvailableSeats(Array.isArray(openSeats) ? openSeats : []);

        if (watchPartyCode) {
          try {
            const partyState = await WatchPartyAPI.getState(watchPartyCode);
            if (Number(partyState.group?.showId) === Number(show.id)) {
              const ownersMap = new Map();
              (partyState.members || [])
                .filter((member) => Number(member.userId) !== Number(customerUser.id))
                .forEach((member) =>
                  (member.selectedSeats || []).forEach((code) => {
                    const normalized = String(code).toUpperCase();
                    const owners = ownersMap.get(normalized) || [];
                    owners.push(member.displayName);
                    ownersMap.set(normalized, owners);
                  })
                );
              setFriendSeatOwners(ownersMap);
              setGroupSeatHint(
                'Cyan seats show friends’ preferences. They are not reserved; each person books their own seats.'
              );
              setHasFriendLegend(true);
            }
          } catch (groupError) {
            setGroupSeatHint(`Could not load friend seat preferences: ${groupError.message}`);
          }
        }
      } catch {
        setSeatsError(true);
      } finally {
        setLoadingSeats(false);
        void layout;
      }
    },
    [customerUser, navigate, showToast, watchPartyCode]
  );

  useEffect(() => {
    if (!movieId) {
      showToast('No movie ID', 'error');
      setLoadingMovie(false);
      setMovieError(true);
      return;
    }

    let cancelled = false;
    setLoadingMovie(true);
    setMovieError(false);
    setPosterMissing(false);
    openedRequestedShowRef.current = false;

    MovieAPI.getById(movieId)
      .then(async (loadedMovie) => {
        if (cancelled) return;
        setMovie(loadedMovie);
        document.title = `${loadedMovie.title} - Tixify`;
        TixifyRecommendations.trackViewed(loadedMovie);

        // Load More Like This
        try {
          if (customerUser?.id) {
            const bookings = await BookingAPI.getByUser();
            TixifyRecommendations.syncBookings(bookings);
          }
          const allMovies = await MovieAPI.getAll();
          if (!cancelled) {
            setMoreLikeThis(TixifyRecommendations.rank(allMovies, loadedMovie.id, 4));
          }
        } catch {
          if (!cancelled) setMoreLikeThis([]);
        }
      })
      .catch(() => {
        if (!cancelled) setMovieError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingMovie(false);
      });

    setLoadingShows(true);
    setShowsError(false);
    ShowAPI.getByMovie(movieId)
      .then((loadedShows) => {
        if (cancelled) return;
        const list = Array.isArray(loadedShows) ? loadedShows : [];
        setShows(list);
        if (requestedShowId && !openedRequestedShowRef.current) {
          const target = list.find((s) => Number(s.id) === Number(requestedShowId));
          if (target) {
            openedRequestedShowRef.current = true;
            selectShow(target);
          }
        }
      })
      .catch(() => {
        if (!cancelled) setShowsError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingShows(false);
      });

    return () => {
      cancelled = true;
    };
  }, [movieId, customerUser?.id, requestedShowId, selectShow, showToast]);

  const handleToggleSeat = (seat) => {
    setSelectedSeatIds((prev) => {
      if (prev.includes(seat.id)) {
        setPaymentMessage('');
        return prev.filter((id) => id !== seat.id);
      }
      const rules = seatLayoutConfig?.bookingRules || {};
      const max = Math.min(10, Number(rules.maxSeatsPerBooking) || 10);
      if (prev.length >= max) {
        setPaymentMessage(`You can select up to ${max} seats for this booking.`);
        return prev;
      }
      const selected = prev.map((id) => seatById.get(id)).filter(Boolean);
      const seatTier = tierForSeat(seat, seatLayoutConfig);
      const selectedTiers = new Set(
        selected.map((item) => tierForSeat(item, seatLayoutConfig)?.tierId || '__default')
      );
      if (
        rules.allowCrossTierSelection === false &&
        selectedTiers.size &&
        !selectedTiers.has(seatTier?.tierId || '__default')
      ) {
        setPaymentMessage('Choose seats from one section at a time.');
        return prev;
      }
      const tierMax = Number(seatTier?.maxSeats);
      if (
        seatTier &&
        Number.isFinite(tierMax) &&
        selected.filter((item) => tierForSeat(item, seatLayoutConfig)?.tierId === seatTier.tierId)
          .length >= tierMax
      ) {
        setPaymentMessage(`${seatTier.name} allows up to ${tierMax} seats in one booking.`);
        return prev;
      }
      if (
        rules.preventSingleSeatGap &&
        createsSingleSeatGap(seat, allSeats, availableIdsSet, prev)
      ) {
        setPaymentMessage('Choose adjacent seats without leaving a single empty seat.');
        return prev;
      }
      setPaymentMessage('');
      return [...prev, seat.id];
    });
  };

  const selectedSeats = useMemo(
    () => selectedSeatIds.map((id) => seatById.get(id)).filter(Boolean),
    [selectedSeatIds, seatById]
  );

  const selectionSummary = useMemo(
    () => evaluateSeatSelection(selectedSeats, seatLayoutConfig, currentShow?.ticketPrice || 0),
    [selectedSeats, seatLayoutConfig, currentShow?.ticketPrice]
  );

  const seatNote = selectedSeatIds.length === 0
    ? allSeats.length > 0
      ? `${allSeats.length} seats · ${seatLayoutConfig?.bookingRules?.maxSeatsPerBooking || 10} max per booking`
      : 'Select seats to see your total'
    : selectionSummary.validSelection
      ? `${selectionSummary.seatCodes} selected`
      : selectedSeatIds.length < selectionSummary.minSeats
        ? `Select at least ${selectionSummary.minSeats} seat${selectionSummary.minSeats === 1 ? '' : 's'}`
        : 'Adjust your selection to continue';

  const handleRazorpayConfirm = async () => {
    if (!customerUser) {
      showToast('Please login', 'error');
      return;
    }
    if (!currentShow || selectedSeatIds.length === 0) {
      showToast('Select at least one seat', 'error');
      return;
    }

    const phone = customerUser.phone || '';
    setRazorpayBusy(true);
    setRazorpayLabel('Preparing secure checkout…');
    setPaymentMessage('');

    const selectionKey = `${currentShow.id}:${[...selectedSeatIds].sort((a, b) => a - b).join(',')}:${customerUser.id}:${phone}`;

    try {
      if (!pendingOrderRef.current || pendingSelectionRef.current !== selectionKey) {
        pendingOrderRef.current = await PaymentAPI.createOrder({
          userId: customerUser.id,
          showId: currentShow.id,
          selectedSeats: selectedSeatIds,
        });
        pendingSelectionRef.current = selectionKey;
        startSeatHoldCountdown(seatLayoutConfig);
      }

      const order = pendingOrderRef.current;
      if (!order?.orderId || !order?.bookingId) {
        throw new Error('Could not start checkout. Please try again.');
      }

      await loadRazorpayCheckout();
      const options = {
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'Tixify',
        description: `Movie tickets · ${selectedSeatIds.length} seat${selectedSeatIds.length === 1 ? '' : 's'}`,
        prefill: { name: customerUser.name || '', email: customerUser.email || '', contact: phone },
        notes: { bookingId: String(order.bookingId) },
        theme: { color: '#f43f5e' },
        handler: async (response) => {
          setPaymentMessage('Verifying your payment securely…');
          try {
            const verified = await PaymentAPI.verify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: order.bookingId,
            });
            if (!verified?.verified || verified.paymentStatus !== 'PAID') {
              throw new Error('Payment could not be confirmed. Please retry verification.');
            }
            TixifyRecommendations.trackBooking({ id: verified.bookingId, show: { movie } });
            navigate(`/receipt?id=${encodeURIComponent(verified.bookingId)}`);
          } catch (error) {
            setPaymentMessage(error.message || 'Payment verification failed. Please retry.');
            setRazorpayBusy(false);
            setRazorpayLabel('Retry Payment');
          }
        },
        modal: {
          ondismiss: () => {
            setPaymentMessage(
              'Checkout closed. Your configured seat hold is still active; you can retry payment.'
            );
            setRazorpayBusy(false);
            setRazorpayLabel('Retry Payment');
          },
        },
      };

      const checkout = new window.Razorpay(options);
      checkout.on('payment.failed', async (event) => {
        const failure = event.error || {};
        const paymentId = failure.metadata?.payment_id;
        if (paymentId) {
          try {
            await PaymentAPI.recordFailure({
              bookingId: order.bookingId,
              orderId: order.orderId,
              paymentId,
            });
          } catch {
            // Keep failure handling non-blocking
          }
        }
        setPaymentMessage(
          failure.description || 'Payment was not completed. Please retry.'
        );
        setRazorpayBusy(false);
        setRazorpayLabel('Retry Payment');
      });
      checkout.open();
    } catch (err) {
      setRazorpayBusy(false);
      setRazorpayLabel('Proceed to Pay');
      showToast(err.message, 'error');
    }
  };

  const handleStartDemoPayment = async () => {
    if (!customerUser) {
      showToast('Please login', 'error');
      return;
    }
    if (!currentShow || selectedSeatIds.length === 0) {
      showToast('Select at least one seat', 'error');
      return;
    }
    setDemoBusy(true);
    setPaymentMessage('');
    try {
      const session = await DemoPaymentAPI.create({
        userId: customerUser.id,
        showId: currentShow.id,
        selectedSeats: selectedSeatIds,
      });
      startSeatHoldCountdown(seatLayoutConfig);
      setDemoSession(session);
      setCurrentShow((prev) => prev); // keep currentShow for possible retry
    } catch (error) {
      setPaymentMessage(error.message || 'Could not start the demo payment.');
    } finally {
      setDemoBusy(false);
    }
  };

  const handleFinishDemoPayment = async (outcome, setModalMessage) => {
    if (!demoSession) return;
    try {
      const result = await DemoPaymentAPI.complete({
        bookingId: demoSession.bookingId,
        paymentReference: demoSession.paymentReference,
        outcome,
      });
      if (result.paymentStatus === 'PAID') {
        TixifyRecommendations.trackBooking({ id: result.bookingId, show: { movie } });
        setDemoSession(null);
        setCurrentShow(null);
        navigate(`/receipt?id=${encodeURIComponent(result.bookingId)}`);
        return;
      }
      const lastShow = currentShow;
      setDemoSession(null);
      showToast(
        outcome === 'FAILED'
          ? 'Demo payment failed. No real payment was made.'
          : 'Demo checkout closed.',
        outcome === 'FAILED' ? 'error' : 'success'
      );
      if (outcome !== 'CANCELLED' && lastShow) {
        selectShow(lastShow);
      } else {
        setCurrentShow(null);
      }
    } catch (error) {
      setModalMessage?.(error.message || 'Could not finish the demo session.');
    }
  };

  return (
    <Layout bodyClass="page-detail">
      <div className="container">
        <div id="movie-detail" className="movie-detail-shell">
          {loadingMovie ? (
            <LoadingSpinner />
          ) : movieError || !movie ? (
            <EmptyState message="Movie not found" />
          ) : (
            <>
              <div className={`movie-poster-frame${posterMissing ? ' is-missing' : ''}`}>
                {movie.posterUrl && !posterMissing ? (
                  <img
                    src={movie.posterUrl}
                    alt={`${movie.title} poster`}
                    onError={() => setPosterMissing(true)}
                  />
                ) : (
                  <span>Film</span>
                )}
              </div>
              <div className="movie-copy">
                <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>{movie.title}</h1>
                <div
                  style={{
                    display: 'flex',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                    marginBottom: '1rem',
                  }}
                >
                  {movie.genre && <span className="badge badge-genre">{movie.genre}</span>}
                  {movie.language && <span className="badge badge-lang">{movie.language}</span>}
                  {movie.rating && (
                    <span className="badge badge-rating">Rated {movie.rating}</span>
                  )}
                  {movie.durationMinutes && (
                    <span className="badge">{movie.durationMinutes} min</span>
                  )}
                </div>
                <p style={{ color: 'var(--text-muted)', lineHeight: 1.8, marginBottom: '1rem' }}>
                  {movie.description || 'No description available.'}
                </p>
                {movie.releaseDate && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    Release date: {movie.releaseDate}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <section
          className="more-like-this"
          id="more-like-this"
          aria-labelledby="more-like-this-title"
          hidden={moreLikeThis.length === 0}
        >
          <div className="home-section-heading">
            <div>
              <p className="eyebrow">KEEP EXPLORING</p>
              <h2 className="section-title" id="more-like-this-title">
                More Like This
              </h2>
            </div>
          </div>
          <div className="grid grid-4" id="more-like-this-grid">
            {moreLikeThis.map((item) => (
              <Link
                key={item.id}
                to={`/movie-detail?id=${encodeURIComponent(item.id)}`}
                className="card movie-card"
              >
                <div className="movie-card-poster">
                  {item.posterUrl ? (
                    <img src={item.posterUrl} alt={`${item.title} poster`} loading="lazy" />
                  ) : (
                    <span className="poster-placeholder" aria-hidden="true">
                      Poster unavailable
                    </span>
                  )}
                </div>
                <div className="card-body movie-card-body">
                  <h3>{item.title}</h3>
                  <div className="movie-card-badges">
                    {item.genre && <span className="badge badge-genre">{item.genre}</span>}
                    {item.language && <span className="badge badge-lang">{item.language}</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <ShowSelector
          shows={shows}
          cities={cities}
          selectedCity={selectedCity}
          onSelectCity={selectCity}
          loading={loadingShows}
          error={showsError}
          onSelectShow={selectShow}
          pauseCrowdRefresh={Boolean(currentShow)}
        />
      </div>

      <Modal
        isOpen={Boolean(currentShow) && !demoSession}
        onClose={() => {
          stopSeatHoldCountdown();
          setCurrentShow(null);
        }}
      >
        <div className="modal seat-selection-modal" style={{ maxWidth: '980px' }}>
          <button
            className="modal-close"
            type="button"
            onClick={() => {
              stopSeatHoldCountdown();
              setCurrentShow(null);
            }}
          >
            &times;
          </button>
          <h2 id="seat-modal-title">
            {currentShow
              ? `${currentShow.screen?.name || 'Screen'} — ${currentShow.showDate} ${currentShow.startTime}`
              : 'Select Seats'}
          </h2>
          <CrowdBadge
            id="seat-crowd-status"
            showId={currentShow?.id}
            active={Boolean(currentShow) && !demoSession}
          />
          <div className="seat-layout-heading">
            <span>Choose your seats</span>
            <span id="seat-layout-note">{seatNote}</span>
          </div>
          <p
            id="seat-hold-status"
            className="seat-hold-status"
            role="status"
            aria-live="polite"
            hidden={!holdStatusText}
          >
            {holdStatusText}
          </p>

          <SeatMap
            allSeats={allSeats}
            availableIdsSet={availableIdsSet}
            selectedSeatIds={selectedSeatIds}
            seatLayoutConfig={seatLayoutConfig}
            friendSeatOwners={friendSeatOwners}
            loading={loadingSeats}
            error={seatsError}
            onToggleSeat={handleToggleSeat}
          />

          <p id="group-seat-hint" className="payment-message" role="status" hidden={!groupSeatHint}>
            {groupSeatHint}
          </p>

          <div className="seat-legend">
            <div id="seat-tier-legend" className="seat-tier-legend">
              {(seatLayoutConfig?.tiers || []).map((tier) => (
                <div key={tier.tierId} className="seat-legend-item">
                  <span
                    className="seat-legend-box tier-swatch"
                    style={
                      /^#[0-9a-f]{6}$/i.test(tier.color || '')
                        ? { backgroundColor: tier.color }
                        : undefined
                    }
                  />
                  {tier.name} · ₹{Number(tier.price).toFixed(0)}
                </div>
              ))}
            </div>
            <div className="seat-legend-item">
              <div className="seat-legend-box state-available" /> Available
            </div>
            <div className="seat-legend-item">
              <div className="seat-legend-box state-selected" /> Selected
            </div>
            <div className="seat-legend-item">
              <div className="seat-legend-box state-booked" /> Booked
            </div>
            <div className="seat-legend-item">
              <div className="seat-legend-box state-blocked" /> Unavailable
            </div>
            <div className="seat-legend-item" id="friend-seat-legend" hidden={!hasFriendLegend}>
              <div
                className="seat-legend-box"
                style={{ background: 'rgba(38,205,222,0.22)', border: '2px solid #35d5df' }}
              />{' '}
              Friend preference
            </div>
          </div>

          <div
            className="booking-summary"
            id="booking-summary"
            style={{
              marginTop: '1.5rem',
              display: selectedSeatIds.length > 0 ? 'block' : 'none',
            }}
          >
            <h3>Booking Summary</h3>
            <div id="summary-content">
              <div className="summary-row">
                <span>Seats</span>
                <span>
                  {selectedSeatIds.length} selected · {selectionSummary.seatCodes}
                </span>
              </div>
              <div className="summary-row">
                <span>
                  Ticket price{selectionSummary.prices.length > 1 ? ' by section' : ''}
                </span>
                <span>{selectionSummary.prices.map((p) => `₹${p}`).join(' / ')}</span>
              </div>
              <div className="summary-row">
                <span>Total Amount</span>
                <span>₹{selectionSummary.total}</span>
              </div>
            </div>
          </div>

          <p id="payment-message" className="payment-message" role="status" aria-live="polite">
            {paymentMessage}
          </p>

          <button
            className="btn btn-primary btn-block"
            style={{ marginTop: '1rem' }}
            id="confirm-btn"
            type="button"
            disabled={!selectionSummary.validSelection || holdExpired || razorpayBusy}
            onClick={handleRazorpayConfirm}
          >
            {razorpayLabel}
          </button>

          <button
            className="btn btn-outline btn-block"
            style={{ marginTop: '.65rem' }}
            id="demo-pay-btn"
            type="button"
            disabled={!selectionSummary.validSelection || holdExpired || demoBusy}
            onClick={handleStartDemoPayment}
          >
            {demoBusy ? 'Preparing demo checkout…' : 'Try Demo Payment · QR'}
          </button>
        </div>
      </Modal>

      <DemoPaymentModal session={demoSession} onFinish={handleFinishDemoPayment} />
    </Layout>
  );
}
