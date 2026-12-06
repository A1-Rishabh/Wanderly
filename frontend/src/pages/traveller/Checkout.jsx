import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import { PriceBreakdown } from '../../components/booking/BookingCard.jsx';
import Button from '../../components/ui/Button.jsx';
import Input, { Select } from '../../components/ui/Input.jsx';
import { Skeleton } from '../../components/ui/Feedback.jsx';
import { CheckIcon } from '../../components/ui/Icons.jsx';
import { useToast } from '../../components/ui/Toast.jsx';
import { useAuth } from '../../hooks/index.js';
import { formatCurrency, formatDate, getTodayInputDate } from '../../utils/format.js';
import { createBooking, quoteBooking } from '../../services/api.js';
import { listPackages } from '../../services/api.js';
import { listTrips } from '../../services/api.js';

const STEPS = ['1. Details', '2. Payment', '3. Confirmation'];

const INDIAN_BANKS = [
  'State Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Punjab National Bank',
  'Bank of Baroda',
];

const formatCardNumber = (val) =>
  val
    .replace(/\D/g, '')
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

const formatCardExpiry = (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

const isValidCardExpiry = (expiry) => {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(expiry.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
};

const Checkout = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [packages, setPackages] = useState([]);
  const [trips, setTrips] = useState([]);
  const [packageId, setPackageId] = useState(searchParams.get('packageId') || '');
  const [startDate, setStartDate] = useState(searchParams.get('startDate') || '');
  const [tripId, setTripId] = useState('');
  const [travellers, setTravellers] = useState(() => {
    const count = Math.max(1, Number(searchParams.get('travellers')) || 1);
    return Array.from({ length: count }, (_, i) => ({
      name: i === 0 ? user?.name || '' : '',
      age: i === 0 ? 28 : 25,
    }));
  });
  const [contact, setContact] = useState({
    phone: user?.phone || '',
    email: user?.email || '',
    specialRequests: '',
  });
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [upiId, setUpiId] = useState('');
  const [card, setCard] = useState({
    holder: user?.name || '',
    number: '',
    expiry: '',
    cvv: '',
  });
  const [bankName, setBankName] = useState(INDIAN_BANKS[1]);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([listPackages({ limit: 50 }), listTrips()])
      .then(([pkgRes, tripRes]) => {
        const list = pkgRes.data.packages || [];
        setPackages(list);
        setTrips(tripRes.data.trips || []);
        if (!packageId && list.length > 0) setPackageId(list[0]._id);
      })
      .catch(() => {})
      .finally(() => setLoadingInit(false));
  }, [packageId]);

  useEffect(() => {
    if (!packageId || !startDate) return setQuote(null);
    setQuoteError('');
    quoteBooking({ packageId, startDate, travellerCount: travellers.length })
      .then((res) => setQuote(res.data))
      .catch((err) => {
        setQuote(null);
        setQuoteError(err.message || 'Unable to quote selected date');
      });
  }, [packageId, startDate, travellers.length]);

  const updateTraveller = (idx, field, value) => {
    setTravellers((prev) => prev.map((t, i) => (i === idx ? { ...t, [field]: value } : t)));
  };

  const applySavedTraveller = (idx, savedId) => {
    const saved = (user?.savedTravellers || []).find((t) => t._id === savedId);
    if (!saved) return;
    setTravellers((prev) =>
      prev.map((t, i) => (i === idx ? { name: saved.name, age: saved.age } : t))
    );
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    let paymentPayload = { method: paymentMethod };

    if (paymentMethod === 'upi') {
      if (!/^[\w.-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(upiId.trim())) {
        return showToast('Enter a valid UPI ID (e.g. name@upi).', 'error');
      }
      paymentPayload.upiId = upiId.trim();
    } else if (paymentMethod === 'card') {
      const digits = card.number.replace(/\D/g, '');
      if (card.holder.trim().length < 2) {
        return showToast('Enter the cardholder name.', 'error');
      }
      if (digits.length !== 16) {
        return showToast('Enter a valid 16-digit card number.', 'error');
      }
      if (!isValidCardExpiry(card.expiry)) {
        return showToast('Enter a valid future expiry date (MM/YY).', 'error');
      }
      if (!/^\d{3,4}$/.test(card.cvv.trim())) {
        return showToast('Enter a valid 3 or 4 digit CVV.', 'error');
      }
      paymentPayload.last4 = digits.slice(-4);
    } else if (paymentMethod === 'netbanking') {
      if (!bankName) {
        return showToast('Select a bank to continue with Netbanking.', 'error');
      }
      paymentPayload.bankName = bankName;
    }

    setSubmitting(true);
    try {
      const res = await createBooking({
        packageId,
        startDate,
        travellers: travellers.map((t) => ({ name: t.name, age: Number(t.age) })),
        contact,
        payment: paymentPayload,
        ...(tripId ? { tripId } : {}),
      });
      setConfirmedBooking(res.data.booking);
      showToast('Booking placed successfully!', 'success');
    } catch (err) {
      showToast(err.message || 'Checkout failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-extrabold text-ink">Checkout & Payment</h1>
          <div className="flex flex-wrap gap-2">
            {STEPS.map((step, i) => {
              const active = confirmedBooking ? i === 2 : quote ? i === 1 : i === 0;
              return (
                <span
                  key={step}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold ${
                    active ? 'bg-primary text-white' : 'bg-surface border border-subtle-border text-muted'
                  }`}
                >
                  {step}
                </span>
              );
            })}
          </div>
        </div>

        {confirmedBooking ? (
          <div className="card mx-auto max-w-xl space-y-5 p-8 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-status-confirmed">
              <CheckIcon className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-3xl font-bold text-ink">Booking Confirmed!</h2>
              <p className="mt-2 text-sm text-muted">
                Your booking reference is
              </p>
              <p className="mt-1 inline-block rounded-lg bg-canvas px-4 py-1.5 font-mono text-base font-extrabold text-primary border border-subtle-border">
                {confirmedBooking.bookingRef}
              </p>
            </div>

            <div className="rounded-xl bg-canvas p-4 text-left text-sm space-y-1.5 border border-subtle-border">
              <div className="flex justify-between">
                <span className="text-muted">Package</span>
                <span className="font-semibold text-ink">{confirmedBooking.packageId?.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Travel Dates</span>
                <span className="font-semibold text-ink">
                  {formatDate(confirmedBooking.startDate)} → {formatDate(confirmedBooking.endDate)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Payment</span>
                <span className="font-semibold text-status-confirmed">
                  {confirmedBooking.payment?.method?.toUpperCase()}
                  {confirmedBooking.payment?.detail ? ` (${confirmedBooking.payment.detail})` : ''} •{' '}
                  {confirmedBooking.payment?.status} ({confirmedBooking.payment?.transactionId})
                </span>
              </div>
              <div className="flex justify-between border-t border-subtle-border pt-2 font-bold">
                <span className="text-ink">Total Paid</span>
                <span className="text-primary">{formatCurrency(confirmedBooking.price?.total)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {confirmedBooking.tripId && (
                <Link to={`/traveller/trips?tripId=${confirmedBooking.tripId}`}>
                  <Button size="lg">View in My Trips</Button>
                </Link>
              )}
              <Link to="/traveller/bookings">
                <Button variant="secondary" size="lg">View My Booking</Button>
              </Link>
              <Link to="/packages">
                <Button variant="outline" size="lg">Browse More Packages</Button>
              </Link>
            </div>
          </div>
        ) : loadingInit ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <form onSubmit={handleCheckout} className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="min-w-0 space-y-6 lg:col-span-2">
                  <div className="card space-y-4 p-6">
                    <h2 className="text-lg font-bold text-ink">1. Package & Date</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Select label="Package" value={packageId} onChange={(e) => setPackageId(e.target.value)} required>
                        {packages.map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.title} ({p.destinationId?.name})
                          </option>
                        ))}
                      </Select>
                      <Input
                        label="Start Date"
                        type="date"
                        min={getTodayInputDate()}
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        required
                      />
                    </div>

                    {trips.length > 0 && (
                      <Select
                        label="Link to Planned Trip (optional)"
                        value={tripId}
                        onChange={(e) => setTripId(e.target.value)}
                      >
                        <option value="">None</option>
                        {trips
                          .filter((t) => t.status !== 'booked' && t.status !== 'completed')
                          .map((t) => (
                            <option key={t._id} value={t._id}>{t.title}</option>
                          ))}
                      </Select>
                    )}

                    {quoteError && (
                      <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-status-cancelled dark:bg-red-950/40">
                        {quoteError}
                      </p>
                    )}
                  </div>

                  <div className="card space-y-4 p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold text-ink">
                        2. Travellers ({travellers.length})
                      </h2>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setTravellers((p) => [...p, { name: '', age: 25 }])}
                        >
                          + Add Traveller
                        </Button>
                        {travellers.length > 1 && (
                          <Button size="sm" variant="ghost" onClick={() => setTravellers((p) => p.slice(0, -1))}>
                            Remove Last
                          </Button>
                        )}
                      </div>
                    </div>

                    {travellers.map((t, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 gap-3 rounded-xl bg-canvas p-3.5 sm:grid-cols-3"
                      >
                        <Input
                          label={`Traveller ${idx + 1} Name`}
                          value={t.name}
                          onChange={(e) => updateTraveller(idx, 'name', e.target.value)}
                          required
                        />
                        <Input
                          label="Age"
                          type="number"
                          min={0}
                          max={120}
                          value={t.age}
                          onChange={(e) => updateTraveller(idx, 'age', e.target.value)}
                          required
                        />
                        {(user?.savedTravellers || []).length > 0 && (
                          <Select
                            label="Quick-fill Saved"
                            defaultValue=""
                            onChange={(e) => applySavedTraveller(idx, e.target.value)}
                          >
                            <option value="">Choose companion...</option>
                            {user.savedTravellers.map((st) => (
                              <option key={st._id} value={st._id}>
                                {st.name} ({st.age})
                              </option>
                            ))}
                          </Select>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="card space-y-4 p-6">
                    <h2 className="text-lg font-bold text-ink">3. Contact & Payment</h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        label="Mobile Number"
                        value={contact.phone}
                        onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                        required
                      />
                      <Input
                        label="Contact Email"
                        type="email"
                        value={contact.email}
                        onChange={(e) => setContact({ ...contact, email: e.target.value })}
                        required
                      />
                    </div>
                    <Input
                      label="Special Requests (optional)"
                      value={contact.specialRequests}
                      onChange={(e) => setContact({ ...contact, specialRequests: e.target.value })}
                    />

                    <div className="grid grid-cols-3 gap-3">
                      {[
                        { id: 'upi', label: 'UPI' },
                        { id: 'card', label: 'Card' },
                        { id: 'netbanking', label: 'Netbanking' },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setPaymentMethod(m.id)}
                          className={`rounded-xl border px-3 py-2.5 text-sm font-semibold transition-all ${
                            paymentMethod === m.id
                              ? 'border-primary bg-primary/10 text-primary shadow-sm'
                              : 'border-subtle-border text-muted hover:bg-canvas'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {paymentMethod === 'upi' && (
                      <div className="rounded-xl bg-canvas p-3.5">
                        <Input
                          label="UPI ID"
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value)}
                          placeholder="yourname@upi"
                          required
                        />
                      </div>
                    )}

                    {paymentMethod === 'card' && (
                      <div className="space-y-3 rounded-xl bg-canvas p-3.5">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <Input
                            label="Cardholder Name"
                            placeholder="Name on card"
                            value={card.holder}
                            onChange={(e) => setCard((prev) => ({ ...prev, holder: e.target.value }))}
                            required
                          />
                          <Input
                            label="Card Number"
                            inputMode="numeric"
                            placeholder="1234 5678 9012 3456"
                            value={card.number}
                            onChange={(e) =>
                              setCard((prev) => ({
                                ...prev,
                                number: formatCardNumber(e.target.value),
                              }))
                            }
                            required
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <Input
                            label="Expiry (MM/YY)"
                            inputMode="numeric"
                            placeholder="08/28"
                            value={card.expiry}
                            onChange={(e) =>
                              setCard((prev) => ({
                                ...prev,
                                expiry: formatCardExpiry(e.target.value),
                              }))
                            }
                            required
                          />
                          <Input
                            label="CVV"
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="•••"
                            value={card.cvv}
                            onChange={(e) =>
                              setCard((prev) => ({
                                ...prev,
                                cvv: e.target.value.replace(/\D/g, '').slice(0, 4),
                              }))
                            }
                            required
                          />
                        </div>
                        <p className="text-[11px] text-muted">
                          Only the last 4 digits are saved on your booking receipt for security.
                        </p>
                      </div>
                    )}

                    {paymentMethod === 'netbanking' && (
                      <div className="space-y-2 rounded-xl bg-canvas p-3.5">
                        <Select
                          label="Select Bank"
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          required
                        >
                          {INDIAN_BANKS.map((bank) => (
                            <option key={bank} value={bank}>
                              {bank}
                            </option>
                          ))}
                        </Select>
                        <p className="text-[11px] text-muted">
                          Your selected bank appears on your booking receipt.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <aside className="min-w-0 space-y-4">
                  <div className="card sticky top-20 space-y-4 p-6 shadow-md">
                    <h2 className="text-lg font-bold text-ink">Order Summary</h2>
                    {quote ? (
                      <>
                        <div className="rounded-xl bg-primary/10 p-3 text-sm">
                          <p className="font-bold text-ink">{quote.package.title}</p>
                          <p className="mt-0.5 text-xs font-medium text-primary">
                            {quote.seatsLeft} seats left on {startDate}
                          </p>
                        </div>
                        <PriceBreakdown price={quote.price} travellerCount={travellers.length} />
                      </>
                    ) : (
                      <p className="text-sm text-muted">
                        Select a valid package and future date to compute live INR pricing.
                      </p>
                    )}

                    <Button type="submit" size="lg" className="w-full" loading={submitting} disabled={!quote}>
                      Pay Now
                    </Button>
                    <Link to="/packages" className="block text-center text-xs font-medium text-muted hover:text-primary">
                      Browse other packages
                    </Link>
                  </div>
                </aside>
              </form>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Checkout;
