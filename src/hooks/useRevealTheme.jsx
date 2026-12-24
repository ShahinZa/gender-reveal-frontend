import { useMemo } from 'react';
import {
  THEME_COLORS,
  INTENSITY_SETTINGS,
  DEFAULT_PREFERENCES,
  getEffectiveIntensityKey,
  normalizeGenderList,
  summarizeGenderOutcome,
} from '../constants/revealThemes';
import { padColors, generateBalloonPositions, generateParticlePositions } from '../utils/balloonUtils';

const useRevealTheme = ({ preferences, gender, genders }) => {
  const babyCount = preferences?.babyCount || (Array.isArray(genders) ? genders.length : 1) || 1;
  const genderList = useMemo(
    () => normalizeGenderList(gender, genders, babyCount),
    [gender, genders, babyCount]
  );
  const summary = useMemo(() => summarizeGenderOutcome(genderList), [genderList]);
  const outcome = summary.outcome; // 'boy' | 'girl' | 'mixed'
  const isBoy = outcome === 'boy';
  const isGirl = outcome === 'girl';
  const isMixed = outcome === 'mixed';

  const theme = useMemo(
    () => THEME_COLORS[preferences?.theme] || THEME_COLORS.classic,
    [preferences?.theme]
  );

  const intensity = useMemo(
    () => INTENSITY_SETTINGS[getEffectiveIntensityKey(preferences?.animationIntensity)],
    [preferences?.animationIntensity]
  );

  const colors = useMemo(() => {
    const baseColors = isBoy ? theme.boy : isGirl ? theme.girl : theme.mixed;
    return padColors(baseColors, 5);
  }, [isBoy, isGirl, theme]);

  const backgrounds = useMemo(
    () => ({
      main: isBoy ? theme.bgBoy : isGirl ? theme.bgGirl : theme.bgMixed,
      opening: isBoy ? theme.openingBgBoy : isGirl ? theme.openingBgGirl : theme.openingBgMixed,
      glow: isBoy ? theme.glowBoy : isGirl ? theme.glowGirl : theme.glowMixed,
    }),
    [isBoy, isGirl, theme]
  );

  const balloonPositions = useMemo(
    () =>
      generateBalloonPositions({
        count: intensity.balloonCount,
        colorCount: colors.length,
        seed: intensity.balloonCount * 7,
      }),
    [intensity.balloonCount, colors.length]
  );

  const particlePositions = useMemo(
    () => generateParticlePositions(intensity.ambientParticles),
    [intensity.ambientParticles]
  );

  const displayValues = useMemo(() => {
    const boyEmoji = preferences?.boyEmoji || DEFAULT_PREFERENCES.boyEmoji;
    const girlEmoji = preferences?.girlEmoji || DEFAULT_PREFERENCES.girlEmoji;
    const emojis = genderList.map(g => (g === 'boy' ? boyEmoji : girlEmoji));

    return {
      emoji: emojis[0],
      emojis,
      genderList,
      outcome,
      eyebrow: summary.eyebrow,
      headline: summary.headline,
      shortLabel: summary.shortLabel,
      customMessage: preferences?.customMessage || 'Congratulations!',
      eventTitle: preferences?.eventTitle || '',
      babyCount: genderList.length,
      genderText: isBoy ? 'BOY' : 'GIRL',
      genderTextPlural: isBoy ? 'BOYS' : 'GIRLS',
      celebrationEmojis: isBoy
        ? ['💙', '💙', '💙']
        : isGirl
          ? ['💗', '💗', '💗']
          : ['💙', '💜', '💗'],
    };
  }, [
    genderList,
    outcome,
    summary,
    isBoy,
    isGirl,
    preferences?.boyEmoji,
    preferences?.girlEmoji,
    preferences?.customMessage,
    preferences?.eventTitle,
  ]);

  return {
    isBoy,
    isGirl,
    isMixed,
    outcome,
    genderList,
    revealStyle: preferences?.revealStyle || 'balloons',
    theme,
    intensity,
    colors,
    backgrounds,
    balloonPositions,
    particlePositions,
    displayValues,
  };
};

export default useRevealTheme;
