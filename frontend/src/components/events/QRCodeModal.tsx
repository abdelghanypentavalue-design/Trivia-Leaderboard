import { Modal } from '../ui/Modal';
import { EventQRCode } from '../ui/EventQRCode';
import { getScreenUrl } from '../../lib/utils';
import type { Event } from '../../types';

interface QRCodeModalProps {
  event: Event;
  isOpen: boolean;
  onClose: () => void;
}

export function QRCodeModal({ event, isOpen, onClose }: QRCodeModalProps) {
  const screenUrl = getScreenUrl(event.slug);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Participant QR Code" size="sm">
      <div className="text-center space-y-5">
        <p className="text-sm text-purple-400/70">
          Participants scan this code to join and answer trivia questions
        </p>

        <EventQRCode
          slug={event.slug}
          eventName={event.name}
          fgColor={event.primary_color || '#3b0764'}
          size={220}
        />

        <div className="rounded-xl p-3 bg-purple-900/20 border border-purple-500/20 text-left">
          <p className="text-xs text-purple-400/70 mb-1">Venue screen (QR + live leaderboard)</p>
          <p className="text-sm text-purple-200 font-mono break-all">{screenUrl}</p>
        </div>
      </div>
    </Modal>
  );
}
