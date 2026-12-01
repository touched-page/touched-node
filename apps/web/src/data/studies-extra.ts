import type { DemoUserStudy, DemoUserState, DemoFootprint } from './types.js';
import { DEMO_WORKS } from './works.js';
import './study-lin.js';
import { initializeWorkMetadata } from './work-metadata.js';

initializeWorkMetadata(DEMO_WORKS);

const OTHER_STUDY_WORKS = ['disco-elysium', 'frieren', 'witch-holy-night', '13-sentinels', 'madoka-magica', 'outer-wilds', 'cowboy-bebop', 'celeste'];
const HARUKA_NOTES = [
  ['雨のマルティネーズで内なる24の人格と対話する唯一無二の読書体験。金・カツラギという相棒の存在が静かな救いでした。', 'Day 4 · 教会イベント完走'],
  ['別れのあとで気づく優しさ。ありふれた魔法にも、誰かと過ごした時間が残る。', '全28話 · 旅の余韻'],
  ['雪の夜、青子たちの暮らしに混ざる非日常。その静けさが好きだった。', '本編読了 · 冬の再読'],
  ['交差する十三人の記憶が、最後にひとつの祈りへ変わる。', '全員の追想編を完走'],
  ['願いと代償のあいだで、それでも誰かを思う気持ちについて。', '全12話 · 叛逆へ'],
  ['終わりを止めるのではなく、最後まで好奇心を手放さない旅。', '宇宙の眼に到達'],
  ['遠ざかる星と、言えなかった言葉。ジャズの余韻を連れて眠る。', '全26話 · またいつか'],
  ['呼吸を整えて、もう一度登る。小さな一歩を大事にしたい。', '第7章 · 山頂まであと少し'],
];
const KOREAN_NOTES = [
  ['실패한 대화 뒤에도 함께 걸어 주는 사람이 있다는 것. 레바숄의 비를 오래 기억할 것이다.', '두 번째 여행 · 내륙 제국'],
  ['떠나간 사람을 기억하는 마법은 대단하지 않다. 함께 보낸 사소한 시간을 다시 보는 일이다.', '28화 완주 · 여행의 여운'],
  ['눈 내리는 밤의 일상과 마법. 조용한 장면들이 오히려 오래 남았다.', '본편 완독 · 겨울밤'],
  ['열세 사람의 기억이 만나는 순간, 흩어진 장면들이 서로를 비춘다.', '추상편 전원 완료'],
  ['누군가를 구하고 싶은 마음이 세상의 규칙보다 멀리 가는 이야기.', '12화 완주 · 재감상'],
  ['우주의 끝에서 배운 것은 정답이 아니라 계속 궁금해하는 태도였다.', '우주의 눈 · 마지막 모닥불'],
];
const NEWBIE_NOTES = [
  ['第一次在瑞瓦肖醒来，没想到最想记住的是金等我说完话的耐心。', '一周目通关 · 海边的雨'],
  ['每一种小魔法都像一张旧照片，替她保存与同伴一起走过的路。', '第28集 · 暂别旅途'],
  ['冬夜读完青子的故事，窗外的街道好像也藏起了魔法。', '本篇读完 · 冬夜'],
  ['把十三个人的记忆一片片拼起来，终于理解了他们为何选择相信。', '追忆篇全员完成'],
  ['重看才明白，那些愿望背后都是不愿放下的人。', '全12集 · 再看一次'],
  ['绕着陌生的星球寻找答案，最后带回的是对未知的好奇心。', '宇宙之眼 · 终幕'],
];

const ENGLISH_NOTES = [
  ['A bruised, compassionate novel disguised as an isometric RPG. Failure rolls here open more human doors than victory ever could.', 'Final Cut · Day 6 Tribunal'],
  ['Quiet grief woven into small everyday spells. The journey after the victory lingers longest.', 'All 28 eps · Quiet afterglow'],
  ['A snowy winter town where magic hides behind ordinary tea tables.', 'Main story done · Winter reread'],
  ['Thirteen overlapping memories converging into one warm, impossible promise.', 'All routes complete'],
  ['Between wish and cost, what remains is the courage to keep caring.', 'All 12 eps'],
  ['Not about stopping the end, but staying curious beside the campfire until the music fades.', 'Eye of the Universe'],
];

