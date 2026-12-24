/**
 * Calendar, timezone, and schedule formatting utilities
 */

const pad2 = n => String(n).padStart(2, '0');

const toIcsUtc = date =>
  `${date.getUTCFullYear()}${pad2(date.getUTCMonth() + 1)}${pad2(date.getUTCDate())}T${pad2(date.getUTCHours())}${pad2(date.getUTCMinutes())}${pad2(date.getUTCSeconds())}Z`;

const escapeIcsText = text =>
  String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');

export const getLocalTimezoneLabel = () => {
  try {
    const parts = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' }).formatToParts(new Date());
    return parts.find(p => p.type === 'timeZoneName')?.value || Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    return '';
  }
};

export const formatScheduledDateTime = isoString => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

export const toLocalDateTimeInputs = isoString => {
  if (!isoString) return { date: '', time: '' };
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
};

export const fromLocalDateTimeInputs = (dateStr, timeStr) => {
  if (!dateStr || !timeStr) return null;
  const d = new Date(`${dateStr}T${timeStr}`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
};

export const getPresetScheduleIso = preset => {
  const now = new Date();
  const target = new Date(now);
  if (preset === '1h') {
    target.setMinutes(target.getMinutes() + 60, 0, 0);
  } else if (preset === 'tonight') {
    target.setHours(19, 0, 0, 0);
    if (target.getTime() <= now.getTime() + 15 * 60000) {
      target.setDate(target.getDate() + 1);
    }
  } else if (preset === 'tomorrow') {
    target.setDate(target.getDate() + 1);
    target.setHours(18, 0, 0, 0);
  } else if (preset === 'weekend') {
    const day = target.getDay();
    const daysUntilSat = day === 6 ? 7 : (6 - day);
    target.setDate(target.getDate() + daysUntilSat);
    target.setHours(17, 0, 0, 0);
  }
  return target.toISOString();
};

export const buildGoogleCalendarUrl = ({ title, startIso, revealUrl }) => {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return '#';
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const eventName = title ? `${title} | Gender Reveal` : 'Baby Gender Reveal Party';
  const details = `Join the live countdown and cast your Team Boy or Team Girl vote!\n\nOpen the reveal: ${revealUrl}`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: eventName,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    details,
    location: revealUrl,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

export const downloadIcsFile = ({ title, startIso, revealUrl }) => {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return;
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const eventName = title ? `${title} | Gender Reveal` : 'Baby Gender Reveal Party';
  const description = `Join the live countdown and cast your vote! Open: ${revealUrl}`;

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BabyRevealParty//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${Date.now()}@babyreveal.party`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(eventName)}`,
    `DESCRIPTION:${escapeIcsText(description)}`,
    `URL:${revealUrl}`,
    `LOCATION:${escapeIcsText(revealUrl)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:The gender reveal starts in 15 minutes!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'baby-gender-reveal.ics';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
