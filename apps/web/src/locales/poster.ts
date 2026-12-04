const posterZhCN = {
  'poster.empty': '暂无符合条件的已评价作品',
  'poster.loadingCovers': '正在加载封面…',
  'poster.switchToLight': '切换浅色海报',
  'poster.switchToDark': '切换深色海报',
} as const;

export type PosterMessageKey = keyof typeof posterZhCN;
type PosterLocaleMap = Record<PosterMessageKey, string>;

export const POSTER_MESSAGES: Record<'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en', PosterLocaleMap> = {
  'zh-CN': posterZhCN,
  'zh-TW': {
    'poster.empty': '暫無符合條件的已評價作品',
    'poster.loadingCovers': '正在載入封面…',
    'poster.switchToLight': '切換淺色海報',
    'poster.switchToDark': '切換深色海報',
  },
  ja: {
    'poster.empty': '該当する評価済み作品がありません',
    'poster.loadingCovers': 'カバーを読み込み中…',
    'poster.switchToLight': 'ライトテーマに切替',
    'poster.switchToDark': 'ダークテーマに切替',
  },
  ko: {
    'poster.empty': '조건에 맞는 평가한 작품이 없습니다',
    'poster.loadingCovers': '표지 불러오는 중…',
    'poster.switchToLight': '라이트 포스터로 전환',
    'poster.switchToDark': '다크 포스터로 전환',
  },
  en: {
    'poster.empty': 'No matching ranked works',
    'poster.loadingCovers': 'Loading covers…',
    'poster.switchToLight': 'Switch to light poster',
    'poster.switchToDark': 'Switch to dark poster',
  },
};
