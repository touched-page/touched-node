const KANA_RE = /[\u3040-\u30ff\uff66-\uff9f]/;
const HANGUL_RE = /[\uac00-\ud7af\u1100-\u11ff\u3130-\u318f]/;
const HAN_RE = /[\u4e00-\u9fff\u3400-\u4dbf]/;

// Strictly PRC Simplified-only Han (present in GB2312, absent from Shift_JIS & Big5).
const SIMPLIFIED_ONLY_HAN_RE =
  /[兰乐门书龙战风爱时间语记录馆园车红蓝绿说话读视戏剧动华丽剑灵终结忆传为东丝两严临举义乌习乡买亚产亲亿仅仑仓仪们众伟伤伦伪侦侧侨俩债倾储兴养兽冈军农净减凤凯击凿刘则刚创删别剂办务劲劳势勋协单卖卢卫历压厌厕厢县发变叠叹启吴员响团围图圆场块坚坛坝报尘够头夹夺奋奖妆妇妈娇娱婴孙实宠审宪宽宾导尔尝层岁岂岗岛巅币帅师帐帜带帮庆庐库应庙庞废开张弹强归彻忧态总恶恼悬悯惩惯愤慑户执扩扫扬抚抢护拟拥拨择挚挠挡挣挤挥损换掷摆摊摄敌敛斋斩显晓晕暂畅术杀杂权杨枣枪枫标栈栋栏树样桥桦桩检椭榄樱欢歼毁毕汇汉汤沟沧沪泽浇浊测济浑浓涝涟涡涣涤润涨涩渐渔渗溃溅滚满滤滥滨滩潇澜灭灾灿炼炽烁烂烛烦烧热焕营爷牵牺狮狱猎环现琐电疗疟疡疯痪瘫盘盐监睁瞒瞩矫矿码砖砚砾础硕碱祸积秽稳穷窍窑窜窝窥竞笔筛筹签简篮类紧纠纤约级纪纬纯纱纲纳纵纷纸纹纺纽线练组绅细织绊绍经绑绒绕绘给绚络绝绞统绢绣继绩绪续绮绯绰绳维绵综缀缄缅缆缉缎缓缔缕编缘缚缝缠缩缪缭缴罗罚罢羁翘职联聪肃肠肤肾肿胀胁胶脏脐脑脸腻腾舰舱艰艳艺节苍苏荡荣荧荫药莲获苇蓟蔷蕴萨虽虾蚁蛰蜕蝇补衬裤见观规觅览觉计订认讨让训议讯讲许论讼讽设访诀证评识诈诉诊词译试诗诚诞诡询该详误诱诲诵请诸诺课谁调谅谈谊谋谍谎谐谓谜谢谣谨谬谱谴竖贝贞负贡财责贤败账货质贩贪贫贬购贯贱贴贵贷贸费贺贼贿资赋赌赎赏赐赔赖赚赛赞赠赢赵趋跃轨轩转轮软轰轴轻载较辅辆辈辉辑输辐辖辗辙辩边辽达迁过迈运还这进远违连迟选逊递逻遗邮邻郑鉴针钉钞钟钢钦钧钩钮钱钳钻铁铃铅铆铜铝铭铲银铸铺链销锁锅锋锌锐错锚锡锦键锯锰锻镀镁镇镜长闪闭问闯闰闲闷闸闹闺闻阀阁阅阐阔队阳阴阵阶际陆陈陕陨险隐难雏雾韦韧韩页顶顷项顺须顽顾顿颁颂预颅领颇颈颊频颗题颜额颠颤飘飙飞饥饭饮饰饱饲饺饼饿馁馅馋马驭驯驰驱驳驴驶驹驻驼驾驿骂骄骆骇验骏骑骗骚骤鬓鱼鲁鲍鲜鲸鳄鸟鸡鸣鸥鸦鸭鸽鸿鹅鹊鹏鹤鹰齐齿龄龚龟]/;

// Strictly Japanese-only Shinjitai/Kokuji (present in Shift_JIS, absent from GB2312 & Big5).
const JAPANESE_ONLY_HAN_RE =
  /[亜悪圧囲壱稲隠営栄鋭駅閲円縁塩汚応穏仮価壊懐絵拡殻覚楽勧歓観関陥顔帰気亀戯犠拠挙郷暁駆勲経継繋県検権圏剣険験厳広鉱黒済斎砕歳剤桜雑産歯児実舎釈獣縦処奨嬢浄乗剰譲醸図粋酔穂髄瀬斉摂専戦銭繊荘捜挿巣総騒増蔵臓続対帯滝択沢単団弾遅鋳庁聴鉄転闘徳読悩脳覇廃拝売発髪抜晩払仏変辺舗毎満黙戻訳薬揺様謡覧猟緑涙隷霊齢暦歴錬労録姫働畑峠辻枠雫]/;

