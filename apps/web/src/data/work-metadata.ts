import type { DemoWork, DemoSourceRef } from './types.js';
import { makeEditorialCoverDataUri } from './covers.js';

// Apply after Lin's study is created, preserving the original seed initialization order.
export function initializeWorkMetadata(DEMO_WORKS: Record<string, DemoWork>): void {
// Keep the legacy shelf ID readable while giving this anime its own correct source identity.
DEMO_WORKS['cowboy-bebop'] = { ...structuredClone(DEMO_WORKS['dune-part-two']), id: 'cowboy-bebop',
  titlesI18n: { zh: ['星际牛仔'], 'zh-TW': ['星際牛仔'], ja: ['カウボーイビバップ'], ko: ['카우보이 비밥'], en: ['Cowboy Bebop'] },
  sourceRefs: [{ id: 'sr-bgm-253', workId: 'cowboy-bebop', namespace: 'bangumi', label: 'Bangumi', externalId: '253', canonicalUrl: 'https://bgm.tv/subject/253', extractedTitle: 'カウボーイビバップ' }],
};

// Creator names belong to work metadata, not interface dictionaries.
const localizedCreators: Record<string, [string, string, string, string]> = {
  "invisible-cities": [
    "伊塔洛·卡爾維諾 · 張密 譯",
    "イタロ・カルヴィーノ",
    "이탈로 칼비노",
    "Italo Calvino"
  ],
  "frieren": [
    "山田鐘人 / 阿部司 · 齋藤圭一郎 (MADHOUSE)",
    "山田鐘人 / アベツカサ · 斎藤圭一郎 (MADHOUSE)",
    "야마다 카네히토 / 아베 츠카사 · 사이토 케이이치로 (MADHOUSE)",
    "Kanehito Yamada / Tsukasa Abe · Keiichiro Saito (MADHOUSE)"
  ],
  "dune-part-two": [
    "丹尼斯·維勒納夫",
    "ドゥニ・ヴィルヌーヴ",
    "드니 빌뇌브",
    "Denis Villeneuve"
  ],
  "cowboy-bebop": [
    "渡邊信一郎 · 菅野洋子 (SUNRISE)",
    "渡辺信一郎 · 菅野よう子 (SUNRISE)",
    "와타나베 신이치로 · 칸노 요코 (SUNRISE)",
    "Shinichiro Watanabe · Yoko Kanno (SUNRISE)"
  ],
  "elden-ring": [
    "FromSoftware · 宮崎英高",
    "FromSoftware · 宮崎英高",
    "FromSoftware · 미야자키 히데타카",
    "FromSoftware · Hidetaka Miyazaki"
  ],
  "madoka-magica": [
    "新房昭之 · 虛淵玄 · 梶浦由記 (SHAFT)",
    "新房昭之 · 虚淵玄 · 梶浦由記 (SHAFT)",
    "신보 아키유키 · 우로부치 겐 · 카지우라 유키 (SHAFT)",
    "Akiyuki Shinbo · Gen Urobuchi · Yuki Kajiura (SHAFT)"
  ],
  "13-sentinels": [
    "Vanillaware · 神谷盛治 / 崎元仁",
    "Vanillaware · 神谷盛治 / 崎元仁",
    "Vanillaware · 카미타니 조지 / 사키모토 히토시",
    "Vanillaware · George Kamitani / Hitoshi Sakimoto"
  ],
  "witch-holy-night": [
    "TYPE-MOON · 奈須蘑菇 / 小山廣和 / 深澤秀行",
    "TYPE-MOON · 奈須きのこ / こやまひろかず / 深澤秀行",
    "TYPE-MOON · 나스 키노코 / 코야마 히로카즈 / 후카사와 히데유키",
    "TYPE-MOON · Kinoko Nasu / Hirokazu Koyama / Hideyuki Fukasawa"
  ],
  "three-body": [
    "劉慈欣",
    "劉慈欣",
    "류츠신",
    "Liu Cixin"
  ],
  "cien-anos": [
    "加西亞·馬奎斯",
    "ガブリエル・ガルシア＝マルケス",
    "가브리엘 가르시아 마르케스",
    "Gabriel García Márquez"
  ]
};
for (const [id, work] of Object.entries(DEMO_WORKS)) {
  const names = localizedCreators[id];
  work.creatorsI18n = Object.fromEntries(['zh-TW', 'ja', 'ko', 'en'].map((locale, i) => [locale, names?.[i] || work.creatorText]));
}
DEMO_WORKS['dune-part-two'].creatorText = '丹尼斯·维伦纽瓦';
  const defaultSourceByWork: Record<string, [DemoSourceRef['namespace'], string, string, string]> = {
    'hollow-knight': ['steam', 'Steam', '367520', 'https://store.steampowered.com/app/367520/Hollow_Knight/'],
    'cyberpunk-2077': ['steam', 'Steam', '1091500', 'https://store.steampowered.com/app/1091500/Cyberpunk_2077/'],
    'elden-ring': ['steam', 'Steam', '1245620', 'https://store.steampowered.com/app/1245620/Elden_Ring/'],
    'madoka-magica': ['bangumi', 'Bangumi', '9717', 'https://bgm.tv/subject/9717'],
    'witch-holy-night': ['vndb', 'VNDB', 'v777', 'https://vndb.org/v777'],
    'baldurs-gate-3': ['steam', 'Steam', '1086940', 'https://store.steampowered.com/app/1086940/Baldurs_Gate_3/'],
    celeste: ['steam', 'Steam', '504230', 'https://store.steampowered.com/app/504230/Celeste/'],
    'three-body': ['douban', '豆瓣', '2567698', 'https://book.douban.com/subject/2567698/'],
    'cien-anos': ['douban', '豆瓣', '6082808', 'https://book.douban.com/subject/6082808/'],
    interstellar: ['douban', '豆瓣', '1889243', 'https://movie.douban.com/subject/1889243/'],
    hades: ['steam', 'Steam', '1145360', 'https://store.steampowered.com/app/1145360/Hades/'],
  };
  for (const [id, [namespace, label, externalId, canonicalUrl]] of Object.entries(defaultSourceByWork)) {
    if (DEMO_WORKS[id] && DEMO_WORKS[id].sourceRefs.length === 0) {
      DEMO_WORKS[id].sourceRefs = [{ id: `sr-${namespace}-${externalId}`, workId: id, namespace, label, externalId, canonicalUrl, extractedTitle: DEMO_WORKS[id].primaryTitle }];
    }
  }

// Explicit locale titles also cover legacy IDs still present in saved libraries.
const localizedTitles: Record<string, [string, string, string, string, string]> = {
  'disco-elysium': ['极乐迪斯科', '極樂迪斯科', 'ディスコ・エリジウム', '디스코 엘리시움', 'Disco Elysium: The Final Cut'],
  'invisible-cities': ['看不见的城市', '看不見的城市', '見えない都市', '보이지 않는 도시들', 'Invisible Cities'],
  frieren: ['葬送的芙莉莲', '葬送的芙莉蓮', '葬送のフリーレン', '장송의 프리렌', 'Frieren: Beyond Journey’s End'],
  'disco-ost': ['极乐迪斯科原声集', '極樂迪斯科原聲集', 'ディスコ・エリジウム OST', '디스코 엘리시움 OST', 'Disco Elysium Original Soundtrack'],
  'outer-wilds': ['星际拓荒', '星際拓荒', 'アウターワイルズ', '아우터 와일즈', 'Outer Wilds'],
  'dune-part-two': ['星际牛仔', '星際牛仔', 'カウボーイビバップ', '카우보이 비밥', 'Cowboy Bebop'],
  'cowboy-bebop': ['星际牛仔', '星際牛仔', 'カウボーイビバップ', '카우보이 비밥', 'Cowboy Bebop'],
  'hollow-knight': ['空洞骑士', '空洞騎士', 'ホロウナイト', '할로우 나이트', 'Hollow Knight'],
  'cyberpunk-2077': ['赛博朋克 2077', '電馭叛客 2077', 'サイバーパンク2077', '사이버펑크 2077', 'Cyberpunk 2077'],
  'elden-ring': ['艾尔登法环', '艾爾登法環', 'エルデンリング', '엘든 링', 'Elden Ring'],
  'madoka-magica': ['魔法少女小圆', '魔法少女小圓', '魔法少女まどか☆マギカ', '마법소녀 마도카☆마기카', 'Puella Magi Madoka Magica'],
  '13-sentinels': ['十三机兵防卫圈', '十三機兵防衛圈', '十三機兵防衛圏', '13기병방위권', '13 Sentinels: Aegis Rim'],
  'witch-holy-night': ['魔法使之夜', '魔法使之夜', '魔法使いの夜', '마법사의 밤', 'Witch on the Holy Night'],
  'baldurs-gate-3': ['博德之门 3', '柏德之門 3', 'バルダーズ・ゲート3', '발더스 게이트 3', 'Baldur’s Gate 3'],
  celeste: ['蔚蓝', '蔚藍', 'セレステ', '셀레스트', 'Celeste'],
  'three-body': ['三体', '三體', '三体', '삼체', 'The Three-Body Problem'],
  'cien-anos': ['百年孤独', '百年孤獨', '百年の孤独', '백년의 고독', 'One Hundred Years of Solitude'],
  interstellar: ['星际穿越', '星際效應', 'インターステラー', '인터스텔라', 'Interstellar'],
  hades: ['哈迪斯', '黑帝斯', 'ハデス', '하데스', 'Hades'],
};
for (const [id, titles] of Object.entries(localizedTitles)) {
  DEMO_WORKS[id].titlesI18n.zh = [titles[0]];
  for (const [index, locale] of ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].entries()) DEMO_WORKS[id].titlesI18n[locale] = [titles[index]];
}
// Give saved records their own localized work objects and distinct editorial covers.
for (const [id, titles, category, bgStart, bgEnd, accent] of [
  ['casual-loop', ['深空巡航日志', '深空巡航日誌', '深宇宙航行日誌', '심우주 항해 일지', 'Deep Space Cruise Log'], 'game', '#0f172a', '#1e293b', '#38bdf8'],
  ['dropped-novel', ['雾港迷踪', '霧港迷蹤', '霧港の迷宮', '안개항구 미스터리', 'Fog Harbor Mystery'], 'book', '#18181b', '#27272a', '#a1a1aa'],
  ['parasyte', ['寄生兽', '寄生獸', '寄生獣', '기생수', 'Parasyte'], 'screen', '#062019', '#0f2922', '#34d399'],
] as const) {
  DEMO_WORKS[id] = { id, primaryTitle: titles[0], titlesI18n: { zh: [titles[0]], ...Object.fromEntries(['zh-CN', 'zh-TW', 'ja', 'ko', 'en'].map((locale, i) => [locale, [titles[i]]])) },
    coverUrl: makeEditorialCoverDataUri(titles[0], titles[4], bgStart, bgEnd, accent),
    category, subtype: category === 'game' ? 'rpg' : category === 'screen' ? 'anime' : 'novel', releaseYear: id === 'parasyte' ? 2014 : 2023, creatorText: '', creatorsI18n: {}, ratingAverage: '0', ratingCount: 0, sourceRefs: [], topicTags: [], impressions: [], articles: [] };
}
}
