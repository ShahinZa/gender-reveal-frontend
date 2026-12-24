import { formatScheduledDateTime } from './calendarUtils';

export const buildGuestInviteMessage = ({
  eventTitle,
  revealUrl,
  revealMode = 'individual',
  scheduledAt = null,
  passwordEnabled = false,
}) => {
  const heading = eventTitle
    ? `You're invited to ${eventTitle}!`
    : "You're invited to our Baby Gender Reveal!";

  const lines = [heading, ''];

  if (revealMode === 'scheduled' && scheduledAt) {
    lines.push(`The live countdown unlocks on ${formatScheduledDateTime(scheduledAt)}.`);
    lines.push('Open the link early to cast your Team Boy or Team Girl vote and add it to your calendar:');
  } else if (revealMode === 'synced') {
    lines.push("We're doing a live reveal together! Open this link to join the waiting room and cast your vote:");
  } else {
    lines.push('Tap the link whenever you are ready for the countdown and big surprise:');
  }

  lines.push(revealUrl);

  if (passwordEnabled) {
    lines.push('');
    lines.push('(Ask us for the guest password to unlock!)');
  }

  return lines.join('\n');
};

export const buildKeeperInviteMessage = ({ eventTitle, doctorUrl }) => {
  const titlePart = eventTitle ? ` for ${eventTitle}` : '';
  return [
    `Hi! You're our official Secret Keeper${titlePart} 🤫`,
    '',
    'Open this private link, select the gender, and tap confirm. It stays completely hidden from us until our reveal party!',
    doctorUrl,
  ].join('\n');
};

export const buildWhatsAppUrl = text => `https://wa.me/?text=${encodeURIComponent(text)}`;

export const canNativeShare = () =>
  typeof navigator !== 'undefined' && typeof navigator.share === 'function';

export const nativeShare = async ({ title, text, url }) => {
  if (!canNativeShare()) return false;
  try {
    await navigator.share({ title, text, url });
    return true;
  } catch (err) {
    if (err?.name === 'AbortError') return true;
    return false;
  }
};