// Traditional Han absent from GB2312 Simplified (Big5 \ GB2312).
const TRADITIONAL_ONLY_HAN_RE =
  /[極樂運門書龍戰風夢愛時間無語記錄館學園戀車紅藍綠體驗說話讀寫畫視聽戲劇動華麗劍聖靈終結憶傳機衛殼氣國萬與專東絲兩嚴個豐臨為舉義烏習鄉買亂雲亞產親億僅從倉儀們價眾優會偉傷倫偽偵側僑倆債傾儲兒黨興養獸冊軍農決淨準涼減幾鳳憑凱擊劃劉則剛創刪別劑辦務勵勁勞勢勳醫協單賣盧歷壓厭廁廈廚縣參雙發變敘疊隻臺葉號嘆嚇啟員鳴啞響喚嘯噴囂團圍圖圓場壞塊堅壇壩報塵復夠頭誇夾奪奮獎奧妝婦媽嬌娛嬰孫寧實寵審憲寬賓導壽將爾嘗層屬屢歲島嶺峽巔幣帥師帳簾幟帶幫幹並廣莊慶庫應廟廢開異棄張彎彈強歸當徹徑憂懷態總懇惡惱懸憫驚慘懲慣憤願懾戶撲執擴掃揚擾撫搶護擬擁撥擇掛摯撓擋掙擠揮損換據擺攤攝敵斂數齋斬斷舊顯晉曬曉暫暢術殺雜權條來楊傑構樞槍楓櫃標棧棟欄樹棲樣檔橋樓櫻歡歐殲殘毀畢匯漢湯溝滄淚潔灑澆濁測濟渾濃塗湧濤漣渦渙滌潤漲澀淵漸漁滲溫灣濕潰濺滾滯滿濾濫濱灘潛瀾滅燈災燦爐煉熾爍爛燭煙煩燒熱煥營爺牽犧獨狹獅獄獵豬貓獻環現瑣瑤電療瘋癢瘓癱盤鹽監蓋盜睜瞞矚矯礦碼磚碩確礙禮禍禪離種積稱穢稅穩窮竊竅窯竄窩窺競筆築籌簽簡籃類糧緊糾纖約級紀緯純紗綱納縱紛紙紋紡組細織絆紹經綁絨繞繪給絡絕統繡繼績緒續維綿綜綴纜緞緩締縷編緣縛縫纏縮網羅罰罷職聯聰肅腸膚腎腫脹脅膽勝膠脈臟臍腦腳臉臘膩騰艦艙艱艷藝節蘆蒼蘇蘋範繭薦蕩榮螢蔭藥蓮獲萊葦蔣薔蘊薩藉藏藤雖蝦蟻蠶蟄蠅蠟補襯褲見觀規覓覽覺觸計訂認討讓訓議訊講許論訟諷設訪訣證評識詐訴診詞譯試詩誠誕詭詢該詳誤誘誨誦請諸諾課誰調諒談誼謀諜謊諧謂謎謝謠謹謬譜譴豎貝貞負貢財責賢敗賬貨質販貪貧貶購貫賤貼貴貸貿費賀賊賄資賦賭贖賞賜賠賴賺賽贊贈贏趙趕趨躍踐蹤軋軌軒轉輪軟轟軸輕載較輔輛輩輝輯輸輻轄輾轍辭辯邊遼達遷過邁還這進遠違連遲跡適選遜遞邏遺遙郵鄰鄭鑒針釘鈔鐘鋼欽鈞鉤鈕錢鉗鑽鐵鈴鉛鉚銅鋁銘鏟銀鑄鋪鏈銷鎖鍋鋒鋅銳錯錨錫錦鍵鋸鍛鍍鎮鏡長閃閉問闖閏閑悶閘鬧閨聞閥閣閱闡闊隊陽陰陣階際陸陳陝隕險隱難雛雕霧靜韋韌韓韻頁頂項順須頑顧頓頒頌預顱領頗頸頰頻顆題顏額顛顫飄飆飛飢飯飲飾飽飼餃餅餓餘餡饞馬馭馴馳驅駁驢駛駒駐駝駕驛罵驕駱駭驗駿騎騙騷驟髒鬢魚魯鮑鮮鯨鱷鳥雞鳴鷗鴉鴨鴿鴻鵝鵲鵬鶴鷹麥麵齊齒齡龜]/;

