import {clampTimelineSeek, type PlaybackTimeline} from './liveTimeline';

/** A clear axis wins once; a diagonal wobble doesn't change volume or progress. */
export function surfacePanAxis(dx: number, dy: number): 'pending' | 'horizontal' | 'vertical' {
  'worklet';
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (x >= 16 && x >= y * 1.4) return 'horizontal';
  if (y >= 10 && y >= x * 1.4) return 'vertical';
  return 'pending';
}

export function surfaceScrubTime(from: number, fraction: number, timeline: PlaybackTimeline) {
  // A full-width drag moves up to a quarter of a short clip or two minutes of
  // a movie. The regular seekbar is still absolute across the full duration.
  return clampTimelineSeek(from + fraction * Math.min(timeline.duration / 4, 120), timeline);
}
