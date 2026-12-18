import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookingAPI,
  MovieAPI,
  PaymentAPI,
  SeatAPI,
  ShowAPI,
  WatchPartyAPI,
} from '../api';
import { EmptyState, Layout, LoadingSpinner, Modal } from '../components';
import { CrowdBadge } from '../components/CrowdBadge';
import { SeatMap } from '../components/SeatMap';
import { ShowSelector } from '../components/ShowSelector';
import { TixifyPayModal } from '../components/TixifyPayModal';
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
  const [tixifyPaySession, setTixifyPaySession] = useState(null);
  const [tixifyPayBusy, setTixifyPayBusy] = useState(false);
  const [tixifyPayStatus, setTixifyPayStatus] = useState('waiting');
  const [tixifyPayTxnid, setTixifyPayTxnid] = useState('');
  const [tixifyPayError, setTixifyPayError] = useState('');
  const tixifyPayRedirectRef = useRef(null);
  const tixifyPayConfirmingRef = useRef(false);

  const pendingOrderRef = useRef(null);
  const pendingSelectionRef = useRef('');
  const checkoutCompletingRef = useRef(false);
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
  useEffect(() => () => {
    if (tixifyPayRedirectRef.current) clearTimeout(tixifyPayRedirectRef.current);
  }, []);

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
    () => evaluateSeatSelection(selectedSeats, seatLayoutConfig, currentShow?.ticketPrice || 0, currentShow?.promoSeatNumber),
    [selectedSeats, seatLayoutConfig, currentShow?.ticketPrice, currentShow?.promoSeatNumber]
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

  const handleTixifyPayConfirm = useCallback(async () => {
    if (!tixifyPaySession || tixifyPayConfirmingRef.current) return;
    tixifyPayConfirmingRef.current = true;
    setTixifyPayBusy(true);
    setTixifyPayError('');
    try {
      const result = await PaymentAPI.confirmTixifyPay({ bookingId: tixifyPaySession.bookingId });
      if (result?.status !== 'SUCCESS' || !result?.txnid) throw new Error('The test payment was not confirmed.');
      stopSeatHoldCountdown();
      setTixifyPayTxnid(result.txnid);
      setTixifyPayStatus('success');
      tixifyPayRedirectRef.current = setTimeout(() => {
        setTixifyPaySession(null);
        navigate(`/receipt?id=${encodeURIComponent(result.bookingId)}`);
      }, 1600);
    } catch (error) {
      setTixifyPayError(error.message || 'Could not confirm the test payment.');
      setTixifyPayStatus('error');
      tixifyPayConfirmingRef.current = false;
    } finally {
      setTixifyPayBusy(false);
    }
  }, [tixifyPaySession, navigate, stopSeatHoldCountdown]);

  const handleTixifyPayStart = async () => {
    if (!customerUser || !currentShow || !selectionSummary.validSelection || tixifyPayBusy) return;
    setTixifyPayBusy(true);
    setPaymentMessage('');
    setTixifyPayError('');
    setTixifyPayStatus('waiting');
    setTixifyPayTxnid('');
    tixifyPayConfirmingRef.current = false;
    let bookingId;
    try {
      const created = await BookingAPI.create({ userId: customerUser.id, showId: currentShow.id, seatIds: selectedSeatIds });
      bookingId = created?.id;
      if (!bookingId) throw new Error('Could not reserve the selected seats. Please refresh and retry.');
      const booking = await BookingAPI.getById(bookingId);
      if (booking.status !== 'PENDING' || !Number.isFinite(Number(booking.totalPrice))) {
        throw new Error('The backend did not return a valid pending booking amount.');
      }
      startSeatHoldCountdown(seatLayoutConfig);
      setTixifyPaySession({ bookingId, booking, amountPaise: Math.round(Number(booking.totalPrice) * 100) });
    } catch (error) {
      if (bookingId) {
        try { await BookingAPI.cancel(bookingId); } catch { /* Expired holds are released by the backend. */ }
      }
      setTixifyPayError(error.message || 'Could not open Tixify Pay.');
      showToast(error.message || 'Could not open Tixify Pay.', 'error');
    } finally {
      setTixifyPayBusy(false);
    }
  };

  const handleTixifyPayCancel = async () => {
    if (!tixifyPaySession || tixifyPayBusy || tixifyPayStatus === 'success') return;
    setTixifyPayBusy(true);
    try {
      await BookingAPI.cancel(tixifyPaySession.bookingId);
      stopSeatHoldCountdown();
      setTixifyPaySession(null);
      tixifyPayConfirmingRef.current = false;
    } catch (error) {
      setTixifyPayError(error.message || 'Could not release the booking hold.');
      setTixifyPayStatus('error');
    } finally {
      setTixifyPayBusy(false);
    }
  };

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
    let orderToCancel = null;

    try {
      if (!pendingOrderRef.current || pendingSelectionRef.current !== selectionKey) {
        pendingOrderRef.current = null;
        const booking = await BookingAPI.create({
          userId: customerUser.id,
          showId: currentShow.id,
          seatIds: selectedSeatIds,
        });
        if (!booking?.id) throw new Error('Could not reserve the selected seats. Please try again.');
        startSeatHoldCountdown(seatLayoutConfig);
        pendingOrderRef.current = { bookingId: booking.id };
        pendingSelectionRef.current = selectionKey;
      }

      if (!pendingOrderRef.current.orderId) {
        pendingOrderRef.current = await PaymentAPI.createOrder({
          bookingId: pendingOrderRef.current.bookingId,
        });
      }
      const order = pendingOrderRef.current;
      if (!order?.orderId || !order?.bookingId) {
        throw new Error('Could not start checkout. Please try again.');
      }
      orderToCancel = order;

      await loadRazorpayCheckout();
      checkoutCompletingRef.current = false;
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
            checkoutCompletingRef.current = true;
            const verified = await PaymentAPI.confirm({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              bookingId: order.bookingId,
            });
            if (!verified?.verified || verified.status !== 'SUCCESS') {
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
          ondismiss: async () => {
            if (checkoutCompletingRef.current) return;
            checkoutCompletingRef.current = true;
            try {
              await PaymentAPI.cancel({
                bookingId: order.bookingId,
                razorpay_order_id: order.orderId,
              });
              setPaymentMessage('Checkout closed and the seat hold was released. You can try again.');
            } catch (error) {
              setPaymentMessage(
                error.message || 'Checkout closed. The seat hold will expire automatically.'
              );
            }
            pendingOrderRef.current = null;
            pendingSelectionRef.current = '';
            setRazorpayBusy(false);
            setRazorpayLabel('Retry Payment');
          },
        },
      };

      const checkout = new window.Razorpay(options);
      checkout.on('payment.failed', async (event) => {
        const failure = event.error || {};
        const paymentId = failure.metadata?.payment_id;
        let message = failure.description || 'Payment was not completed. Please retry.';
        checkoutCompletingRef.current = true;
        try {
          if (paymentId) {
            await PaymentAPI.confirm({
              bookingId: order.bookingId,
              razorpay_order_id: order.orderId,
              razorpay_payment_id: paymentId,
            });
          } else {
            await PaymentAPI.cancel({
              bookingId: order.bookingId,
              razorpay_order_id: order.orderId,
            });
          }
        } catch (error) {
          message = `${message} ${error.message || 'The seat hold will expire automatically.'}`;
        }
        pendingOrderRef.current = null;
        pendingSelectionRef.current = '';
        setPaymentMessage(message);
        setRazorpayBusy(false);
        setRazorpayLabel('Retry Payment');
      });
      checkout.open();
    } catch (err) {
      let cancellationError = '';
      if (orderToCancel?.orderId) {
        try {
          await PaymentAPI.cancel({
            bookingId: orderToCancel.bookingId,
            razorpay_order_id: orderToCancel.orderId,
          });
          pendingOrderRef.current = null;
          pendingSelectionRef.current = '';
        } catch (error) {
          cancellationError = ` ${error.message || 'The seat hold will expire automatically.'}`;
        }
      }
      setPaymentMessage(`${err.message || 'Could not start checkout.'}${cancellationError}`);
      setRazorpayBusy(false);
      setRazorpayLabel('Proceed to Pay');
      showToast(err.message, 'error');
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
        isOpen={Boolean(currentShow)}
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
            active={Boolean(currentShow)}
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
            promoSeatNumber={currentShow?.promoSeatNumber}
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
            className="btn btn-outline btn-block tixify-pay-launch"
            style={{ marginTop: '0.65rem' }}
            type="button"
            disabled={!selectionSummary.validSelection || holdExpired || razorpayBusy || tixifyPayBusy}
            onClick={handleTixifyPayStart}
          >
            <span>Pay with Tixify Pay</span>
            <small>Test Mode · Instant QR</small>
          </button>

        </div>
      </Modal>

      <TixifyPayModal
        session={tixifyPaySession}
        status={tixifyPayStatus}
        txnid={tixifyPayTxnid}
        error={tixifyPayError}
        busy={tixifyPayBusy}
        onCancel={handleTixifyPayCancel}
        onRetry={handleTixifyPayConfirm}
        onElapsed={handleTixifyPayConfirm}
      />

    </Layout>
  );
}
