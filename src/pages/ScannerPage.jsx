import { useState, useCallback, useEffect, useRef } from 'react';
import { ScanLine, FlaskConical, ChevronDown, Ticket, CheckSquare, XSquare, RotateCcw } from 'lucide-react';
import { verifyTicket, markTicketEntry, getAssignedEvents } from '../services/api';
import { useAuth } from '../context/AuthContext';
import QRScanner from '../components/QRScanner';
import VerificationResult from '../components/VerificationResult';
import TestTicketGenerator from '../components/TestTicketGenerator';
import Header from '../components/Header';

const IS_DEV = import.meta.env.DEV;

// ── How many seconds before auto-reset back to scanning ──────────────────────
// Valid ticket → coordinator has more time to confirm entry
// Invalid/Used/Wrong → resets faster, no action needed
const AUTO_RESET_VALID   = 8;   // seconds (coordinator needs to tap "Confirm Entry")
const AUTO_RESET_INVALID = 4;   // seconds (nothing to do, reset quickly)

// ── Session stats key in sessionStorage ──────────────────────────────────────
// sessionStorage survives page refresh BUT clears when browser tab is closed.
// This means stats survive accidental refreshes during an event, but reset
// cleanly when coordinator closes the tab at end of day. Perfect for events.
const STATS_KEY = 'lakshya_session_stats';

function loadStats() {
  try {
    const saved = sessionStorage.getItem(STATS_KEY);
    return saved ? JSON.parse(saved) : { verified: 0, admitted: 0, rejected: 0 };
  } catch {
    return { verified: 0, admitted: 0, rejected: 0 };
  }
}