function makeOtherStudy(handle: string, displayName: string, language: 'zh' | 'ja' | 'ko' | 'en', count: number): DemoUserStudy {
  const descriptions = language === 'ja' ? HARUKA_NOTES : language === 'ko' ? KOREAN_NOTES : language === 'en' ? ENGLISH_NOTES : NEWBIE_NOTES;
  const states: DemoUserState[] = OTHER_STUDY_WORKS.slice(0, count).map((id, i) => {
    const work = DEMO_WORKS[id], [summaryNote, partContext] = descriptions[i % descriptions.length];
    return { id: `st-${handle}-${id}`, workId: id, workTitle: work.titlesI18n[language]?.[0] || work.primaryTitle, category: work.category, subtype: work.subtype,
      status: i === 7 ? 'doing' : 'done', rating: i === 7 ? undefined : i < 3 ? 5 : i < 5 ? 4 : 3, summaryNote, partContext,
      workUrl: work.sourceRefs[0]?.canonicalUrl || `https://touched.page/works/${id}`, discussUrl: `/works/${id}`, reconsumeCount: i === 0 ? 1 : 0,
      updatedAt: `2026-10-${String(28 - i).padStart(2, '0')}`, visibility: handle === 'newbie' ? 'private' : 'public',
      language,
      allowComments: !(handle === 'claire' && id === 'disco-elysium'),
      ...(handle === 'haruka' && id === 'disco-elysium'
        ? {
            comments: [
              {
                id: 'c-2',
                authorHandle: 'lin',
                authorName: '林深 (@lin)',
                content: 'キムの冷静な眼差しがあるからこそ、主人公の壊れた詩情が際立ちますね。',
                createdAt: '2026-10-21 23:10',
              },
            ],
          }
        : {}),
    };
  });
  const footprints: DemoFootprint[] = [];
  const articles = handle === 'haruka' ? [...DEMO_WORKS['disco-elysium'].articles.filter(a => a.userHandle === handle), {
    id: 'art-haruka-frieren', workId: 'frieren', workTitle: DEMO_WORKS.frieren.primaryTitle, userHandle: handle, userName: displayName,
    blogSiteUrl: 'https://haruka-room.jp', title: '旅のあとに残る魔法 — フリーレンと小さな記憶',
    summary: '花畑を作る魔法のように、誰かとの時間をそっと残しておく方法について。', readingMinutes: 4,
    contentMarkdown: `## 花畑を覚えている\n\n旅が終わったあとにも、人は同じ道を歩く。けれど隣にいた人がいなくなると、見慣れた風景の小さな部分が違って見える。フリーレンが集める魔法は、その違いに名前をつけるためのものなのかもしれない。\n\n<touched-work-card work-url="https://bgm.tv/subject/400602" work-title="葬送のフリーレン" category="screen" rating="5" status="done" note="ありふれた魔法に、旅の時間が残る。"></touched-work-card>\n\n> 大切だったと気づくのに、遅すぎる朝はないと思いたい。\n\n## 次の朝へ\n\n私は古い写真を整理しながらこの物語を見ていた。忘れないための記録というより、いまの自分がもう一度誰かに出会うための窓。明日の散歩では、いつもより少しだけ花壇の前で立ち止まってみようと思う。`,
    displayMode: 'hosted' as const, language: 'ja' as const, linkSource: 'work_card_embed' as const, allowComments: true, publishedAt: '2026-10-27', comments: [],
  }] : [];
  const aboutMeByHandle: Record<string, string> = {
    haruka: '東京の小さな部屋で、雨の日の読書とサウンドトラック収集を続けています。ゲームのなかの静かな会話や、物語が終わったあとに残る風景を言葉にして残すための個人スペースです。',
    seoyeon: '비 오는 날의 독서와 긴 여운을 남기는 내러티브 게임을 좋아합니다. 스쳐 지나가기 쉬운 대사와 음악의 결을 천천히 기록해 두는 개인 아카이브입니다.',
    claire: 'Narrative designer & essayist. Drawn to isometric RPGs where failure rolls open human doors, speculative fiction, and scores that sound like rain on harbour glass.',
    chen: '偏爱慢节奏动画、古典科幻与独立游戏。习惯在一部作品结束后的深夜记下第一手印象，把走过的旅途整理成随时可以翻阅的私人档案。',
  };
  return { handle, displayName, bio: language === 'ja' ? '物語の余韻と、日々の小さな発見。' : language === 'ko' ? '이야기와 음악 사이에서 오래 남는 순간을 기록합니다.' : handle === 'claire' ? 'Collecting bruised narratives, late-night CRPGs, and chamber OSTs.' : '把读过、看过、走过的世界，慢慢记下来。',
    aboutMe: aboutMeByHandle[handle] || '用来收纳近期正在体验的游戏、枕边书与随手写下的短章。',
    blogUrl: handle === 'haruka' ? 'https://haruka-room.jp' : handle === 'seoyeon' ? 'https://seoyeon-log.kr' : '', feedUrl: '', domainVerified: false,
    snapshotGeneratedAt: '2026-11-05T08:30:00Z', preferredLanguages: language === 'ja' ? ['ja', 'zh'] : language === 'ko' ? ['ko', 'en'] : language === 'en' ? ['en', 'zh'] : ['zh', 'en'], followingHandles: ['lin'], states, footprints, topics: [], articles };
}

