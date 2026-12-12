/**
 * A Story video plays only once it has been started (automatically in the feed,
 * by a tap elsewhere or with Data saver on), while its card is the one on screen,
 * and while it hasn't failed. `active` is undefined outside the main feed, where
 * a started video simply plays until the card unmounts.
 */
export function shouldPlayStoryVideo(input: {
  started: boolean;
  active: boolean | undefined;
  failed: boolean;
}): boolean {
  if (!input.started || input.failed) return false;
  return input.active ?? true;
}
