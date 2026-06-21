import { Copy, Check, ExternalLink, Monitor } from 'lucide-react';
import { useState } from 'react';
import { getEventUrl, getScreenUrl } from '../../lib/utils';
import { EventQRCode } from './EventQRCode';
import toast from 'react-hot-toast';

interface EventLinksPanelProps {
  slug: string;
  eventName?: string;
  primaryColor?: string;
}

function LinkRow({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success('Link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-2 p-3 rounded-lg bg-dark-300/50 border border-purple-500/15">
      <div className="flex-1 min-w-0">
        <p className="text-xs text-purple-400/70 mb-0.5">{label}</p>
        <p className="text-sm text-purple-100 font-mono truncate">{url}</p>
      </div>
      <button
        type="button"
        onClick={copy}
        className="p-2 rounded-lg text-purple-400 hover:text-purple-200 hover:bg-purple-500/10"
        title="Copy link"
      >
        {copied ? <Check size={16} className="text-emerald-400" /> : <Copy size={16} />}
      </button>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="p-2 rounded-lg text-purple-400 hover:text-purple-200 hover:bg-purple-500/10"
        title="Open link"
      >
        <ExternalLink size={16} />
      </a>
    </div>
  );
}

export function EventLinksPanel({ slug, eventName, primaryColor }: EventLinksPanelProps) {
  if (!slug.trim()) return null;

  return (
    <div className="space-y-4 p-4 rounded-xl bg-purple-500/5 border border-purple-500/20">
      <div>
        <p className="text-sm font-semibold text-purple-200">Participant QR Code &amp; Links</p>
        <p className="text-xs text-purple-400/60 mt-0.5">
          Print or display the QR code — participants scan it to join and answer questions
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
        <EventQRCode
          slug={slug}
          eventName={eventName}
          fgColor={primaryColor || '#3b0764'}
          size={180}
        />
        <div className="flex-1 w-full space-y-2">
          <LinkRow label="Participant Join Link" url={getEventUrl(slug)} />
          <LinkRow label="Venue Screen Display" url={getScreenUrl(slug)} />
          <a
            href={getScreenUrl(slug)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full p-2.5 rounded-lg border border-purple-500/20 text-sm text-purple-300 hover:bg-purple-500/10 transition-all"
          >
            <Monitor size={16} />
            Open screen mode (shows live QR + leaderboard)
          </a>
        </div>
      </div>
    </div>
  );
}
