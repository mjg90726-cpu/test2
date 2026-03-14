import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, Zap } from 'lucide-react';

const SCANNER_ID = 'lakshya-qr-reader';

export default function QRScanner({ onScan, active }) {
  const scannerRef = useRef(null);
  const [cameraError, setCameraError] = useState(null);
  const [scanning, setScanning] = useState(false);
  const lastScan = useRef(null);

  const startScanner = useCallback(async () => {
    try {
      setCameraError(null);
      setScanning(false);
      
      console.log('[QR Scanner] Starting with device:', {
        userAgent: navigator.userAgent,
        protocol: location.protocol,
        isMobile: /android|webos|iphone|ipad|ipod/i.test(navigator.userAgent),
      });

      // Add small delay to let browser settle
      await new Promise(resolve => setTimeout(resolve, 300));

      const scanner = new Html5Qrcode(SCANNER_ID);
      scannerRef.current = scanner;

      // Try with environment (rear) camera for mobile
      let startConfig = { facingMode: 'environment' };
      
      // Fallback: if environment camera fails, try any camera
      try {
        console.log('[QR Scanner] Attempting to start with rear camera...');
        await scanner.start(
          startConfig,
          {
            fps: 15,
            qrbox: { width: 300, height: 300 },
            aspectRatio: 1,
            disableFlip: false,
          },
          (decodedText) => {
            if (lastScan.current === decodedText) return;
            lastScan.current = decodedText;
            setTimeout(() => { lastScan.current = null; }, 3000);
            onScan(decodedText.trim());
          },
          () => { /* ignore frame errors */ }
        );
        console.log('[QR Scanner] ✓ Rear camera started successfully');
      } catch (innerErr) {
        // Retry with any available camera (not specifying facingMode)
        console.log('[QR Scanner] Rear camera failed, retrying with any camera:', innerErr?.message);
        await scanner.start(
          {},
          {
            fps: 15,
            qrbox: { width: 300, height: 300 },
            aspectRatio: 1,
            disableFlip: false,
          },
          (decodedText) => {
            if (lastScan.current === decodedText) return;
            lastScan.current = decodedText;
            setTimeout(() => { lastScan.current = null; }, 3000);
            onScan(decodedText.trim());
          },
          () => { /* ignore frame errors */ }
        );
        console.log('[QR Scanner] ✓ Any camera started successfully');
      }
      
      setScanning(true);
    } catch (err) {
      console.error('[QR Scanner] Fatal error:', {
        message: err?.message,
        name: err?.name,
        code: err?.code,
        toString: err?.toString(),
        stack: err?.stack,
      });
      
      let errorMsg = '';
      const errorStr = (err?.message || '')?.toLowerCase() || '';
      const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(navigator.userAgent);
      const isIOS = /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
      const isAndroid = /android/.test(navigator.userAgent.toLowerCase());
      const isHTTPS = location.protocol === 'https:';
      
      // Check for common error types
      if (errorStr.includes('permission') || errorStr.includes('denied') || errorStr.includes('gum')) {
        if (isIOS) {
          errorMsg = '📱 iOS: Settings > Privacy > Camera > allow this browser/app.';
        } else if (isAndroid) {
          errorMsg = '📱 Android: Settings > Apps > [browser] > Permissions > Camera > Allow.';
        } else {
          errorMsg = 'Camera permission denied. Please allow camera access in your browser settings.';
        }
      } else if (errorStr.includes('not found') || errorStr.includes('no device') || errorStr.includes('constraint')) {
        errorMsg = '⚠️ No rear camera found. Use front camera or the "Test" button instead.';
      } else if (errorStr.includes('not supported') || errorStr.includes('unsupported')) {
        errorMsg = 'Browser not supported. Try: Chrome, Firefox, Safari 14.5+, or Edge.';
      } else if (errorStr.includes('already in use') || errorStr.includes('in use')) {
        errorMsg = '⚠️ Camera is in use. Close other apps/tabs using camera and retry.';
      } else if (!isHTTPS && location.hostname !== 'localhost') {
        errorMsg = '🔒 HTTPS required on mobile. Contact admin.';
      } else if (isMobile) {
        errorMsg = `📱 Try: (1) Refresh page, (2) Hard restart browser, (3) Restart phone, or (4) use "Test" button.`;
      } else {
        errorMsg = `Camera error: ${err?.message || 'Unknown'}. Try Retry or "Test" button.`;
      }
      
      setCameraError(errorMsg);
      setScanning(false);
    }
  }, [onScan]);

  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (_) { /* already stopped */ }
      scannerRef.current = null;
      setScanning(false);
    }
  }, []);

  useEffect(() => {
    if (active) {
      startScanner();
    } else {
      stopScanner();
    }
    return () => { stopScanner(); };
  }, [active, startScanner, stopScanner]);

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Camera viewport */}
      <div className="relative w-full max-w-sm">
        {/* Corner brackets — top */}
        <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-amber-500 z-10" />
        <div className="absolute top-0 right-0 w-6 h-6 border-t-2 border-r-2 border-amber-500 z-10" />
        {/* Corner brackets — bottom */}
        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-2 border-l-2 border-amber-500 z-10" />
        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-amber-500 z-10" />

        {/* Scan line animation overlay */}
        {scanning && (
          <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
            <div
              className="absolute left-0 right-0 h-px bg-amber-400/60"
              style={{
                animation: 'scanLine 2.5s linear infinite',
                boxShadow: '0 0 8px rgba(251,191,36,0.6)',
              }}
            />
          </div>
        )}

        {/* Camera feed container */}
        <div
          id={SCANNER_ID}
          className="w-full bg-navy-950 overflow-hidden"
          style={{ minHeight: '300px' }}
        />

        {/* Error / offline state overlay */}
        {cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950 gap-4 p-6 text-center">
            <CameraOff size={40} className="text-red-500" />
            <div>
              <p className="font-mono text-sm text-red-400 leading-relaxed mb-4">{cameraError}</p>
              <p className="font-mono text-xs text-slate-500 leading-relaxed mb-3">
                ✓ Check browser camera permissions<br/>
                ✓ Try using the <strong>Test</strong> button below instead<br/>
                ✓ Restart your browser if problem persists
              </p>
            </div>
            <button onClick={startScanner} className="bg-amber-500 hover:bg-amber-600 text-navy-950 font-mono font-bold text-xs px-6 py-3 transition-colors">
              Retry Camera
            </button>
          </div>
        )}

        {!active && !cameraError && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950 gap-3">
            <Camera size={32} className="text-slate-700" />
            <p className="font-mono text-xs text-slate-600 uppercase tracking-widest">Camera paused</p>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-2 font-mono text-xs text-slate-500 uppercase tracking-widest">
        {scanning ? (
          <>
            <Zap size={12} className="text-amber-400 animate-pulse" />
            <span className="text-amber-400">Scanning...</span>
          </>
        ) : (
          <>
            <Camera size={12} />
            <span>Camera off</span>
          </>
        )}
      </div>

      {/* Override CSS injected by html5-qrcode */}
      <style>{`
        #${SCANNER_ID} video {
          border-radius: 0 !important;
          border: none !important;
          width: 100% !important;
        }
        #${SCANNER_ID} img {
          display: none !important;
        }
        #${SCANNER_ID} > div:last-child {
          display: none !important;
        }
      `}</style>
    </div>
  );
}