export const DEMO_OTHER_STUDIES: Record<string, DemoUserStudy> = {
  haruka: makeOtherStudy('haruka', 'Haruka', 'ja', 8),
  seoyeon: makeOtherStudy('seoyeon', '서연 (Seoyeon)', 'ko', 6),
  newbie: makeOtherStudy('newbie', '初来者 (Newbie)', 'zh', 6),
  chen: makeOtherStudy('chen', '陈默', 'zh', 6),
  claire: makeOtherStudy('claire', 'Claire', 'en', 6),
};

DEMO_OTHER_STUDIES.seoyeon.articles.push(
  {
    id: 'art-seoyeon-disco-rain', workId: 'disco-elysium', workTitle: '디스코 엘리시움',
    userHandle: 'seoyeon', userName: '서연 (Seoyeon)', blogSiteUrl: 'https://seoyeon-log.kr',
    title: '실패한 대화 뒤에도, 레바숄에는 비가 내린다',
    summary: '두 번째로 레바숄을 걸으며 실패한 주사위를 되돌리지 않았다. 멋진 정답보다 오래 남은 것은 엉뚱한 말을 끝까지 들어 주는 킴의 침묵이었다. 빗소리와 트럼펫 사이에서 발견한, 다시 시작하는 사람들의 작은 예의에 관하여.',
    contentMarkdown: `## 되돌리지 않은 주사위

첫 번째 여행에서는 말을 잘하고 싶었다. 실패했다는 문장이 뜨면 저장 파일을 불러왔고, 상대가 고개를 끄덕이는 대답만 모았다. 두 번째 여행에서는 잠깐 손을 멈췄다. 어색한 농담 뒤에 이어지는 침묵에도 그 사람의 하루가 있다는 생각이 들었다.

킴은 나를 대신해 모든 상황을 수습하지 않는다. 다만 황당한 이야기가 끝날 때까지 기다려 준다. 그 기다림 덕분에 실패는 지워야 할 얼룩이 아니라, 다음 대화를 시작할 수 있는 자리가 된다.

## 비가 그친 뒤의 약속

바닷가 교회에서 음악이 울릴 때 창밖에서도 비가 내렸다. 이 도시는 누구의 상처도 쉽게 해결해 주지 않는다. 그런데도 누군가는 내일 같은 장소에서 다시 만나자고 말한다. 내가 오래 기억하고 싶은 것은 거창한 승리가 아니라 그런 약속이다.`,
    readingMinutes: 5, visibility: 'public', displayMode: 'summary', language: 'ko', linkSource: 'manual',
    allowComments: true, publishedAt: '2026-10-29', comments: [],
  },
  {
    id: 'art-seoyeon-frieren-memories', workId: 'frieren', workTitle: '장송의 프리렌',
    userHandle: 'seoyeon', userName: '서연 (Seoyeon)', blogSiteUrl: 'https://seoyeon-log.kr',
    title: '꽃밭을 만드는 마법과 뒤늦게 도착하는 마음',
    summary: '프리렌이 모으는 사소한 마법들을 보다가 오래된 사진첩을 꺼냈다. 함께 있을 때는 몰랐던 다정함이 이별 뒤에야 선명해지는 순간들. 여행의 목적지보다 길가의 꽃을 기억하게 만드는 이야기와, 나의 느린 작별 인사.',
    contentMarkdown: `## 쓸모없는 마법의 쓸모

꽃밭을 만드는 마법은 적을 쓰러뜨리지 못한다. 대신 누군가가 좋아했던 풍경을 다시 펼쳐 놓는다. 프리렌이 작은 마법을 찾아 돌아가는 길을 보면서, 나도 목적 없이 찍어 둔 사진들을 떠올렸다. 흐린 하늘과 식탁 위의 컵이 이제는 그날 함께 있던 사람의 표정까지 데려온다.

## 늦게 알아도 남는 것

이 이야기는 마음을 뒤늦게 알아차리는 사람을 재촉하지 않는다. 이미 지나간 시간을 되돌릴 수는 없지만, 그때 들었던 말을 오늘의 누군가에게 건넬 수는 있다고 말하는 것 같다.

마지막 화를 보고 다음 날에는 평소보다 천천히 산책했다. 늘 지나치던 화단 앞에서 멈춰 꽃의 이름을 찾아봤다. 여행이 끝난 뒤에도 이어지는 마법이 있다면, 아마 이런 작은 습관일 것이다.`,
    readingMinutes: 4, visibility: 'public', displayMode: 'summary', language: 'ko', linkSource: 'manual',
    allowComments: true, publishedAt: '2026-10-26', comments: [],
  },
);