export const WORK_TITLE_ALIAS_MAX_CHARS = 300;

const PURE_SITE_TITLE_RE =
  /^(?:ErogameScape(?:\s*[-－–—]?\s*エロゲー批評空間\s*[-－–—]?)?|エロゲー批評空間|Bangumi\s*(?:番组计划|番組計画)|MyAnimeList(?:\.net)?|AniList|VNDB(?:\.org)?|豆瓣(?:游戏|电影|图书|音乐)?)$/i;

const EROGAMESCAPE_SUFFIX_RE =
  /(?:\s*[-－–—|｜_·]\s*|\s+)ErogameScape(?:\s*[-－–—]?\s*エロゲー批評空間\s*[-－–—]?)?$/i;

const EROGAMESCAPE_JP_SUFFIX_RE = /\s*[-－–—|｜]\s*エロゲー批評空間\s*[-－–—]?$/;

// ErogameScape-style trailing "(Brand) (YYYY-MM-DD)" release noise.
const BRAND_ISO_DATE_SUFFIX_RE = /\s*[（(][^()（）]{1,60}[）)]\s*[（(]\d{4}-\d{2}-\d{2}[）)]$/;
const ISO_DATE_PAREN_SUFFIX_RE = /\s*[（(]\d{4}-\d{2}-\d{2}[）)]$/;

const DIRTY_SITE_SUFFIX_PATTERNS: readonly RegExp[] = [
  EROGAMESCAPE_SUFFIX_RE,
  EROGAMESCAPE_JP_SUFFIX_RE,
  /\s*[（(]豆瓣[）)]$/,
  /\s*[-－–—_|｜]\s*(?:游戏|电影|图书|音乐|剧集|舞台剧|遊戲|電影|圖書|音樂)?\s*(?:[-－–—_|｜]\s*)?豆瓣$/,
  /\s*[|｜\-－–—]\s*(?:Bangumi\s*(?:番组计划|番組計画)|bgm\.tv)$/i,
  /\s+on\s+Steam$/i,
  /\s*[|｜\-－–—]\s*Steam(?:\s+Store)?$/i,
  /\s*[|｜\-－–—]\s*vndb(?:\.org)?$/i,
  /\s*[-－–—|｜]\s*(?:MyAnimeList(?:\.net)?|AniList|IMDb|TMDB|The Movie Database|Goodreads|Letterboxd|HowLongToBeat|IGDB|MobyGames|Rate Your Music|Discogs|MusicBrainz|MangaUpdates|Baka-Updates Manga|RanobeDB|Open Library|DLsite|FANZA|Getchu\.com|2DFan|TapTap|Filmarks|読書メーター|Bookmeter|Novel Updates|Archive of Our Own|AO3|Wikipedia|萌娘百科)$/i,
];

const OUTER_BOOK_QUOTES_RE = /^(?:《([^《》]+)》|『([^『』]+)』)$/;

/** Strips accidental matching outer CJK book quotes (`《...》` / `『...』`) around a single work title. */
export function stripOuterBookQuotes(raw?: string | null): string {
  let current = (raw ?? '').trim();
  for (let pass = 0; pass < 3; pass += 1) {
    const match = OUTER_BOOK_QUOTES_RE.exec(current);
    if (!match) break;
    const inner = (match[1] ?? match[2] ?? '').trim();
    if (!inner) break;
    current = inner;
  }
  return current;
}

export function normalizeWorkTitleText(raw?: string | null): string {
  const collapsed = (raw || '').replace(/\s+/g, ' ').trim();
  if (!collapsed) return '';
  const chars = Array.from(collapsed);
  return chars.length > WORK_TITLE_ALIAS_MAX_CHARS
    ? chars.slice(0, WORK_TITLE_ALIAS_MAX_CHARS).join('').trim()
    : collapsed;
}

/**
 * Conservatively strips unmistakable scraped catalog/site title suffixes
 * (e.g. `ErogameScape -エロゲー批評空間-`, `(Leaf) (2011-12-22)`, `- 豆瓣`, `| Bangumi 番组计划`, `on Steam`).
 */
