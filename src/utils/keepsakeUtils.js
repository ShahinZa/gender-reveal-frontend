import { THEME_COLORS, summarizeGenderOutcome, normalizeGenderList } from '../constants/revealThemes';

const drawFourPointStar = (ctx, cx, cy, outerR, innerR, fill) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawHeart = (ctx, cx, cy, size, fill) => {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.35);
  ctx.bezierCurveTo(-size * 0.75, -size * 0.25, -size * 0.5, -size * 0.9, 0, -size * 0.35);
  ctx.bezierCurveTo(size * 0.5, -size * 0.9, size * 0.75, -size * 0.25, 0, size * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
};

const drawRoundedRect = (ctx, x, y, w, h, r) => {
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
};

const drawGenderCrest = (ctx, cx, cy, radius, gender, emoji = '') => {
  const isBoy = gender === 'boy';
  const rimGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
  if (isBoy) {
    rimGrad.addColorStop(0, '#bae6fd');
    rimGrad.addColorStop(0.5, '#60a5fa');
    rimGrad.addColorStop(1, '#67e8f9');
  } else {
    rimGrad.addColorStop(0, '#fbcfe8');
    rimGrad.addColorStop(0.5, '#f472b6');
    rimGrad.addColorStop(1, '#f0abfc');
  }

  // Outer halo
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.4, cx, cy, radius * 1.45);
  halo.addColorStop(0, isBoy ? 'rgba(125,211,252,0.42)' : 'rgba(249,168,212,0.42)');
  halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Outer hairline orbit
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 16, 0, Math.PI * 2);
  ctx.stroke();

  // Glass disc + luminous rim
  ctx.fillStyle = 'rgba(15, 23, 42, 0.32)';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = 6;
  ctx.stroke();

  // Render the exact selected skin-toned reveal emoji centered inside the medallion
  const useEmoji = typeof emoji === 'string' && emoji.length > 0 && !/^[a-z0-9_-]+$/i.test(emoji);
  if (useEmoji) {
    ctx.save();
    const emojiSize = Math.round(radius * 1.08);
    ctx.font = `${emojiSize}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.fillText(emoji, cx, cy + Math.round(radius * 0.06));
    ctx.restore();
  } else {
    // Vector gender symbol fallback
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(7, radius * 0.1);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (isBoy) {
      const r = radius * 0.31;
      const ox = cx - radius * 0.09;
      const oy = cy + radius * 0.1;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.stroke();
      const sx = ox + r * 0.72;
      const sy = oy - r * 0.72;
      const ex = cx + radius * 0.42;
      const ey = cy - radius * 0.42;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.moveTo(ex - radius * 0.25, ey);
      ctx.lineTo(ex, ey);
      ctx.lineTo(ex, ey + radius * 0.25);
      ctx.stroke();
    } else {
      const r = radius * 0.31;
      const oy = cy - radius * 0.13;
      ctx.beginPath();
      ctx.arc(cx, oy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, oy + r);
      ctx.lineTo(cx, cy + radius * 0.5);
      ctx.moveTo(cx - radius * 0.2, cy + radius * 0.34);
      ctx.lineTo(cx + radius * 0.2, cy + radius * 0.34);
      ctx.stroke();
    }
  }

  drawFourPointStar(ctx, cx + radius * 0.82, cy - radius * 0.74, 18, 6, isBoy ? '#e0f2fe' : '#fce7f3');
};

/**
 * Render a crisp 1080x1350 announcement keepsake card on HTML5 Canvas
 * matching the live Reveal Celebration medallion & selected skin-toned emoji.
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
  const glow = ctx.createRadialGradient(540, 520, 40, 540, 520, 520);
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
    const inCenter = x > 180 && x < 900 && y > 240 && y < 1070;
    if (inCenter && rand() > 0.18) continue;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rand() * Math.PI * 2);
    ctx.globalAlpha = 0.3 + rand() * 0.45;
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

  // Editorial frosted card frame
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  drawRoundedRect(ctx, 64, 64, canvas.width - 128, canvas.height - 128, 52);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Event title at top
  if (eventTitle) {
    ctx.font = '600 32px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillText(eventTitle.toUpperCase(), 540, 175, 840);
  }

  // Eyebrow ("It's a" / "It's Twins!")
  ctx.font = '600 50px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  ctx.fillText(summary.eyebrow, 540, 310);

  // Medallion(s) matching the live Reveal Celebration chosen emoji
  const radius = list.length === 1 ? 128 : list.length === 2 ? 102 : 82;
  const spacing = list.length === 1 ? 0 : list.length === 2 ? 255 : 210;
  list.forEach((g, idx) => {
    const offset = (idx - (list.length - 1) / 2) * spacing;
    drawGenderCrest(ctx, 540 + offset, 535, radius, g, g === 'boy' ? boyEmoji : girlEmoji);
  });

  // Main Headline
  const headlineSize = summary.headline.length > 12 ? 96 : 136;
  ctx.font = `800 ${headlineSize}px "Plus Jakarta Sans", Inter, -apple-system, sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(summary.headline, 540, 790, 900);

  // Vector ornament divider (hearts & stars)
  const accentA = summary.outcome === 'girl' ? '#f9a8d4' : '#7dd3fc';
  const accentB = summary.outcome === 'mixed' ? '#f9a8d4' : accentA;
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(310, 875);
  ctx.lineTo(410, 875);
  ctx.moveTo(670, 875);
  ctx.lineTo(770, 875);
  ctx.stroke();
  drawHeart(ctx, 455, 882, 24, accentA);
  drawFourPointStar(ctx, 540, 875, 16, 6, '#fde68a');
  drawHeart(ctx, 625, 882, 24, accentB);

  // Custom message
  const msg = customMessage || 'Congratulations!';
  ctx.font = '700 62px "Dancing Script", Georgia, serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillText(msg, 540, 975, 860);

  // Vote summary if guests voted
  if (votes && votes.total > 0) {
    const winningVotes = votes[summary.outcome] || 0;
    const pct = Math.round((winningVotes / votes.total) * 100);
    ctx.font = '600 30px Inter, -apple-system, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillText(`${pct}% of guests guessed right (${votes.total} ${votes.total === 1 ? 'vote' : 'votes'})`, 540, 1085);
  }

  // Footer watermark
  ctx.font = '600 28px "Plus Jakarta Sans", Inter, -apple-system, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.fillText('babyreveal.party', 540, 1215);

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('Could not generate card'))), 'image/png');
  });
};

const isMobileTouchDevice = () =>
  typeof navigator !== 'undefined' &&
  /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') &&
  (navigator.maxTouchPoints || 0) > 0;

let activeSavePromise = null;

/**
 * Generates and downloads (or shares on mobile touch devices) the Keepsake Card exactly ONCE.
 * Prevents duplicate downloads from rapid clicks or desktop Web Share fallback races.
 */
export const saveOrShareKeepsakeCard = async options => {
  if (activeSavePromise) return activeSavePromise;

  activeSavePromise = (async () => {
    const blob = await createKeepsakeBlob(options);
    const fileName = 'baby-gender-reveal.png';
    const file = typeof File !== 'undefined' ? new File([blob], fileName, { type: 'image/png' }) : null;

    if (isMobileTouchDevice() && file && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({
          title: options.eventTitle || 'Our Baby Gender Reveal!',
          files: [file],
        });
        return 'shared';
      } catch (err) {
        if (err?.name === 'AbortError' || err?.name === 'NotAllowedError') {
          return 'cancelled';
        }
        // Only fall through if browser genuinely doesn't support file sharing
      }
    }

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    return 'downloaded';
  })().finally(() => {
    activeSavePromise = null;
  });

  return activeSavePromise;
};
