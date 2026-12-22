import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CityAPI, PortalAPI } from '../api';
import { Layout } from '../components';

export function TheatreRegistrationPage() {
  const [cities, setCities] = useState([]);
  const [step, setStep] = useState(1);
  const [applicationId, setApplicationId] = useState(null);

  const [theatreName, setTheatreName] = useState('');
  const [cityId, setCityId] = useState('');
  const [address, setAddress] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [totalScreens, setTotalScreens] = useState('');
  const [seatingCapacity, setSeatingCapacity] = useState('');

  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPhone, setManagerPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [stepOneError, setStepOneError] = useState('');
  const [stepTwoError, setStepTwoError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const stepOneRef = useRef(null);
  const formRef = useRef(null);
  const managerNameRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  useEffect(() => {
    CityAPI.getAll()
      .then((list) => setCities(Array.isArray(list) ? list : []))
      .catch((error) =>
        setStepOneError(`Could not load cities: ${error.message || 'Please try again.'}`)
      );
  }, []);

  const handleNextStep = () => {
    setStepOneError('');
    const fields = [...(stepOneRef.current?.querySelectorAll('input, select') || [])];
    const invalid = fields.find((field) => !field.reportValidity());
    if (invalid) return;
    setStep(2);
    setTimeout(() => managerNameRef.current?.focus(), 0);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStepTwoError('');
    if (!formRef.current?.reportValidity()) return;
    if (password !== confirmPassword) {
      setStepTwoError('The passwords do not match.');
      confirmPasswordRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const application = await PortalAPI.registerTheatre({
        theatreName: theatreName.trim(),
        cityId: Number(cityId),
        address: address.trim(),
        licenseNumber: licenseNumber.trim(),
        totalScreens: Number(totalScreens),
        seatingCapacity: Number(seatingCapacity),
        managerName: managerName.trim(),
        managerEmail: managerEmail.trim(),
        managerPhone: managerPhone.replace(/\D/g, ''),
        password,
      });
      setApplicationId(application.id);
    } catch (error) {
      setStepTwoError(error.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout bodyClass="portal-page">
      <main className="portal-shell">
        <div className="portal-split">
          <aside className="portal-story">
            <p className="eyebrow" style={{ color: '#bfdbfe' }}>
              TIXIFY THEATRE PARTNERS
            </p>
            <h1>Bring your cinema to more moviegoers.</h1>
            <p>
              Submit your theatre for review. Once approved, your dedicated manager can publish
              screens and showtimes for customers to book.
            </p>
            <ul className="portal-story-list">
              <li>Reach local audiences across Maharashtra</li>
              <li>Manage showtimes and ticket prices</li>
              <li>Track bookings from one private portal</li>
            </ul>
          </aside>

          <section className="portal-form-panel">
            <p className="eyebrow">PARTNER APPLICATION</p>
            <h2>Register your theatre</h2>
            <p>
              Submit the theatre and manager details. Your application starts as pending and is
              reviewed by Tixify.
            </p>

            {applicationId == null ? (
              <div id="theatre-registration-form-wrap">
                <div className="portal-stepper" aria-label="Application steps">
                  <div
                    className={`portal-step${step === 1 ? ' is-current' : ' is-complete'}`}
                  >
                    <b>1</b> Theatre details
                  </div>
                  <div className={`portal-step${step === 2 ? ' is-current' : ''}`}>
                    <b>2</b> Manager account
                  </div>
                </div>

                <form
                  id="theatre-registration-form"
                  ref={formRef}
                  className="portal-form"
                  noValidate
                  onSubmit={handleSubmit}
                >
                  <section className="portal-step-panel" ref={stepOneRef} hidden={step !== 1}>
                    <div className="portal-form-grid">
                      <div className="form-group">
                        <label htmlFor="theatre-name">Theatre name</label>
                        <input
                          id="theatre-name"
                          maxLength={120}
                          autoComplete="organization"
                          value={theatreName}
                          onChange={(e) => setTheatreName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="theatre-city">City</label>
                        <select
                          id="theatre-city"
                          value={cityId}
                          onChange={(e) => setCityId(e.target.value)}
                          required
                        >
                          <option value="">Choose a city</option>
                          {cities.map((city) => (
                            <option key={city.id} value={city.id}>
                              {city.name}
                              {city.state ? `, ${city.state}` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group" style={{ gridColumn: '1/-1' }}>
                        <label htmlFor="theatre-address">Full address</label>
                        <input
                          id="theatre-address"
                          maxLength={240}
                          autoComplete="street-address"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="theatre-license">Cinema licence number</label>
                        <input
                          id="theatre-license"
                          maxLength={100}
                          value={licenseNumber}
                          onChange={(e) => setLicenseNumber(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="theatre-screens">Registered screen count</label>
                        <input
                          id="theatre-screens"
                          type="number"
                          min={1}
                          max={100}
                          value={totalScreens}
                          onChange={(e) => setTotalScreens(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="theatre-capacity">Total seating capacity</label>
                        <input
                          id="theatre-capacity"
                          type="number"
                          min={1}
                          value={seatingCapacity}
                          onChange={(e) => setSeatingCapacity(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <p className="portal-form-error" id="theatre-step-one-error" aria-live="polite">
                      {stepOneError}
                    </p>
                    <button
                      className="btn btn-primary btn-block"
                      id="theatre-next-step"
                      type="button"
                      onClick={handleNextStep}
                    >
                      Continue to manager details
                    </button>
                  </section>

                  <section className="portal-step-panel" hidden={step !== 2}>
                    <div className="portal-form-grid">
                      <div className="form-group">
                        <label htmlFor="manager-name">Manager full name</label>
                        <input
                          ref={managerNameRef}
                          id="manager-name"
                          autoComplete="name"
                          value={managerName}
                          onChange={(e) => setManagerName(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="manager-email">Manager email</label>
                        <input
                          id="manager-email"
                          type="email"
                          autoComplete="email"
                          value={managerEmail}
                          onChange={(e) => setManagerEmail(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="manager-phone">Indian mobile number</label>
                        <input
                          id="manager-phone"
                          type="tel"
                          inputMode="numeric"
                          pattern="[6-9][0-9]{9}"
                          maxLength={10}
                          placeholder="10-digit number"
                          value={managerPhone}
                          onChange={(e) => setManagerPhone(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label htmlFor="manager-password">Create password</label>
                        <input
                          id="manager-password"
                          type="password"
                          minLength={8}
                          autoComplete="new-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                      </div>
                      <div className="form-group" style={{ gridColumn: '1/-1' }}>
                        <label htmlFor="manager-password-confirm">Confirm password</label>
                        <input
                          ref={confirmPasswordRef}
                          id="manager-password-confirm"
                          type="password"
                          minLength={8}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <p className="portal-form-hint">
                      This account belongs to the theatre manager. It can access only this theatre
                      after approval.
                    </p>
                    <p className="portal-form-error" id="theatre-step-two-error" aria-live="polite">
                      {stepTwoError}
                    </p>
                    <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                      <button
                        className="btn btn-outline"
                        id="theatre-previous-step"
                        type="button"
                        onClick={() => setStep(1)}
                      >
                        Back
                      </button>
                      <button
                        className="btn btn-primary"
                        id="theatre-submit"
                        type="submit"
                        disabled={submitting}
                      >
                        {submitting ? 'Submitting…' : 'Submit for review'}
                      </button>
                    </div>
                  </section>
                </form>
              </div>
            ) : (
              <section
                className="portal-confirmation"
                id="theatre-registration-success"
                aria-live="polite"
              >
                <div className="portal-confirmation-mark" aria-hidden="true" />
                <h2>Application received</h2>
                <p>
                  Your theatre is waiting for Super Admin review. The manager can sign in after the
                  application is approved.
                </p>
                <div className="portal-application-id">
                  Application <span id="theatre-application-id">#{applicationId}</span>
                </div>
                <span className="portal-status pending">PENDING REVIEW</span>
                <Link
                  className="btn btn-outline"
                  to="/theatre-admin"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Theatre partner login
                </Link>
              </section>
            )}
          </section>
        </div>
      </main>
    </Layout>
  );
}
