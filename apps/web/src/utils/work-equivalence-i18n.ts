import { isWorkEquivalenceErrorCode, type WorkEquivalenceErrorCode } from '@touched/shared';
import { t } from '../i18n.js';

const EQUIVALENCE_MESSAGE_KEYS: Record<WorkEquivalenceErrorCode, Parameters<typeof t>[0]> = {
  work_media_mismatch: 'merge.errMediaMismatch',
  work_form_mismatch: 'merge.errFormMismatch',
  audio_single_album_mismatch: 'merge.errAudioSingleAlbum',
  audio_podcast_mismatch: 'merge.errAudioPodcast',
  book_comic_text_mismatch: 'merge.errBookComicText',
  screen_movie_tv_mismatch: 'merge.errScreenMovieTv',
  game_tabletop_video_mismatch: 'merge.errGameTabletopVideo',
};

export function getWorkEquivalenceErrorMessage(code: WorkEquivalenceErrorCode): string {
  return t(EQUIVALENCE_MESSAGE_KEYS[code] ?? 'merge.errFormMismatch');
}

export function resolveWorkEquivalenceErrorMessage(code?: string | null): string | undefined {
  if (!isWorkEquivalenceErrorCode(code)) return undefined;
  return getWorkEquivalenceErrorMessage(code);
}