export function cleanWorkAliasTitle(raw?: string | null): string {
  let current = normalizeWorkTitleText(stripOuterBookQuotes(raw));
  if (!current || PURE_SITE_TITLE_RE.test(current)) return '';

  let strippedEgs = false;
  for (let pass = 0; pass < 4; pass++) {
    const before = current;
    current = stripOuterBookQuotes(current);
    if (EROGAMESCAPE_SUFFIX_RE.test(current)) {
      current = current.replace(EROGAMESCAPE_SUFFIX_RE, '').trim();
      strippedEgs = true;
    }
    if (EROGAMESCAPE_JP_SUFFIX_RE.test(current)) {
      current = current.replace(EROGAMESCAPE_JP_SUFFIX_RE, '').trim();
      strippedEgs = true;
    }
    for (const pattern of DIRTY_SITE_SUFFIX_PATTERNS) {
      if (pattern.test(current)) {
        current = current.replace(pattern, '').trim();
      }
    }
    if (BRAND_ISO_DATE_SUFFIX_RE.test(current)) {
      current = current.replace(BRAND_ISO_DATE_SUFFIX_RE, '').trim();
    } else if (strippedEgs && ISO_DATE_PAREN_SUFFIX_RE.test(current)) {
      current = current.replace(ISO_DATE_PAREN_SUFFIX_RE, '').trim();
    }
    current = stripOuterBookQuotes(current);
    if (current === before) break;
  }

  current = normalizeWorkTitleText(stripOuterBookQuotes(current));
  if (!current || PURE_SITE_TITLE_RE.test(current)) return '';
  return current;
}

/**
 * Cross-locale deduplication key: trims, strips known dirty site suffixes,
 * normalizes full-width tilde (`～`/`〜`/`∼` -> `~`) & whitespace, and lowercases.
 */
export function normalizeAliasDedupKey(raw?: string | null): string {
  return cleanWorkAliasTitle(raw)
    .normalize('NFKC')
    .replace(/[\uFF5E\u301C\u223C]/g, '~')
    .replace(/\u3000/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export interface TitleScriptFeatures {
  hasKana: boolean;
  hasHangul: boolean;
  hasHan: boolean;
  hasSimplifiedOnlyHan: boolean;
  hasJapaneseOnlyHan: boolean;
  hasTraditionalOnlyHan: boolean;
}

export function inspectTitleScript(text: string): TitleScriptFeatures {
  const hasKana = KANA_RE.test(text);
  const hasHangul = HANGUL_RE.test(text);
  const hasHan = HAN_RE.test(text);
  return {
    hasKana,
    hasHangul,
    hasHan,
    hasSimplifiedOnlyHan: hasHan && SIMPLIFIED_ONLY_HAN_RE.test(text),
    hasJapaneseOnlyHan: hasHan && JAPANESE_ONLY_HAN_RE.test(text),
    hasTraditionalOnlyHan: hasHan && TRADITIONAL_ONLY_HAN_RE.test(text),
  };
}

export function aliasLocaleFitness(cleanedTitle: string, locale: string): number {
  const s = inspectTitleScript(cleanedTitle);
  if (s.hasKana) return locale === 'ja' ? 100 : 10;
  if (s.hasHangul) return locale === 'ko' ? 100 : 10;
  if (!s.hasHan) return locale === 'en' ? 100 : 10;

  if (s.hasSimplifiedOnlyHan && !s.hasJapaneseOnlyHan) {
    if (locale === 'zh-CN') return 100;
    if (locale === 'zh-TW') return 30;
    if (locale === 'ja') return 20;
    return 10;
  }
  if (s.hasJapaneseOnlyHan && !s.hasSimplifiedOnlyHan) {
    if (locale === 'ja') return 100;
    if (locale === 'zh-TW') return 40;
    if (locale === 'zh-CN') return 30;
    return 10;
  }
  if (s.hasTraditionalOnlyHan) {
    if (locale === 'zh-TW') return 90;
    if (locale === 'ja') return 80;
    if (locale === 'zh-CN') return 40;
    return 10;
  }
  // Shared CJK Han with no Kana, no JP-only Shinjitai, no Traditional-only Han (e.g. "白色相簿2")
  if (locale === 'zh-CN') return 90;
  if (locale === 'zh-TW') return 70;
  if (locale === 'ja') return 50;
  if (locale === 'ko') return 20;
  return 10;
}
