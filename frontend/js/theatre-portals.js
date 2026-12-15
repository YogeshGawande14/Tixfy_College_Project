(() => {
    'use strict';

    const byId = (id) => document.getElementById(id);
    const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const errorText = (error) => error?.message || 'Something went wrong. Please try again.';
    const dateText = (value) => value ? new Date(`${value}T00:00:00`).toLocaleDateString() : '—';
    const moneyText = (value) => `₹${Number(value || 0).toLocaleString('en-IN')}`;

    function setError(id, text = '') {
        const target = byId(id);
        if (target) target.textContent = text;
    }

    function initRegistration() {
        const form = byId('theatre-registration-form');
        if (!form) return;

        const citySelect = byId('theatre-city');
        CityAPI.getAll().then((cities) => {
            citySelect.innerHTML = '<option value="">Choose a city</option>' + cities.map((city) =>
                `<option value="${escapeHtml(city.id)}">${escapeHtml(city.name)}${city.state ? `, ${escapeHtml(city.state)}` : ''}</option>`
            ).join('');
        }).catch((error) => setError('theatre-step-one-error', `Could not load cities: ${errorText(error)}`));

        const showStep = (step) => {
            document.querySelectorAll('[data-step-panel]').forEach((panel) => { panel.hidden = panel.dataset.stepPanel !== String(step); });
            document.querySelectorAll('[data-step-indicator]').forEach((indicator) => {
                const number = Number(indicator.dataset.stepIndicator);
                indicator.classList.toggle('is-current', number === step);
                indicator.classList.toggle('is-complete', number < step);
            });
        };
        byId('theatre-next-step').addEventListener('click', () => {
            setError('theatre-step-one-error');
            const fields = [...form.querySelectorAll('[data-step-panel="1"] input, [data-step-panel="1"] select')];
            const invalid = fields.find((field) => !field.reportValidity());
            if (invalid) return;
            showStep(2);
            byId('manager-name').focus();
        });
        byId('theatre-previous-step').addEventListener('click', () => showStep(1));

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            setError('theatre-step-two-error');
            if (!form.reportValidity()) return;
            if (byId('manager-password').value !== byId('manager-password-confirm').value) {
                setError('theatre-step-two-error', 'The passwords do not match.');
                byId('manager-password-confirm').focus();
                return;
            }
            const submit = byId('theatre-submit');
            submit.disabled = true;
            submit.textContent = 'Submitting…';
            const payload = {
                theatreName: byId('theatre-name').value.trim(),
                cityId: Number(citySelect.value),
                address: byId('theatre-address').value.trim(),
                licenseNumber: byId('theatre-license').value.trim(),
                totalScreens: Number(byId('theatre-screens').value),
                seatingCapacity: Number(byId('theatre-capacity').value),
                managerName: byId('manager-name').value.trim(),
                managerEmail: byId('manager-email').value.trim(),
                managerPhone: byId('manager-phone').value.replace(/\D/g, ''),
                password: byId('manager-password').value
            };
            try {
                const application = await PortalAPI.registerTheatre(payload);
                byId('theatre-application-id').textContent = `#${application.id}`;
                byId('theatre-registration-form-wrap').hidden = true;
                byId('theatre-registration-success').hidden = false;
            } catch (error) {
                setError('theatre-step-two-error', errorText(error));
            } finally {
                submit.disabled = false;
                submit.textContent = 'Submit for review';
            }
        });
    }

    async function initManagerPortal() {
        const form = byId('theatre-manager-login-form');
        if (!form) return;
        const loginView = byId('theatre-manager-login-view');
        const dashboard = byId('theatre-manager-dashboard');
        const storedUser = typeof getPortalUser === 'function' ? getPortalUser() : null;
        const storedToken = sessionStorage.getItem('tixify_portal_token');
        const defaultBookingRules = { maxSeatsPerBooking: 10, minSeatsRequired: 1, allowCrossTierSelection: true, preventSingleSeatGap: true, seatHoldTimeoutSeconds: 600 };
        let screenBookingRules = { ...defaultBookingRules };
        let screenBlockedSeats = [];
        const showLoginError = (message) => setError('theatre-manager-login-error', message);

        function addTierEditorRow(tier = {}) {
            const row = document.createElement('div');
            row.className = 'screen-tier-row';
            const color = /^#[0-9a-f]{6}$/i.test(tier.color || '') ? tier.color : '#2563eb';
            row.innerHTML = `<div class="screen-tier-fields">
                <label>Section name<input class="screen-tier-name" maxlength="40" value="${escapeHtml(tier.name || '')}" placeholder="Premium" required></label>
                <label>Rows<input class="screen-tier-rows" value="${escapeHtml((tier.rows || []).join(', '))}" placeholder="A, B" required></label>
                <label>Seats in each row<input class="screen-tier-seats" type="number" min="1" max="30" value="${escapeHtml(tier.seatsPerRow || 10)}" required></label>
                <label>Price per seat (₹)<input class="screen-tier-price" type="number" min="1" max="100000" step="0.01" value="${escapeHtml(tier.price ?? '')}" placeholder="250" required></label>
                <label>Seat color<input class="screen-tier-color" type="color" value="${color}" aria-label="${escapeHtml(tier.name || 'Section')} seat color"></label>
            </div><button class="btn btn-outline btn-sm screen-tier-remove" type="button" aria-label="Remove price section">Remove</button>`;
            byId('theatre-screen-tier-editor').appendChild(row);
            row.querySelectorAll('input').forEach((input) => input.addEventListener('input', syncTierLayout));
            row.querySelector('.screen-tier-remove').addEventListener('click', () => { row.remove(); syncTierLayout(); });
            syncTierLayout();
        }

        function syncTierLayout() {
            const editor = byId('theatre-screen-tier-editor');
            const summary = byId('screen-tier-summary');
            const output = byId('theatre-screen-layout');
            const cards = [...editor.querySelectorAll('.screen-tier-row')];
            if (!cards.length) {
                output.value = '';
                summary.textContent = 'No custom row prices. The show’s base ticket price will be used.';
                summary.classList.remove('is-error');
                return { error: '', count: 0 };
            }
            const tiers = [];
            const usedRows = new Set();
            let count = 0;
            let error = '';
            cards.forEach((card, index) => {
                const name = card.querySelector('.screen-tier-name').value.trim();
                const rows = card.querySelector('.screen-tier-rows').value.split(/[\s,]+/).map((value) => value.trim().toUpperCase()).filter(Boolean);
                const seatsPerRow = Number(card.querySelector('.screen-tier-seats').value);
                const price = Number(card.querySelector('.screen-tier-price').value);
                const color = card.querySelector('.screen-tier-color').value;
                if (!name || !rows.length || !Number.isInteger(seatsPerRow) || seatsPerRow < 1 || seatsPerRow > 30 || !Number.isFinite(price) || price <= 0) error ||= 'Complete each price section with a name, row labels, seat count, and price.';
                if (rows.some((rowName) => !/^[A-Z]{1,3}$/.test(rowName))) error ||= 'Use row labels made from letters, such as A, B, or AA.';
                if (rows.some((rowName) => usedRows.has(rowName))) error ||= 'Each screen row can belong to only one price section.';
                rows.forEach((rowName) => usedRows.add(rowName));
                count += rows.length * (Number.isInteger(seatsPerRow) ? seatsPerRow : 0);
                tiers.push({ tierId: `section-${index + 1}`, name, price, color, rows, seatsPerRow, minSeats: 1, maxSeats: 10 });
            });
            const capacity = Number(byId('theatre-screen-seats').value);
            if (capacity && count !== capacity) error ||= `These rows add up to ${count} seats; this screen is set to ${capacity}. Adjust the row sections to match.`;
            const names = tiers.map((tier) => tier.name.toLocaleLowerCase());
            if (new Set(names).size !== names.length) error ||= 'Give each price section a different name.';
            const layout = { tiers, bookingRules: screenBookingRules, blockedSeats: screenBlockedSeats };
            output.value = JSON.stringify(layout);
            summary.textContent = error || `${tiers.length} price section${tiers.length === 1 ? '' : 's'} · ${count} seats configured. Prices are checked again at checkout.`;
            summary.classList.toggle('is-error', Boolean(error));
            return { error, count };
        }

        function populateTierEditor(screen) {
            const editor = byId('theatre-screen-tier-editor');
            editor.replaceChildren();
            screenBookingRules = { ...defaultBookingRules };
            screenBlockedSeats = [];
            if (!screen?.seatLayoutJson) { syncTierLayout(); return; }
            try {
                const layout = JSON.parse(screen.seatLayoutJson);
                screenBookingRules = { ...defaultBookingRules, ...(layout.bookingRules || {}) };
                screenBlockedSeats = Array.isArray(layout.blockedSeats) ? layout.blockedSeats : [];
                (layout.tiers || []).forEach(addTierEditorRow);
                syncTierLayout();
            } catch {
                setError('theatre-screen-error', 'This screen has an unreadable saved layout. Ask the platform administrator to review it before changing row prices.');
            }
        }

        byId('add-screen-tier').addEventListener('click', () => addTierEditorRow());
        byId('theatre-screen-seats').addEventListener('input', syncTierLayout);

        async function loadDashboard() {
            const info = await PortalAPI.dashboard();
            byId('theatre-manager-title').textContent = info.theatreName || 'Your theatre';
            byId('theatre-manager-city').textContent = info.cityName || '';
            byId('theatre-manager-status').textContent = info.status || 'ACTIVE';
            byId('theatre-manager-stats').innerHTML = [
                ['Screens', info.screenCount], ['Upcoming shows', info.activeShows], ['Bookings', info.bookings], ['Paid revenue', moneyText(info.revenue)]
            ].map(([label, value]) => `<article class="portal-stat"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></article>`).join('');
            loginView.hidden = true;
            dashboard.hidden = false;
            await Promise.all([loadManagerMovies(), loadManagerScreens(), loadManagerShows(), loadManagerBookings()]);
        }

        form.addEventListener('submit', async (event) => {
            event.preventDefault();
            showLoginError('');
            if (!form.reportValidity()) return;
            const submit = byId('theatre-manager-login-submit');
            submit.disabled = true;
            submit.textContent = 'Signing in…';
            try {
                const result = await UserAPI.portalLogin({ email: byId('theatre-manager-email').value.trim(), password: byId('theatre-manager-password').value });
                if (result.role !== 'THEATRE_ADMIN') throw new Error('Use the Super Admin portal for this account.');
                setPortalUser(result);
                await loadDashboard();
            } catch (error) {
                showLoginError(errorText(error));
            } finally {
                submit.disabled = false;
                submit.textContent = 'Sign in to theatre portal';
            }
        });

        if (storedToken && storedUser?.role === 'THEATRE_ADMIN') {
            try { await loadDashboard(); }
            catch (error) { showLoginError(`${errorText(error)} Sign in again if your session expired.`); }
        }

        document.querySelectorAll('[data-manager-tab]').forEach((button) => button.addEventListener('click', () => {
            document.querySelectorAll('[data-manager-tab]').forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
            document.querySelectorAll('[data-manager-panel]').forEach((panel) => { panel.hidden = panel.dataset.managerPanel !== button.dataset.managerTab; });
        }));
        document.querySelectorAll('[data-manager-panel]').forEach((panel) => { panel.hidden = panel.dataset.managerPanel !== 'shows'; });

        async function loadManagerMovies() {
            const select = byId('theatre-show-movie');
            try {
                const movies = await MovieAPI.getAll();
                select.innerHTML = '<option value="">Choose movie</option>' + movies.map((movie) => `<option value="${escapeHtml(movie.id)}">${escapeHtml(movie.title)}</option>`).join('');
            } catch (error) { setError('theatre-show-error', `Could not load movies: ${errorText(error)}`); }
        }
        async function loadManagerScreens() {
            try {
                const [screens, info] = await Promise.all([PortalAPI.screens(), PortalAPI.dashboard()]);
                byId('theatre-show-screen').innerHTML = '<option value="">Choose screen</option>' + screens.map((screen) => `<option value="${escapeHtml(screen.id)}">${escapeHtml(screen.name)} · ${escapeHtml(screen.totalSeats)} seats</option>`).join('');
                byId('theatre-screen-capacity').textContent = `${screens.length} of ${info.totalScreens} screens · ${screens.reduce((sum, screen) => sum + Number(screen.totalSeats || 0), 0)} of ${info.seatingCapacity} seats assigned`;
                const screenList = byId('theatre-screens-list');
                screenList.innerHTML = screens.length ? screens.map((screen) => `<article class="portal-row-card"><div><h3>${escapeHtml(screen.name)}</h3><p>${escapeHtml(screen.totalSeats)} seats · Screen ID ${escapeHtml(screen.id)}</p></div><div class="portal-row-actions"><span class="portal-status active">READY</span><button class="btn btn-outline btn-sm" type="button" data-edit-screen="${escapeHtml(screen.id)}">Rename</button></div></article>`).join('') : '<div class="portal-empty">Add your first screen to start scheduling shows.</div>';
                screenList.querySelectorAll('[data-edit-screen]').forEach((button) => button.addEventListener('click', () => {
                    const screen = screens.find((item) => String(item.id) === button.dataset.editScreen);
                    if (!screen) return;
                    byId('theatre-screen-id').value = screen.id;
                    byId('theatre-screen-name').value = screen.name || '';
                    byId('theatre-screen-seats').value = screen.totalSeats || '';
                    populateTierEditor(screen);
                    byId('theatre-screen-seats').readOnly = true;
                    byId('theatre-screen-save').textContent = 'Save screen name';
                    byId('theatre-screen-cancel-edit').hidden = false;
                    byId('theatre-screen-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
                }));
            } catch (error) { setError('theatre-screen-error', errorText(error)); }
        }
        async function loadManagerShows() {
            try {
                const shows = await PortalAPI.shows();
                const occupancyResults = await Promise.allSettled(shows.map((show) => ShowAPI.getOccupancy(show.id)));
                const list = byId('theatre-shows-list');
                list.innerHTML = shows.length ? shows.map((show, index) => {
                    const occupancy = occupancyResults[index].status === 'fulfilled' ? occupancyResults[index].value : null;
                    const percent = Number(occupancy?.occupancyPercentage || 0);
                    const occupancyClass = percent > 75 ? 'high' : percent > 40 ? 'moderate' : 'low';
                    const occupancyLabel = occupancy ? `${percent}% full · ${occupancy.bookedSeats}/${occupancy.totalSeats} seats` : 'Occupancy unavailable';
                    return `<article class="portal-row-card"><div><h3>${escapeHtml(show.movie?.title || 'Movie')}</h3><p>${escapeHtml(show.screen?.name || 'Screen')} · ${dateText(show.showDate)} · ${escapeHtml(show.startTime || '')} · ${moneyText(show.ticketPrice)}</p><span class="portal-occupancy ${occupancyClass}">${escapeHtml(occupancyLabel)}</span></div><div class="portal-row-actions"><button class="btn btn-outline btn-sm" type="button" data-edit-show="${escapeHtml(show.id)}">Edit</button><button class="btn btn-outline btn-sm" type="button" data-delete-show="${escapeHtml(show.id)}">Remove</button></div></article>`;
                }).join('') : '<div class="portal-empty">No showtimes yet. Add a show using the form above.</div>';
                list.querySelectorAll('[data-edit-show]').forEach((button) => button.addEventListener('click', () => {
                    const show = shows.find((item) => String(item.id) === button.dataset.editShow);
                    if (!show) return;
                    byId('theatre-show-id').value = show.id;
                    byId('theatre-show-movie').value = show.movie?.id || '';
                    byId('theatre-show-screen').value = show.screen?.id || '';
                    byId('theatre-show-date').value = show.showDate || '';
                    byId('theatre-show-price').value = show.ticketPrice || '';
                    byId('theatre-show-start').value = show.startTime || '';
                    byId('theatre-show-end').value = show.endTime || '';
                    byId('theatre-show-save').textContent = 'Save changes';
                    byId('theatre-show-cancel-edit').hidden = false;
                    byId('theatre-show-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
                }));
                list.querySelectorAll('[data-delete-show]').forEach((button) => button.addEventListener('click', async () => {
                    if (!confirm('Remove this showtime? Shows with bookings cannot be removed.')) return;
                    try { await PortalAPI.deleteShow(button.dataset.deleteShow); await loadManagerShows(); }
                    catch (error) { setError('theatre-show-error', errorText(error)); }
                }));
            } catch (error) { setError('theatre-show-error', errorText(error)); }
        }
        async function loadManagerBookings() {
            try {
                const bookings = await PortalAPI.bookings();
                byId('theatre-bookings-empty').hidden = bookings.length > 0;
                byId('theatre-bookings-list').innerHTML = bookings.map((booking) => `<tr><td>${escapeHtml(booking.customerName)}<br><small>${escapeHtml(booking.customerEmail)}</small></td><td>${escapeHtml(booking.movieTitle)}<br><small>${escapeHtml(booking.screenName)} · ${dateText(booking.showDate)} ${escapeHtml(booking.showTime || '')}</small></td><td>${escapeHtml((booking.seats || []).join(', '))}</td><td>${escapeHtml(booking.paymentStatus || booking.bookingStatus)}</td><td>${moneyText(booking.totalPrice)}</td></tr>`).join('');
            } catch (error) { byId('theatre-bookings-list').innerHTML = `<tr><td colspan="5">${escapeHtml(errorText(error))}</td></tr>`; }
        }

        byId('theatre-screen-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            setError('theatre-screen-error');
            const layout = syncTierLayout();
            if (layout.error) { setError('theatre-screen-error', layout.error); return; }
            const seatLayoutJson = byId('theatre-screen-layout').value || null;
            const data = { name: byId('theatre-screen-name').value.trim(), totalSeats: Number(byId('theatre-screen-seats').value), seatLayoutJson };
            try {
                const id = byId('theatre-screen-id').value;
                if (id) await PortalAPI.updateScreen(id, data); else await PortalAPI.addScreen(data);
                resetScreenForm();
                await Promise.all([loadManagerScreens(), loadManagerShows()]);
            } catch (error) { setError('theatre-screen-error', errorText(error)); }
        });
        function resetScreenForm() {
            byId('theatre-screen-form').reset();
            byId('theatre-screen-id').value = '';
            byId('theatre-screen-seats').readOnly = false;
            byId('theatre-screen-save').textContent = 'Add screen';
            byId('theatre-screen-cancel-edit').hidden = true;
            screenBookingRules = { ...defaultBookingRules };
            screenBlockedSeats = [];
            byId('theatre-screen-tier-editor').replaceChildren();
            syncTierLayout();
        }
        byId('theatre-screen-cancel-edit').addEventListener('click', resetScreenForm);
        byId('theatre-show-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            setError('theatre-show-error');
            if (!event.currentTarget.reportValidity()) return;
            const data = {
                movieId: Number(byId('theatre-show-movie').value), screenId: Number(byId('theatre-show-screen').value),
                showDate: byId('theatre-show-date').value, ticketPrice: Number(byId('theatre-show-price').value),
                startTime: byId('theatre-show-start').value, endTime: byId('theatre-show-end').value || null
            };
            try {
                const id = byId('theatre-show-id').value;
                if (id) await PortalAPI.updateShow(id, data); else await PortalAPI.addShow(data);
                resetShowForm();
                await Promise.all([loadManagerShows(), loadDashboard()]);
            } catch (error) { setError('theatre-show-error', errorText(error)); }
        });
        function resetShowForm() {
            byId('theatre-show-form').reset();
            byId('theatre-show-id').value = '';
            byId('theatre-show-save').textContent = 'Add show';
            byId('theatre-show-cancel-edit').hidden = true;
        }
        byId('theatre-show-cancel-edit').addEventListener('click', resetShowForm);
    }

    async function initSuperAdmin() {
        const root = byId('super-admin-approvals');
        if (!root) return;
        document.querySelectorAll('[data-super-tab]').forEach((button) => button.addEventListener('click', () => {
            document.querySelectorAll('[data-super-tab]').forEach((tab) => tab.setAttribute('aria-selected', String(tab === button)));
            document.querySelectorAll('[data-super-panel]').forEach((panel) => { panel.hidden = panel.dataset.superPanel !== button.dataset.superTab; });
            if (button.dataset.superTab === 'movies') renderMovies();
            if (button.dataset.superTab === 'cities') renderCities();
        }));
        const list = byId('super-admin-theatre-list');
        const filter = byId('super-admin-status-filter');
        const message = byId('super-admin-approval-message');
        const rejectDialog = byId('super-admin-reject-dialog');
        const suspendDialog = byId('super-admin-suspend-dialog');
        const movieDialog = byId('super-admin-movie-dialog');
        const cityDialog = byId('super-admin-city-dialog');
        let selectedRejectId = null;
        let selectedSuspension = null;
        byId('super-admin-reject-cancel').addEventListener('click', () => rejectDialog.close());
        byId('super-admin-suspend-cancel').addEventListener('click', () => suspendDialog.close());
        byId('super-admin-reject-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            const reason = byId('super-admin-reject-reason').value.trim();
            if (!reason || !selectedRejectId) return;
            const submit = byId('super-admin-reject-submit');
            submit.disabled = true;
            try {
                await PortalAPI.setTheatreStatus(selectedRejectId, 'REJECTED', reason);
                rejectDialog.close();
                event.currentTarget.reset();
                message.textContent = 'Theatre application rejected.';
                await render();
            } catch (error) { setError('super-admin-reject-error', errorText(error)); }
            finally { submit.disabled = false; selectedRejectId = null; }
        });

        function askSuspension(type, id, name) {
            selectedSuspension = { type, id };
            byId('super-admin-suspend-title').textContent = `Suspend ${type}`;
            byId('super-admin-suspend-copy').textContent = `Add a reason for suspending ${name}. Its public listing and upcoming shows will be hidden.`;
            byId('super-admin-suspend-form').reset();
            setError('super-admin-suspend-error');
            suspendDialog.showModal();
            byId('super-admin-suspend-reason').focus();
        }

        byId('super-admin-suspend-form').addEventListener('submit', async (event) => {
            event.preventDefault();
            if (!selectedSuspension) return;
            const reason = byId('super-admin-suspend-reason').value.trim();
            if (!reason) return;
            const submit = byId('super-admin-suspend-submit');
            submit.disabled = true;
            try {
                const { type, id } = selectedSuspension;
                if (type === 'theatre') await PortalAPI.setTheatreStatus(id, 'SUSPENDED', reason);
                if (type === 'movie') await PortalAPI.setMovieStatus(id, 'SUSPENDED', reason);
                if (type === 'city') await PortalAPI.setCityStatus(id, 'SUSPENDED', reason);
                suspendDialog.close();
                if (type === 'theatre') await render();
                if (type === 'movie') await renderMovies();
                if (type === 'city') await renderCities();
            } catch (error) { setError('super-admin-suspend-error', errorText(error)); }
            finally { submit.disabled = false; selectedSuspension = null; }
        });

        const movieForm = byId('super-admin-movie-form');
        byId('super-admin-add-movie').addEventListener('click', () => {
            resetMovieForm();
            movieDialog.showModal();
            byId('super-admin-movie-title').focus();
        });
        movieForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            setError('super-admin-movie-error');
            if (!movieForm.reportValidity()) return;
            let castCrewJson = null;
            const castValue = byId('super-admin-movie-cast').value.trim();
            if (castValue) {
                try { JSON.parse(castValue); castCrewJson = castValue; }
                catch { setError('super-admin-movie-error', 'Cast and crew must be valid JSON.'); return; }
            }
            const data = {
                title: byId('super-admin-movie-title').value.trim(), slug: byId('super-admin-movie-slug').value.trim() || null,
                genre: byId('super-admin-movie-genre').value.trim(), language: byId('super-admin-movie-language').value.trim(),
                certification: byId('super-admin-movie-certification').value || null,
                durationMinutes: Number(byId('super-admin-movie-runtime').value),
                rating: byId('super-admin-movie-rating').value ? Number(byId('super-admin-movie-rating').value) : null,
                releaseDate: byId('super-admin-movie-release').value || null,
                posterUrl: byId('super-admin-movie-poster').value.trim(),
                wideBannerUrl: byId('super-admin-movie-banner').value.trim() || null,
                trailerUrl: byId('super-admin-movie-trailer').value.trim() || null,
                castCrewJson, description: byId('super-admin-movie-description').value.trim()
            };
            const submit = byId('super-admin-movie-save');
            submit.disabled = true;
            try {
                const id = byId('super-admin-movie-id').value;
                if (id) await MovieAPI.update(id, data); else await MovieAPI.add(data);
                resetMovieForm();
                await renderMovies();
                message.textContent = 'Movie details saved.';
            } catch (error) { setError('super-admin-movie-error', errorText(error)); }
            finally { submit.disabled = false; }
        });

        function resetMovieForm() {
            movieForm.reset();
            byId('super-admin-movie-id').value = '';
            byId('super-admin-movie-form-title').textContent = 'Add movie';
            byId('super-admin-movie-save').textContent = 'Save movie';
            if (movieDialog.open) movieDialog.close();
        }
        byId('super-admin-movie-cancel').addEventListener('click', resetMovieForm);

        async function renderMovies() {
            const movieList = byId('super-admin-movie-list');
            const movieMessage = byId('super-admin-movie-message');
            movieMessage.textContent = 'Loading movies…';
            try {
                const movies = await PortalAPI.movies();
                movieMessage.textContent = `${movies.length} movie${movies.length === 1 ? '' : 's'} on Tixify`;
                movieList.innerHTML = movies.length ? movies.map((movie) => {
                    const status = movie.status || 'ACTIVE';
                    const statusClass = status === 'SUSPENDED' || status === 'ARCHIVED' ? 'suspended' : 'active';
                    return `<article class="portal-row-card"><div><div class="governance-title-row"><h3>${escapeHtml(movie.title)}</h3><span class="portal-status ${statusClass}">${escapeHtml(status)}</span></div><p>${escapeHtml([movie.genre, movie.language, movie.certification, movie.durationMinutes ? `${movie.durationMinutes} min` : ''].filter(Boolean).join(' · '))}</p>${movie.suspensionReason ? `<small>Suspension reason: ${escapeHtml(movie.suspensionReason)}</small>` : ''}</div><div class="portal-row-actions"><button class="btn btn-outline btn-sm" type="button" data-edit-movie="${escapeHtml(movie.id)}">Edit</button>${status === 'SUSPENDED' ? `<button class="btn btn-primary btn-sm" type="button" data-resume-movie="${escapeHtml(movie.id)}">Reactivate</button>` : `<button class="btn btn-outline btn-sm" type="button" data-suspend-movie="${escapeHtml(movie.id)}">Suspend</button>`}</div></article>`;
                }).join('') : '<div class="portal-empty">No movie records yet. Add the first movie above.</div>';
                movieList.querySelectorAll('[data-edit-movie]').forEach((button) => button.addEventListener('click', () => {
                    const movie = movies.find((item) => String(item.id) === button.dataset.editMovie);
                    if (!movie) return;
                    byId('super-admin-movie-id').value = movie.id;
                    byId('super-admin-movie-title').value = movie.title || '';
                    byId('super-admin-movie-slug').value = movie.slug || '';
                    byId('super-admin-movie-genre').value = movie.genre || '';
                    byId('super-admin-movie-language').value = movie.language || '';
                    byId('super-admin-movie-certification').value = movie.certification || '';
                    byId('super-admin-movie-runtime').value = movie.durationMinutes || '';
                    byId('super-admin-movie-rating').value = movie.rating ?? '';
                    byId('super-admin-movie-release').value = movie.releaseDate || '';
                    byId('super-admin-movie-poster').value = movie.posterUrl || '';
                    byId('super-admin-movie-banner').value = movie.wideBannerUrl || '';
                    byId('super-admin-movie-trailer').value = movie.trailerUrl || '';
                    byId('super-admin-movie-cast').value = movie.castCrewJson || '';
                    byId('super-admin-movie-description').value = movie.description || '';
                    byId('super-admin-movie-form-title').textContent = 'Edit movie';
                    byId('super-admin-movie-save').textContent = 'Save changes';
                    movieDialog.showModal();
                    byId('super-admin-movie-title').focus();
                }));
                movieList.querySelectorAll('[data-suspend-movie]').forEach((button) => button.addEventListener('click', () => {
                    const movie = movies.find((item) => String(item.id) === button.dataset.suspendMovie);
                    if (movie) askSuspension('movie', movie.id, movie.title);
                }));
                movieList.querySelectorAll('[data-resume-movie]').forEach((button) => button.addEventListener('click', async () => {
                    button.disabled = true;
                    try { await PortalAPI.setMovieStatus(button.dataset.resumeMovie, 'ACTIVE'); await renderMovies(); }
                    catch (error) { movieMessage.textContent = errorText(error); button.disabled = false; }
                }));
            } catch (error) { movieMessage.textContent = errorText(error); movieList.innerHTML = '<div class="portal-empty">Could not load movies. Try again.</div>'; }
        }

        const cityForm = byId('super-admin-city-form');
        byId('super-admin-add-city').addEventListener('click', () => {
            cityForm.reset();
            setError('super-admin-city-error');
            cityDialog.showModal();
            byId('super-admin-city-name').focus();
        });
        byId('super-admin-city-cancel').addEventListener('click', () => cityDialog.close());
        cityForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            setError('super-admin-city-error');
            if (!cityForm.reportValidity()) return;
            try {
                await CityAPI.add({ name: byId('super-admin-city-name').value.trim(), state: byId('super-admin-city-state').value.trim() });
                cityForm.reset();
                cityDialog.close();
                await renderCities();
            } catch (error) { setError('super-admin-city-error', errorText(error)); }
        });

        async function renderCities() {
            const cityList = byId('super-admin-city-list');
            const cityMessage = byId('super-admin-city-message');
            cityMessage.textContent = 'Loading cities…';
            try {
                const cities = await PortalAPI.cities();
                cityMessage.textContent = `${cities.length} platform cities`;
                cityList.innerHTML = cities.length ? cities.map((city) => {
                    const status = city.active === false ? 'SUSPENDED' : 'ACTIVE';
                    return `<article class="portal-row-card"><div><div class="governance-title-row"><h3>${escapeHtml(city.name)}</h3><span class="portal-status ${status === 'ACTIVE' ? 'active' : 'suspended'}">${status}</span></div><p>${escapeHtml(city.state || 'State not set')}</p>${city.suspensionReason ? `<small>Suspension reason: ${escapeHtml(city.suspensionReason)}</small>` : ''}</div><div class="portal-row-actions">${status === 'ACTIVE' ? `<button class="btn btn-outline btn-sm" type="button" data-suspend-city="${escapeHtml(city.id)}">Suspend</button>` : `<button class="btn btn-primary btn-sm" type="button" data-resume-city="${escapeHtml(city.id)}">Reactivate</button>`}</div></article>`;
                }).join('') : '<div class="portal-empty">No cities have been added yet.</div>';
                cityList.querySelectorAll('[data-suspend-city]').forEach((button) => button.addEventListener('click', () => {
                    const city = cities.find((item) => String(item.id) === button.dataset.suspendCity);
                    if (city) askSuspension('city', city.id, city.name);
                }));
                cityList.querySelectorAll('[data-resume-city]').forEach((button) => button.addEventListener('click', async () => {
                    button.disabled = true;
                    try { await PortalAPI.setCityStatus(button.dataset.resumeCity, 'ACTIVE'); await renderCities(); }
                    catch (error) { cityMessage.textContent = errorText(error); button.disabled = false; }
                }));
            } catch (error) { cityMessage.textContent = errorText(error); cityList.innerHTML = '<div class="portal-empty">Could not load cities. Try again.</div>'; }
        }
        const render = async () => {
            message.textContent = 'Loading theatre applications…';
            try {
                const applications = await PortalAPI.theatres(filter.value);
                message.textContent = `${applications.length} theatre${applications.length === 1 ? '' : 's'}`;
                list.innerHTML = applications.length ? applications.map((app) => {
                    const status = String(app.status || 'PENDING').toLowerCase();
                    const actionButtons = app.status === 'PENDING'
                        ? `<button class="btn btn-primary btn-sm" data-status="ACTIVE" data-id="${escapeHtml(app.id)}">Approve</button><button class="btn btn-outline btn-sm" data-status="REJECTED" data-id="${escapeHtml(app.id)}">Reject</button>`
                        : app.status === 'ACTIVE'
                            ? `<button class="btn btn-outline btn-sm" data-status="SUSPENDED" data-id="${escapeHtml(app.id)}">Suspend</button>`
                            : app.status === 'SUSPENDED'
                                ? `<button class="btn btn-primary btn-sm" data-status="ACTIVE" data-id="${escapeHtml(app.id)}">Reactivate</button>` : '';
                    return `<article class="portal-row-card"><div><div class="governance-title-row"><h3>${escapeHtml(app.name)}</h3><span class="portal-status ${escapeHtml(status)}">${escapeHtml(app.status)}</span></div><p>${escapeHtml(app.cityName)} · ${escapeHtml(app.address)}</p><p>${escapeHtml(app.managerName)} · ${escapeHtml(app.managerEmail)} · ${escapeHtml(app.managerPhone)}</p><small>${escapeHtml(app.totalScreens)} screens · ${escapeHtml(app.seatingCapacity)} seats · Licence ${escapeHtml(app.licenseNumber)} · Submitted ${escapeHtml(app.createdAt || '—')}</small>${app.rejectionReason ? `<p>Rejection reason: ${escapeHtml(app.rejectionReason)}</p>` : ''}${app.suspensionReason ? `<p>Suspension reason: ${escapeHtml(app.suspensionReason)}</p>` : ''}</div><div class="portal-row-actions">${actionButtons}</div></article>`;
                }).join('') : '<div class="portal-empty">No applications match this filter.</div>';
                list.querySelectorAll('[data-status]').forEach((button) => button.addEventListener('click', async () => {
                    const status = button.dataset.status;
                    if (status === 'REJECTED') {
                        selectedRejectId = button.dataset.id;
                        setError('super-admin-reject-error');
                        byId('super-admin-reject-form').reset();
                        rejectDialog.showModal();
                        byId('super-admin-reject-reason').focus();
                        return;
                    }
                    if (status === 'SUSPENDED') {
                        const theatre = applications.find((item) => String(item.id) === button.dataset.id);
                        if (theatre) askSuspension('theatre', theatre.id, theatre.name);
                        return;
                    }
                    button.disabled = true;
                    try {
                        await PortalAPI.setTheatreStatus(button.dataset.id, status);
                        message.textContent = `Theatre ${status.toLowerCase()}.`;
                        await render();
                    } catch (error) { message.textContent = errorText(error); button.disabled = false; }
                }));
            } catch (error) {
                message.textContent = errorText(error);
                list.innerHTML = '<div class="portal-empty">Could not load theatre applications. Use the retry button.</div>';
            }
        };
        filter.addEventListener('change', render);
        byId('super-admin-refresh').addEventListener('click', render);
        byId('super-admin-movie-refresh').addEventListener('click', renderMovies);
        byId('super-admin-city-refresh').addEventListener('click', renderCities);
        render();
    }

    document.addEventListener('DOMContentLoaded', () => {
        initRegistration();
        initManagerPortal();
        initSuperAdmin();
    });
})();
