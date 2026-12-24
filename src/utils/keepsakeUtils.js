import { THEME_COLORS, summarizeGenderOutcome, normalizeGenderList } from '../constants/revealThemes';

/**
 * Render a crisp 1080x1350 announcement keepsake card on HTML5 Canvas
 * and return a Blob (for Web Share or instant PNG download).
 */
export const createKeepsakeBlob = async ({
  gender,
  genders,
  babyCount = 1,
  eventTitle = '',
  customMessage = '',
  themeKey = 'classic',
  boyEmoji = '👦',
  girlEmoji = '👧',
  votes = null,
}) => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  const list = normalizeGenderList(gender, genders, babyCount);
  const summary = summarizeGenderOutcome(list);
  const theme = THEME_COLORS[themeKey] || THEME_COLORS.classic;
  const stops =
    summary.outcome === 'boy'
      ? theme.canvasBoy
      : summary.outcome === 'girl'
        ? theme.canvasGirl
        : theme.canvasMixed;
  const confettiColors =
    summary.outcome === 'boy'
      ? theme.boy
      : summary.outcome === 'girl'
        ? theme.girl
        : theme.mixed;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  grad.addColorStop(0, stops[0]);
  grad.addColorStop(0.5, stops[1]);
  grad.addColorStop(1, stops[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft ambient radial glow
  const glow = ctx.createRadialGradient(540, 560, 40, 540, 560, 480);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Decorative deterministic confetti pieces
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 65; i++) {
    const x = rand() * canvas.width;
    const y = rand() * canvas.height;
    const inCenter = x > 180 && x < 900 && y > 260 && y < 1050;
    if (inCenter && rand() > 0.2) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.globalAlpha = 0.35 + rand() * 0.45;
    ctx.fillStyle = confettiColors[i % confettiColors.length];
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 5 + rand() * 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillRect(-10, -4, 20, 8);
    }
    ctx.restore();
  }

  // Subtle card frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(56, 56, canvas.width - 112, canvas.height - 112, 48);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Event title pill at top
  if (eventTitle) {
    ctx.font = '600 32px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(eventTitle, 540, 175, 860);
  }

  // Eyebrow ("It's a" / "It's Twins!")
  ctx.font = '600 54px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillText(summary.eyebrow, 540, 340);

  // Emoji row
  const emojiSize = list.length === 1 ? 210 : list.length === 2 ? 170 : 135;
  const emojiSpacing = list.length === 1 ? 0 : list.length === 2 ? 200 : 175;
  ctx.font = `${emojiSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
  list.forEach((g, idx) => {
    const offset = (idx - (list.length - 1) / 2) * emojiSpacing;
    ctx.fillText(g === 'boy' ? boyEmoji : girlEmoji, 540 + offset, 560);
  });

  // Main Headline
  const headlineSize = summary.headline.length > 12 ? 96 : 136;
  ctx.font = `800 ${headlineSize}px "Plus Jakarta Sans", Inter, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(summary.headline, 540, 790, 920);

  // Custom message
  const msg = customMessage || 'Congratulations!';
  ctx.font = '700 62px "Dancing Script", Georgia, serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.fillText(msg, 540, 935, 880);

  // Vote summary if guests voted
  if (votes && votes.total > 0) {
    const winningVotes = votes[summary.outcome] || 0;
    const pct = Math.round((winningVotes / votes.total) * 100);
    ctx.font = '600 30px Inter, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillText(`${pct}% of guests guessed right (${votes.total} ${votes.total === 1 ? 'vote' : 'votes'})`, 540, 1070);
  }

  // Footer watermark
  ctx.font = '600 28px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText('babyreveal.party', 540, 1215);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not generate card'))), 'image/png');
  });
};

export const saveOrShareKeepsakeCard = async options => {
  const blob = await createKeepsakeBlob(options);
  const fileName = 'baby-gender-reveal.png';
  const file = typeof File !== 'undefined' ? new File([blob], fileName, { type: 'image/png' }) : null;

  if (file && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        title: options.eventTitle || 'Our Baby Gender Reveal!',
        files: [file],
      });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
};
