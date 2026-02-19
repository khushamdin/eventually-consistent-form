
import { useState, useRef, useEffect } from 'react';
import './App.css';
import { mockApi, db } from './mockApi';

const MAX_RETRIES = 5;

function App() {
  const [formData, setFormData] = useState({ email: '', amount: '' });
  const [status, setStatus] = useState('idle'); // idle | pending | success | error
  const [message, setMessage] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  const [records, setRecords] = useState([]); // confirmed records visible to user

  const isMounted = useRef(true);

  useEffect(() => {
    isMounted.current = true;
    return () => { isMounted.current = false; };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const refreshRecords = () => {
    // Read all unique records from the in-memory DB and display them
    const allRecords = Array.from(db.values());
    setRecords(allRecords);
  };

  const submitWithRetry = async (payload, attempt = 1) => {
    try {
      console.log(`[App] Attempt ${attempt}: submitting...`);
      setStatus('pending');

      if (attempt > 1) {
        setRetryCount(attempt - 1);
        setMessage(`Temporary failure. Retrying... (Attempt ${attempt - 1}/${MAX_RETRIES})`);
      } else {
        setMessage('Processing transaction...');
        setRetryCount(0);
      }

      // Small delay so "pending" state is always visible
      await new Promise(r => setTimeout(r, 400));

      const response = await mockApi(payload);

      if (!isMounted.current) return;

      console.log('[App] Submission successful:', response);
      setStatus('success');
      setMessage(response.message);
      setFormData({ email: '', amount: '' });
      refreshRecords(); // ← update the visible records log

    } catch (error) {
      if (!isMounted.current) return;

      console.error('[App] Error:', error);

      if (error.status === 503 && attempt <= MAX_RETRIES) {
        const delay = Math.min(1000 * Math.pow(2, attempt - 1), 10000);
        console.log(`[App] Retrying in ${delay}ms...`);
        setMessage(`Temporary failure (503). Retrying in ${delay / 1000}s...`);

        await new Promise(resolve => setTimeout(resolve, delay));

        if (isMounted.current) {
          await submitWithRetry(payload, attempt + 1);
        }
      } else {
        setStatus('error');
        setMessage(
          attempt > MAX_RETRIES
            ? `Failed after ${MAX_RETRIES} retries. Please try again.`
            : error.message || 'Transaction failed. Please try again.'
        );
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'pending') return;

    if (!formData.email || !formData.amount) {
      setStatus('error');
      setMessage('Please fill in all fields.');
      return;
    }

    const idempotencyKey = crypto.randomUUID();
    const payload = { ...formData, idempotencyKey };

    console.log(`[App] New submission. Key: ${idempotencyKey}`);
    await submitWithRetry(payload);
  };

  const statusClass =
    status === 'success' ? 'status-success' :
      status === 'error' ? 'status-error' : 'status-pending';

  return (
    <div className="container">
      <div className="card">
        <h1>Secure Payment</h1>
        <p className="subtitle">Enter your details to proceed</p>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              disabled={status === 'pending'}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="amount">Amount ($)</label>
            <input
              type="number"
              id="amount"
              name="amount"
              value={formData.amount}
              onChange={handleChange}
              placeholder="0.00"
              min="0.01"
              step="0.01"
              disabled={status === 'pending'}
              required
            />
          </div>

          <button type="submit" disabled={status === 'pending'}>
            {status === 'pending' ? (
              <>
                <div className="spinner"></div>
                {retryCount > 0 ? `Retrying (${retryCount}/${MAX_RETRIES})...` : 'Processing...'}
              </>
            ) : 'Pay Now'}
          </button>
        </form>

        {status !== 'idle' && (
          <div className={`status-message ${statusClass}`}>
            {status === 'pending' && (
              <div className="spinner" style={{ width: '1rem', height: '1rem', borderWidth: '2px' }}></div>
            )}
            <span>{message}</span>
          </div>
        )}
      </div>

      {/* ── Records Log ─────────────────────────────────────────── */}
      {records.length > 0 && (
        <div className="records-panel">
          <h2>
            <span className="records-icon">🗄️</span>
            Confirmed Records
            <span className="records-count">{records.length}</span>
          </h2>
          <p className="records-subtitle">
            Each entry below is <strong>unique</strong>. No duplicates here ,that's the idempotency key at work!
          </p>
          <ul className="records-list">
            {records.map((rec, i) => (
              <li key={i} className="record-item">
                <div className="record-row">
                  <span className="record-label">Email</span>
                  <span className="record-value">{rec.email}</span>
                </div>
                <div className="record-row">
                  <span className="record-label">Amount</span>
                  <span className="record-value record-amount">${Number(rec.amount).toFixed(2)}</span>
                </div>
                <div className="record-row">
                  <span className="record-label">Confirmed</span>
                  <span className="record-value record-time">{new Date(rec.confirmedAt).toLocaleTimeString()}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="records-note">
            Even if the API retried multiple times, you see only <strong>one record per submission</strong>.
          </p>
        </div>
      )}
    </div>
  );
}

export default App;
