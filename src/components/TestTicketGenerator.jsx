/**
 * TestTicketGenerator
 *
 * This component exists ONLY for testing the QR scanner before the backend is ready.
 * It generates a QR code containing a fake ticket_id.
 * Remove or hide this component in production.
 *
 * Usage: Enter any ticket ID string, generate QR, scan it with the scanner.
 */

import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { FlaskConical, Download, Trash2 } from 'lucide-react';

const SAMPLE_TICKETS = [
  { id: 'TKT-2025-001', label: 'Valid (mock)', hint: 'Simulates a valid unscanned ticket' },
  { id: 'TKT-2025-002', label: 'Already Used (mock)', hint: 'Simulates an already used ticket' },
  { id: 'TKT-2025-999', label: 'Invalid (mock)', hint: 'Simulates a non-existent ticket' },
  { id: 'TKT-WRONG-001', label: 'Wrong Event (mock)', hint: 'Ticket belongs to another event' },
];

export default function TestTicketGenerator({ onClose }) {
  const [ticketId, setTicketId] = useState('TKT-2025-001');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const canvasRef = useRef(null);

  const generateQR = async (id) => {
    if (!id.trim()) return;
    try {
      const url = await QRCode.toDataURL(id.trim(), {
        width: 300,
        margin: 2,
        color: {
          dark: '#000000',
          light: '#ffffff',
        },
        errorCorrectionLevel: 'H',
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error('QR generation error:', err);
    }
  };

  useEffect(() => {
    generateQR(ticketId);
  }, [ticketId]);

  const downloadQR = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `lakshya-ticket-${ticketId}.png`;
    a.click();
  };

  return (
    <div className="border border-amber-500/20 bg-navy-900 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <FlaskConical size={16} className="text-amber-500" />
          <span className="font-mono text-sm text-amber-500 uppercase tracking-widest">
            Test QR Generator
          </span>
          <span className="text-xs font-mono bg-amber-500/10 text-amber-600 border border-amber-500/20 px-2 py-0.5">
            DEV ONLY
          </span>
        </div>
        <button onClick={onClose} className="text-slate-600 hover:text-slate-400">
          <Trash2 size={14} />
        </button>
      </div>

      <div className="p-5 grid sm:grid-cols-2 gap-6">
        {/* Left: Input & presets */}
        <div className="flex flex-col gap-4">
          <div>
            <label className="label-text block mb-2">Ticket ID</label>
            <input
              type="text"
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
              placeholder="e.g. TKT-2025-001"
              className="input-field text-sm"
            />
          </div>

          <div>
            <p className="label-text mb-2">Quick Presets</p>
            <div className="flex flex-col gap-2">
              {SAMPLE_TICKETS.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTicketId(t.id)}
                  className={`text-left px-3 py-2 border text-xs font-mono transition-all duration-150 ${
                    ticketId === t.id
                      ? 'border-amber-500/50 bg-amber-500/10 text-amber-400'
                      : 'border-slate-800 text-slate-500 hover:border-slate-600 hover:text-slate-400'
                  }`}
                >
                  <span className="block">{t.label}</span>
                  <span className="block text-slate-600 mt-0.5">{t.id}</span>
                  <span className="block text-slate-700 mt-0.5 italic">{t.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: QR Code */}
        <div className="flex flex-col items-center gap-4">
          {qrDataUrl ? (
            <>
              <div className="border border-slate-700 p-2 bg-[#070d1a]">
                <img src={qrDataUrl} alt="Generated QR" className="w-48 h-48" />
              </div>
              <p className="font-mono text-xs text-slate-500 text-center">
                Scan this with the scanner above<br />
                <span className="text-amber-500">{ticketId}</span>
              </p>
              <button onClick={downloadQR} className="btn-ghost text-xs px-4 py-2 flex items-center gap-2">
                <Download size={12} />
                Download QR
              </button>
            </>
          ) : (
            <div className="w-48 h-48 bg-navy-800 border border-slate-800 flex items-center justify-center">
              <span className="text-slate-700 font-mono text-xs">Enter ticket ID</span>
            </div>
          )}
        </div>
      </div>

      {/* Warning */}
      <div className="mx-5 mb-5 p-3 border border-slate-800 bg-navy-950">
        <p className="font-mono text-xs text-slate-600 leading-relaxed">
          <span className="text-amber-600">⚠ NOTE:</span> The scanner will send the scanned ticket ID
          to your backend API. Mock results above are labels only — the actual response depends
          on what your backend returns. Remove this panel in production.
        </p>
      </div>
    </div>
  );
}
