import type { DemoWork, DemoFootprint } from './types.js';
import { DISCO_SOURCE_REFS } from './sources.js';
import { WORKS_A } from './works-a.js';
import { WORKS_B } from './works-b.js';

export const DEMO_WORKS: Record<string, DemoWork> = { ...WORKS_A, ...WORKS_B };

export const DISCOVER_IMPRESSIONS: DemoFootprint[] = [
  DEMO_WORKS['disco-elysium'].impressions[0],
  DEMO_WORKS.frieren.impressions[0],
  DEMO_WORKS['invisible-cities'].impressions[0],
  DEMO_WORKS['disco-elysium'].impressions[1],
  DEMO_WORKS['disco-elysium'].impressions[2],
  {
    id: 'fp-disco-ko-1', workId: 'disco-elysium', workTitle: '디스코 엘리시움', category: 'game',
    userHandle: 'seoyeon', userName: '서연 (Seoyeon)', sourceRef: DISCO_SOURCE_REFS[0], statusAtLog: 'done', ratingAtLog: 5,
    content: '레바숄의 빗소리와 스물네 개의 내면 목소리가 뒤섞이는 밤. 실패한 주사위 굴림조차 인간의 상처를 보듬는 문학이 된다.',
    partProgressText: '두 번째 여행 · 내륙 제국', language: 'ko', visibility: 'public', allowComments: true, createdAt: '2026-10-23 22:15', comments: [],
  },
];

DEMO_WORKS['disco-elysium'].impressions.push(DISCOVER_IMPRESSIONS[DISCOVER_IMPRESSIONS.length - 1]);
Object.assign(DEMO_WORKS.frieren.titlesI18n, { ko: ['장송의 프리렌'], 'zh-TW': ['葬送的芙莉蓮'] });
Object.assign(DEMO_WORKS['invisible-cities'].titlesI18n, { ko: ['보이지 않는 도시들'], 'zh-TW': ['看不見的城市'] });
Object.assign(DEMO_WORKS['outer-wilds'].titlesI18n, { ko: ['아우터 와일즈'], ja: ['アウターワイルズ'], 'zh-TW': ['星際拓荒'] });
