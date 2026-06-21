import { memo, useRef, useCallback } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Download } from 'lucide-react';
import { getEventUrl } from '../../lib/utils';

interface EventQRCodeProps {
  slug: string;
  eventName?: string;
  size?: number;
  fgColor?: string;
  showDownload?: boolean;
  compact?: boolean;
}

export const EventQRCode = memo(function EventQRCode({
  slug,
  eventName,
  size = 160,
  fgColor = '#3b0764',
  showDownload = true,
  compact = false,
}: EventQRCodeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const joinUrl = getEventUrl(slug);

  const downloadPNG = useCallback(() => {
    const canvas = containerRef.current?.querySelector('canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `join-${slug}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [slug]);

  if (!slug.trim()) return null;

  return (
    <div className={compact ? 'flex flex-col items-center gap-2' : 'flex flex-col items-center gap-3'}>
      <div
        ref={containerRef}
        className="inline-flex items-center justify-center p-3 bg-white rounded-2xl shadow-lg"
      >
        <QRCodeCanvas
          value={joinUrl}
          size={size}
          level="H"
          bgColor="#ffffff"
          fgColor={fgColor}
          includeMargin={false}
        />
      </div>
      {!compact && (
        <div className="text-center">
          <p className="text-sm font-semibold text-purple-200">
            Scan to join &amp; answer
          </p>
          {eventName && (
            <p className="text-xs text-purple-400/60 mt-0.5">{eventName}</p>
          )}
          <p className="text-xs text-purple-400/50 font-mono mt-1 break-all max-w-[220px]">
            {joinUrl}
          </p>
        </div>
      )}
      {showDownload && (
        <button
          type="button"
          onClick={downloadPNG}
          className="flex items-center gap-1.5 text-xs text-purple-400 hover:text-purple-200 transition-colors"
        >
          <Download size={14} />
          Download QR (PNG)
        </button>
      )}
    </div>
  );
});