function saveStats(stats) {
  try { sessionStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch {}
}

// ─────────────────────────────────────────────────────────────────────────────

export default function ScannerPage() {
  const { user } = useAuth();

  const [scanActive, setScanActive]     = useState(false);
  const [verifying, setVerifying]       = useState(false);
  const [marking, setMarking]           = useState(false);
  const [result, setResult]             = useState(null);
  const [lastTicketId, setLastTicketId] = useState(null);
  const [error, setError]               = useState('');
  const [showTest, setShowTest]         = useState(false);
  const [countdown, setCountdown]       = useState(null); // auto-reset countdown number
  const [sessionStats, setSessionStats] = useState(loadStats); // ← loads from sessionStorage

  const countdownRef = useRef(null);

  // Assigned events
  const [assignedEvents, setAssignedEvents] = useState([]);
  const [selectedEvent, setSelectedEvent]   = useState(null);

  useEffect(() => {
    getAssignedEvents()
      .then((events) => {
        setAssignedEvents(events || []);
        if (events?.length === 1) setSelectedEvent(events[0]);
      })
      .catch(() => {
        console.warn('Could not load assigned events — proceeding without event filter.');
      });
  }, []);

  // ── Update sessionStorage whenever stats change ───────────────────────────
  useEffect(() => { saveStats(sessionStats); }, [sessionStats]);

  // ── Auto-reset countdown logic ────────────────────────────────────────────
  const startCountdown = useCallback((seconds) => {
    // Clear any existing countdown first
    if (countdownRef.current) clearInterval(countdownRef.current);

    setCountdown(seconds);
    countdownRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(countdownRef.current);
          // Auto reset: clear result, resume scanner
          setResult(null);
          setError('');
          setLastTicketId(null);
          setScanActive(true);
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Cleanup on unmount
  useEffect(() => () => { if (countdownRef.current) clearInterval(countdownRef.current); }, []);

  // ── Scan handler ──────────────────────────────────────────────────────────
  const handleScan = useCallback(async (ticketId) => {
    if (verifying || ticketId === lastTicketId) return;

    // Stop camera while processing
    setScanActive(false);
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(null);

    setVerifying(true);
    setError('');
    setResult(null);
    setLastTicketId(ticketId);

    try {
      const data = await verifyTicket(ticketId);
      setResult(data);

      // Update stats
      setSessionStats((s) => {
        const next = {
          ...s,
          verified: s.verified + 1,
          rejected: data.status !== 'valid' ? s.rejected + 1 : s.rejected,
        };
        return next;
      });

      // Start auto-reset countdown based on result type
      const delay = data.status === 'valid' ? AUTO_RESET_VALID : AUTO_RESET_INVALID;
      startCountdown(delay);

    } catch (err) {
      const msg = err.response?.data?.message || 'Verification failed. Check your connection.';
      setError(msg);
      setResult({ status: 'invalid', ticket: { ticketId } });
      setSessionStats((s) => ({ ...s, verified: s.verified + 1, rejected: s.rejected + 1 }));
      startCountdown(AUTO_RESET_INVALID);
    } finally {
      setVerifying(false);
    }
  }, [verifying, lastTicketId, startCountdown]);

  // ── Confirm entry ─────────────────────────────────────────────────────────
  const handleMarkEntry = async () => {
    if (!lastTicketId) return;

    // Cancel auto-reset while coordinator is confirming
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(null);

    setMarking(true);
    try {
      await markTicketEntry(lastTicketId);
      setResult((prev) => ({ ...prev, status: 'already_used' }));
      setSessionStats((s) => ({ ...s, admitted: s.admitted + 1 }));
      // After marking, give 3 seconds to see confirmation then auto-reset
      startCountdown(3);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to mark entry. Try again.');
      startCountdown(AUTO_RESET_INVALID);
    } finally {
      setMarking(false);
    }
  };

  // ── Manual scan again ─────────────────────────────────────────────────────
  const handleScanAgain = () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
    setCountdown(null);
    setResult(null);
    setError('');
    setLastTicketId(null);
    setScanActive(true);
  };

  // ── Reset session stats ───────────────────────────────────────────────────
  const resetStats = () => {
    const fresh = { verified: 0, admitted: 0, rejected: 0 };
    setSessionStats(fresh);
    saveStats(fresh);
  };

  return (
    <div className="min-h-screen bg-[#04080f] grid-bg">
      <Header />

      <main className="max-w-2xl mx-auto px-4 py-6 pb-12 flex flex-col gap-6">

        {/* Page title + event selector */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-4xl text-amber-400 tracking-widest">QR SCANNER</h1>
            <p className="font-mono text-xs text-slate-500 uppercase tracking-widest mt-1">
              Ticket Verification Terminal
            </p>
          </div>

          {assignedEvents.length > 1 && (
            <div className="shrink-0">
              <label className="label-text block mb-1">Event</label>
              <div className="relative">
                <select
                  value={selectedEvent?._id || ''}
                  onChange={(e) => {
                    const ev = assignedEvents.find((a) => a._id === e.target.value);
                    setSelectedEvent(ev || null);
                  }}
                  className="input-field appearance-none pr-8 text-sm py-2 cursor-pointer"
                >
                  <option value="">All Events</option>
                  {assignedEvents.map((ev) => (
                    <option key={ev._id} value={ev._id}>{ev.title}</option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
              </div>
            </div>
          )}
        </div>

        {/* ── Session Stats ── */}
        <div className="grid grid-cols-3 gap-3">
          <div className="panel py-3 text-center relative group">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <Ticket size={12} className="text-slate-500" />
              <span className="label-text">Scanned</span>
            </div>
            <p className="font-mono text-2xl text-slate-300">{sessionStats.verified}</p>
          </div>
          <div className="panel py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <CheckSquare size={12} className="text-emerald-500" />
              <span className="label-text">Admitted</span>
            </div>
            <p className="font-mono text-2xl text-emerald-400">{sessionStats.admitted}</p>
          </div>
          <div className="panel py-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <XSquare size={12} className="text-red-500" />
              <span className="label-text">Rejected</span>
            </div>
            <p className="font-mono text-2xl text-red-400">{sessionStats.rejected}</p>
          </div>
        </div>

        {/* Reset stats button */}
        <div className="flex justify-end -mt-3">
          <button
            onClick={resetStats}
            className="flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-slate-400 transition-colors"
          >
            <RotateCcw size={11} />
            Reset session stats
          </button>
        </div>

        {/* ── Scanner Panel ── */}
        <div className="panel relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-500/40 to-transparent" />

          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ScanLine size={16} className="text-amber-500" />
              <span className="font-mono text-sm text-amber-500 uppercase tracking-widest">Camera</span>
            </div>
            <div className="flex items-center gap-2">
              {IS_DEV && (
                <button
                  onClick={() => setShowTest(!showTest)}
                  className="flex items-center gap-1.5 text-xs font-mono text-slate-600 hover:text-amber-500 transition-colors"
                >
                  <FlaskConical size={12} />
                  Test
                </button>
              )}
              <button
                onClick={() => {
                  if (countdownRef.current) clearInterval(countdownRef.current);
                  setCountdown(null);
                  setScanActive((v) => !v);
                  if (result) { setResult(null); setError(''); setLastTicketId(null); }
                }}
                className={`font-mono text-xs uppercase tracking-widest px-4 py-1.5 border transition-all duration-200 ${
                  scanActive
                    ? 'border-red-500/40 text-red-400 hover:bg-red-500/10'
                    : 'border-amber-500/40 text-amber-400 hover:bg-amber-500/10'
                }`}
              >
                {scanActive ? 'Stop' : 'Start'}
              </button>
            </div>
          </div>

          <QRScanner active={scanActive} onScan={handleScan} />

          {verifying && (
            <div className="mt-4 flex items-center justify-center gap-3 font-mono text-sm text-amber-400 py-3 border border-amber-500/20 bg-amber-500/5">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              Verifying ticket...
            </div>
          )}

          {error && !result && (
            <div className="mt-4 p-3 border border-red-500/30 bg-red-500/10">
              <p className="font-mono text-xs text-red-400">{error}</p>
            </div>
          )}
        </div>

        {/* ── Verification Result + Auto-reset countdown ── */}
        {result && (
          <div className="flex flex-col gap-3">
            <VerificationResult
              result={result}
              onMarkEntry={handleMarkEntry}
              onScanAgain={handleScanAgain}
              marking={marking}
            />

            {/* Auto-reset countdown bar */}
            {countdown !== null && (
              <div className="panel py-3 flex items-center justify-between gap-4">
                <span className="font-mono text-xs text-slate-500 uppercase tracking-widest">
                  Auto-scanning in
                </span>
                <div className="flex items-center gap-3 flex-1">
                  {/* Progress bar */}
                  <div className="flex-1 h-1 bg-navy-800 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 transition-all duration-1000 ease-linear"
                      style={{
                        width: `${(countdown / (result?.status === 'valid' ? AUTO_RESET_VALID : AUTO_RESET_INVALID)) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="font-mono text-amber-400 text-sm w-5 text-right">{countdown}s</span>
                </div>
                <button
                  onClick={handleScanAgain}
                  className="font-mono text-xs text-slate-600 hover:text-amber-400 uppercase tracking-widest transition-colors"
                >
                  Skip
                </button>
              </div>
            )}
          </div>
        )}

        {/* Test Ticket Generator (dev only) */}
        {IS_DEV && showTest && (
          <TestTicketGenerator onClose={() => setShowTest(false)} />
        )}

        {/* Manual entry fallback */}
        {!result && (
          <ManualTicketEntry onSubmit={handleScan} disabled={verifying} />
        )}
      </main>
    </div>
  );
}

// ── Manual ticket ID entry ────────────────────────────────────────────────────
function ManualTicketEntry({ onSubmit, disabled }) {
  const [val, setVal] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (val.trim()) { onSubmit(val.trim()); setVal(''); }
  };

  return (
    <div className="panel">
      <p className="label-text mb-3">Manual Ticket ID Entry</p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="Enter ticket ID manually..."
          className="input-field flex-1 text-sm py-2"
          disabled={disabled}
        />
        <button type="submit" disabled={disabled || !val.trim()} className="btn-primary py-2 px-4">
          Verify
        </button>
      </form>
      <p className="font-mono text-xs text-slate-700 mt-2">
        Use if QR camera is unavailable or QR code is damaged.
      </p>
    </div>
  );
}
