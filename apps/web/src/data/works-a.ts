import type { DemoWork } from './types.js';
import { DISCO_SOURCE_REFS, CALVINO_SOURCE_REFS, FRIEREN_SOURCE_REFS } from './sources.js';
import { calvinoCoverUrl } from './covers.js';

export const WORKS_A: Record<string, DemoWork> = {
  'disco-elysium': {
    id: 'disco-elysium',
    primaryTitle: '极乐迪斯科 (Disco Elysium)',
    titlesI18n: {
      zh: ['极乐迪斯科'],
      en: ['Disco Elysium: The Final Cut'],
      ja: ['ディスコ・エリジウム'],
      ko: ['디스코 엘리시움'],
      'zh-TW': ['極樂迪斯科'],
    },
    category: 'game',
    subtype: 'visual_novel',
    releaseYear: 2019,
    creatorText: 'ZA/UM · Robert Kurvitz / Sea Power',
    coverUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_600x900.jpg',
    backdropUrl: 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/632470/library_hero.jpg',
    isNsfw: false,
    ratingAverage: '4.9',
    ratingCount: 38,
    sourceRefs: DISCO_SOURCE_REFS,
    topicTags: ['适合雨天的作品', '叙事诡计与多重视角', '配乐封神'],
    relatedWorks: [
      { workId: 'disco-ost', relationLabel: '原声集 · PART_OF' },
      { workId: 'outer-wilds', relationLabel: '同好电波 · SIMILAR' },
    ],
    impressions: [
      {
        id: 'fp-disco-zh-1',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科 (Disco Elysium)',
        category: 'game',
        userHandle: 'lin',
        userName: '林深',
        sourceRef: DISCO_SOURCE_REFS[0],
        statusAtLog: 'done',
        ratingAtLog: 5,
        content: '在废墟与宿醉中拼凑灵魂的侦探诗篇。在冰面上的竹节虫面前，所有玩世不恭都被温柔接住。',
        partProgressText: '二周目通关 · 渔村教堂',
        language: 'zh',
        visibility: 'public',
        allowComments: true,
        createdAt: '2026-10-18 22:40',
        comments: [
          {
            id: 'c-1',
            authorHandle: 'chen',
            authorName: '陈默 (@chen)',
            content: '伊苏林迪竹节虫那一幕配合 Sea Power 的小号声，是我近五年最难忘的游戏时刻。',
            createdAt: '2026-10-19 09:15',
          },
        ],
      },
      {
        id: 'fp-disco-ja-1',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科 (Disco Elysium)',
        category: 'game',
        userHandle: 'haruka',
        userName: '遥 (Haruka)',
        sourceRef: DISCO_SOURCE_REFS[2],
        statusAtLog: 'done',
        ratingAtLog: 5,
        content: '雨のマルティネーズで内なる24の人格と対話する唯一無二の読書体験。金・カツラギという相棒の存在が静かな救いでした。',
        partProgressText: 'Day 4 · 教会イベント完走',
        language: 'ja',
        visibility: 'public',
        allowComments: true,
        createdAt: '2026-10-21 21:05',
        comments: [
          {
            id: 'c-2',
            authorHandle: 'lin',
            authorName: '林深 (@lin)',
            content: 'キムの冷静な眼差しがあるからこそ、主人公の壊れた詩情が際立ちますね。',
            createdAt: '2026-10-21 23:10',
          },
        ],
      },
      {
        id: 'fp-disco-en-1',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科 (Disco Elysium)',
        category: 'game',
        userHandle: 'claire',
        userName: 'Claire Vance',
        sourceRef: DISCO_SOURCE_REFS[3],
        statusAtLog: 'done',
        ratingAtLog: 5,
        content: 'A bruised, compassionate novel disguised as an isometric RPG. Failure rolls here open more human doors than victory ever could.',
        partProgressText: 'Final Cut · Day 6 Tribunal',
        language: 'en',
        visibility: 'public',
        allowComments: false,
        createdAt: '2026-10-25 18:20',
        comments: [],
      },
    ],
    articles: [
      {
        id: 'art-disco-1',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科 (Disco Elysium)',
        userHandle: 'lin',
        userName: '林深',
        blogSiteUrl: 'https://lin-notes.me',
        originalUrl: 'https://lin-notes.me/posts/revachol-rain-and-memory',
        title: '瑞瓦肖的雨声与二十四种内心独白：重玩《极乐迪斯科》笔记',
        summary: '当灰域吞噬记忆时，我们究竟是靠宏大叙事活着，还是靠一件旧外套、一盘磁带与身边人的沉默同行？本文记录了二周目内陆帝国拉满后的文本细节。',
        readingMinutes: 6,
        contentMarkdown: `## 一、在灰域吞噬记忆之前

第二次走进马丁内斯，先认出我的不是人，而是雨。它落在褪色的招牌上，落在旅馆背面的垃圾桶盖上，也落在那个不肯起床的人的额头。我曾经急着把这座城读成一张线索地图：哪里有证人，哪里有经验值，哪句对白能让调查继续。如今站在海边，才注意到没有任务指向的地方同样有人生活。晾不干的衣服、透风的门缝、关门后仍亮着的厨房，都在替瑞瓦肖保存一种不值得被写进历史的小小顽固。

> 一个人重新开始的证据，也许不是终于说对了什么，而是第二天早上仍然愿意走下楼去。

金·曷城的笔记本是我这次最常想起的物件。他低头记下时间、地点和不甚可靠的证词，并不急着给身边这个狼狈的同事下结论。那些短暂的沉默曾被我误读成疏离；重玩才发现，他一直在给另一个人留出整理自己的余地。我们聊了很多政治，却几乎没有谈过信任。信任藏在他等我把荒唐的话说完，藏在傍晚一起走回旅馆的脚步里，藏在他没有把所有失态都记进报告的选择里。

<touched-work-card work-url="https://store.steampowered.com/app/632470/Disco_Elysium/" work-title="极乐迪斯科 (Disco Elysium)" category="game" rating="5" status="done" part-context="二周目 · 内陆帝国拉满" note="在废墟与宿醉中拼凑灵魂的侦探诗篇。"></touched-work-card>

伊苏林迪竹节虫出现在芦苇间时，我反而没有截图。此前所有关于破败的解释突然都显得不够用了：这个被论证得如此绝望的世界，竟然仍然容得下一种尚未命名的惊奇。小号声从远处浮起来，我看着它纤细的肢体，想到那些被我们当作笑话听过的坚持。它并不替任何人撤销痛苦，也没有让那片海变得清白；它只是站在那里，提醒我现实比人的失望更大一点。

## 二、失败检定才是真正的人性入口

第一遍游玩时，我把失败当成读档的理由。第二遍却开始留下那些笨拙的痕迹：一句不合时宜的玩笑，一次用力过猛的安慰，一个本来以为能体面完成的动作。成功让角色显得能干，失败则让他拥有重量。他不再是我用来穿过情节的工具，而成为一个会因为羞耻停顿、因为别人的善意感到无措的人。

二十四种声音轮流解释世界，彼此争辩，也彼此拆台。内陆帝国把旧领带变成倾诉者，逻辑思维却要求每个故事拿出证据。我喜欢它们谁也没有获得最后的发言权。一个人的内部并不是整洁的议会，更像下雨的候车室：每个人都冷，都有自己的去处，却不得不在同一盏灯下等一会儿。

离开瑞瓦肖的那个晚上，窗外也下起了雨。我没有得出一套更正确的生活方法，只是把第二天要做的事写进笔记本：洗衣服，回一封拖了很久的信，约朋友吃饭。那些事太小，甚至称不上结论。但在灰域吞噬记忆之前，我们也许正是靠这样的细小承诺，慢慢把自己从海边领回家。`,
        displayMode: 'full_text',
        language: 'zh',
        linkSource: 'work_card_embed',
        allowComments: true,
        publishedAt: '2026-10-20',
        comments: [
          {
            id: 'c-art-1',
            authorHandle: 'claire',
            authorName: 'Claire Vance (@claire)',
            content: 'Loved your paragraph on Inland Empire turning inanimate objects into witnesses of grief.',
            createdAt: '2026-10-21 11:02',
          },
        ],
      },
      {
        id: 'art-disco-ja',
        workId: 'disco-elysium',
        workTitle: '极乐迪斯科 (Disco Elysium)',
        userHandle: 'haruka',
        userName: '遥 (Haruka)',
        blogSiteUrl: 'https://haruka-room.jp',
        originalUrl: 'https://haruka-room.jp/essays/sea-power-martinaise',
        title: 'マルティネーズの灰と優しさについて — Disco Elysium 読書記',
        summary: '退廃した港町の空気を形作るコルネットと環境音のレイヤーを辿る小論。',
        readingMinutes: 5,
        contentMarkdown: `## 雨の港町で拾い集める言葉

マルティネーズの朝には、昨日の会話がまだ濡れたまま残っている。ホテルを出て海へ歩くと、風の音にまぎれて、誰かの言いかけた言葉が聞こえる気がした。最初の旅では事件を解決することばかり考えていたけれど、二度目には立ち止まる時間のほうが長くなった。壁の落書きも、閉じた店の窓も、答えをくれるわけではない。それでも、見なかったことにはしたくなかった。

> 救われる、という大きな言葉の手前に、誰かが隣を歩いているだけの時間がある。

キムの手帳を開く音が好きだ。彼は主人公の混乱を理解したふりをせず、必要なことをひとつずつ確かめる。その距離が冷たさではないと気づいたのは、ずいぶん後だった。優しさはいつも抱擁の形をしているわけではない。帰る時間を合わせること、話の続きを待つこと、失敗した相手にも翌朝ふつうに挨拶すること。彼の態度には、そうした小さな技術がある。

<touched-work-card work-url="https://store.steampowered.com/app/632470/Disco_Elysium/" work-title="Disco Elysium" category="game" rating="5" status="done" note="雨の港町で、沈黙の優しさを読み直す。"></touched-work-card>

## コルネットが鳴りやむまで

Sea Power の音楽は、悲しみの理由を説明しない。遠くで鳴るコルネットは、町が失ったものを数える代わりに、いまここに残っている空気を震わせる。波の音と楽器の境目がほどけるとき、画面の向こうの寒さが自分の部屋にまで届いてくる。私はヘッドホンを外さず、しばらく何の操作もしなかった。

この町の人たちは、正しさだけでは互いに近づけない。歴史の言葉は大きすぎて、目の前の傷の輪郭を覆い隠してしまうことがある。それでも会話を続けるのは、相手の人生を一つの立場に閉じ込めたくないからだと思う。ゲームを終えた今も、筋書きより先に思い出すのは、その人が言葉を選んでいた短い間だ。

雨がやんでも、港町が急に明るくなるわけではない。けれど、濡れた道を二人で歩いたという事実は残る。何も解決していない夜に、私はその程度の希望を信じたい。大げさな約束ではなく、明日も同じ場所で会おう、と言えるくらいの希望を。`,
        displayMode: 'full_text',
        language: 'ja',
        linkSource: 'work_card_embed',
        allowComments: false,
        publishedAt: '2026-10-22',
        comments: [],
      },
    ],
  },
  'invisible-cities': {
    id: 'invisible-cities',
    primaryTitle: '看不见的城市 (Le città invisibili)',
    titlesI18n: {
      zh: ['看不见的城市'],
      en: ['Invisible Cities'],
      ja: ['見えない都市'],
    },
    category: 'book',
    subtype: 'novel',
    releaseYear: 1972,
    creatorText: '伊塔洛·卡尔维诺 (Italo Calvino) · 张密 译',
    coverUrl: calvinoCoverUrl,
    backdropUrl: calvinoCoverUrl,
    ratingAverage: '4.9',
    ratingCount: 52,
    sourceRefs: CALVINO_SOURCE_REFS,
    topicTags: ['适合雨天的作品', '在旅途中重读的书'],
    impressions: [
      {
        id: 'fp-calvino-zh-1',
        workId: 'invisible-cities',
        workTitle: '看不见的城市 (Le città invisibili)',
        category: 'book',
        userHandle: 'lin',
        userName: '林深',
        sourceRef: CALVINO_SOURCE_REFS[0],
        statusAtLog: 'done',
        ratingAtLog: 5,
        content: '卡尔维诺用五十五座梦境般的城市，写尽了记忆与欲望的形状。每次在雨夜翻开几页，都像在威尼斯的石阶上重逢旧友。',
        partProgressText: '三刷重读 · 译林出版社精装版',
        language: 'zh',
        visibility: 'public',
        allowComments: true,
        createdAt: '2026-10-26 23:15',
        comments: [],
      },
    ],
    articles: [],
  },
  frieren: {
    id: 'frieren',
    primaryTitle: '葬送的芙莉莲 (葬送のフリーレン)',
    titlesI18n: {
      zh: ['葬送的芙莉莲'],
      ja: ['葬送のフリーレン'],
      en: ['Frieren: Beyond Journey’s End'],
    },
    category: 'screen',
    subtype: 'anime',
    releaseYear: 2023,
    creatorText: '山田钟人 / 阿部司 · 斋藤圭一郎 (MADHOUSE)',
    coverUrl: 'https://lain.bgm.tv/pic/cover/l/13/c5/400602_ZI8Y9.jpg',
    backdropUrl: 'https://lain.bgm.tv/pic/cover/l/13/c5/400602_ZI8Y9.jpg',
    ratingAverage: '4.8',
    ratingCount: 64,
    sourceRefs: FRIEREN_SOURCE_REFS,
    topicTags: ['慢节奏治愈日常', '关于时间与离别'],
    impressions: [
      {
        id: 'fp-frieren-zh-1',
        workId: 'frieren',
        workTitle: '葬送的芙莉莲 (葬送のフリーレン)',
        category: 'screen',
        userHandle: 'chen',
        userName: '陈默',
        sourceRef: FRIEREN_SOURCE_REFS[0],
        statusAtLog: 'doing',
        ratingAtLog: 5,
        content: '勇者死后的漫长旅途，把离别酿成了温柔的日常。才明白她收集那些看似无用的民间魔法，全都是为了留住同伴曾活过的痕迹。',
        partProgressText: 'Episode 11 · 北方诸国的冬道',
        language: 'zh',
        visibility: 'public',
        allowComments: true,
        createdAt: '2026-10-28 21:40',
        comments: [],
      },
    ],
    articles: [],
  },
};
