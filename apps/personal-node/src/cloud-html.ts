import type { Context } from 'hono';
import { getCookie } from 'hono/cookie';
import type { ThemePreference } from '@touched/web';

export type SupportedLocale = 'zh-CN' | 'zh-TW' | 'ja' | 'ko' | 'en';

const SUPPORTED_LOCALES: readonly SupportedLocale[] = ['zh-CN', 'zh-TW', 'ja', 'ko', 'en'];
const SUPPORTED_THEMES: readonly ThemePreference[] = ['system', 'dark', 'light'];

export function escapeHtml(raw: unknown): string {
  return String(raw ?? '').replace(/[&<>"']/g, ch =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] ?? ch),
  );
}

function parseAcceptLanguage(header?: string): SupportedLocale | undefined {
  if (!header) return undefined;
  const prefs = header
    .split(',')
    .map((entry, idx) => {
      const [rawTag, ...params] = entry.trim().split(';');
      const qRaw = params.find(p => /^\s*q\s*=/i.test(p))?.split('=')[1]?.trim();
      const q = qRaw === undefined ? 1 : /^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(qRaw) ? Number(qRaw) : 0;
      return { tag: rawTag.trim().toLowerCase().replace(/_/g, '-'), q, idx };
    })
    .filter(p => p.q > 0)
    .sort((a, b) => b.q - a.q || a.idx - b.idx);
  for (const { tag } of prefs) {
    if (/^zh-(tw|hk|mo|hant)(-|$)/.test(tag)) return 'zh-TW';
    if (/^zh(-|$)/.test(tag)) return 'zh-CN';
    if (/^ja(-|$)/.test(tag)) return 'ja';
    if (/^ko(-|$)/.test(tag)) return 'ko';
    if (/^en(-|$)/.test(tag)) return 'en';
  }
  return undefined;
}

export function resolveRequestLocale(c: Context): SupportedLocale {
  const q = c.req.query('hl');
  if (q && (SUPPORTED_LOCALES as readonly string[]).includes(q)) return q as SupportedLocale;
  const saved = getCookie(c, 'tp_hl');
  if (saved && (SUPPORTED_LOCALES as readonly string[]).includes(saved)) return saved as SupportedLocale;
  return parseAcceptLanguage(c.req.header('accept-language')) ?? 'zh-CN';
}

export function resolveRequestTheme(c: Context): ThemePreference {
  const q = c.req.query('theme');
  if (q && (SUPPORTED_THEMES as readonly string[]).includes(q)) return q as ThemePreference;
  const saved = getCookie(c, 'tp_theme');
  if (saved && (SUPPORTED_THEMES as readonly string[]).includes(saved)) return saved as ThemePreference;
  return 'dark';
}

export function formatCloudDateTime(iso?: string | null): string {
  if (!iso) return '';
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export function safeExternalHttpUrl(raw?: string | null): string | null {
  const trimmed = (raw ?? '').trim();
  if (!trimmed || trimmed.length > 2048 || /[\u0000-\u001F\u007F]/.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if ((parsed.protocol !== 'https:' && parsed.protocol !== 'http:') || parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch (error) {
    console.warn('[personal-node/cloud] Ignored malformed external URL:', error);
    return null;
  }
}

export function buildCloudTargetUrl(cloudBaseUrl: string, path: string): string {
  const safePath = path.startsWith('/') && !path.startsWith('//') ? path : `/${path.replace(/^\/+/, '')}`;
  const fallback = `https://touched.page${safePath}`;
  const safeBase = safeExternalHttpUrl(cloudBaseUrl);
  if (!safeBase) return fallback;
  const baseParsed = new URL(safeBase);
  const basePath = baseParsed.pathname.replace(/\/+$/, '');
  const target = safeExternalHttpUrl(`${baseParsed.origin}${basePath}${safePath}`);
  if (!target || new URL(target).origin !== baseParsed.origin) return fallback;
  return target;
}

function unwrapProxyPath(raw: string): string {
  const match = /^\/api\/(?:proxy\/image|image-proxy)\?url=([^&]+)/i.exec(raw);
  if (!match?.[1]) return raw;
  try { return decodeURIComponent(match[1]); }
  catch (error) { console.warn('[personal-node/cloud] Failed decoding proxied media URL:', error); return raw; }
}

export function resolveSafeCloudMediaUrl(rawUrl: string | null | undefined, cloudBaseUrl: string, isNsfw: boolean): string | null {
  const trimmed = (rawUrl ?? '').trim();
  if (!trimmed) return null;
  if (isNsfw) {
    const direct = unwrapProxyPath(trimmed);
    if (/^\/api\/(?:proxy\/image|image-proxy)/i.test(direct)) return null;
    const safeDirect = safeExternalHttpUrl(direct);
    if (!safeDirect) return null;
    const parsed = new URL(safeDirect);
    if (/^\/api\/(?:proxy\/image|image-proxy)\/?$/i.test(parsed.pathname)) {
      const nested = parsed.searchParams.get('url');
      return nested ? safeExternalHttpUrl(nested) : null;
    }
    return safeDirect;
  }
  if (/^https?:\/\//i.test(trimmed)) return safeExternalHttpUrl(trimmed);
  if (trimmed.startsWith('/')) return safeExternalHttpUrl(`${cloudBaseUrl.replace(/\/+$/, '')}${trimmed}`);
  return null;
}

export interface CloudCopy {
  pageTitle: string; heading: string; backToSpace: string;
  statusConnected: string; statusOffline: string;
  offlineLead: string; offlineSub: string; openDiscoverOffline: string; enterCloudDiscover: string;
  syncNowBtn: string; syncingBtn: string;
  cloudServerLabel: string; cloudAccountLabel: string; apiKeyMaskedLabel: string;
  lastSyncedLabel: string; neverSynced: string; syncedWorksLabel: string;
  configSectionTitle: string; cloudUrlFieldLabel: string; cloudUrlHint: string;
  cloudKeyFieldLabel: string; cloudKeyPlaceholderNew: string; cloudKeyPlaceholderSaved: string;
  cloudKeySettingsLink: string; cloudKeyHint: string;
  connectBtn: string; connectingBtn: string; disconnectBtn: string; disconnectingBtn: string;
  offlineGuaranteeLabel: string; offlineGuaranteeText: string;
  connectedToast: string; disconnectedToast: string; syncDoneToast: string;
  requestFailed: string; syncSummaryTpl: string;
  discoverTitle: string; discoverTabRecommended: string; discoverTabFollowing: string;
  filterAll: string; filterReviews: string; filterPosts: string; personalizationToggle: string;
  searchPlaceholder: string; searchEmpty: string; clearSearch: string;
  loadMore: string; loadingMore: string; retry: string; endFeed: string;
  emptyRecommended: string; emptyFollowing: string;
  cloudRailTitle: string; manageCloudLink: string; openCloudSite: string;
  cloudFeedErrorTitle: string; cloudFeedErrorAction: string;
  offlineGuideTitle: string; offlineGuideOwnerDesc: string; offlineGuideVisitorDesc: string;
  connectCloudCta: string; unlockOwnerCta: string; subscribeExtCta: string;
  extStreamEmptyTitle: string; extStreamEmptyDesc: string;
  reviewedVerb: string; ratedVerb: string; youAlsoRated: string;
  readOnCloud: string; viewWorkOnCloud: string; readingMinutes: string;
  batchToday: string; batchDay: string; today: string; yesterday: string;
  expandFull: string; collapse: string;
  directNodeSectionTitle: string; directNodeUrlLabel: string; directNodeUrlHint: string;
  directNodePublicToggle: string; directNodeSaveBtn: string; directNodeSavingBtn: string;
  directNodeSavedToast: string; directNodePublishedToast: string;
  visPublic: string; visPrivate: string;
}

const COPY_ZH_CN: CloudCopy = {
  pageTitle: '云端桥接', heading: '云端桥接', backToSpace: '返回个人空间',
  statusConnected: '已连接云端', statusOffline: '离线独立运行',
  offlineLead: '当前节点离线运行，作品、评价与随笔均保存在本地。',
  offlineSub: '绑定免费的 touched.page 云端账号后，即可同步数据并浏览跨媒介推荐流。',
  openDiscoverOffline: '前往发现页',
  enterCloudDiscover: '进入云端跨媒介推荐流',
  syncNowBtn: '立即同步', syncingBtn: '正在同步…',
  cloudServerLabel: '云端地址', cloudAccountLabel: '云端账号', apiKeyMaskedLabel: '已存密钥',
  lastSyncedLabel: '上次同步', neverSynced: '尚未同步', syncedWorksLabel: '已同步作品',
  configSectionTitle: '连接配置',
  cloudUrlFieldLabel: '云端地址',
  cloudUrlHint: '默认使用 https://touched.page，也可填写自建云端地址。',
  cloudKeyFieldLabel: 'API 密钥',
  cloudKeyPlaceholderNew: 'tp_live_...',
  cloudKeyPlaceholderSaved: '已保存，输入新密钥可替换',
  cloudKeySettingsLink: '云端「扩展与密钥」',
  cloudKeyHint: '前往{link}生成，仅保存在本节点。',
  connectBtn: '保存并连接', connectingBtn: '正在连接…',
  disconnectBtn: '断开云端连接', disconnectingBtn: '正在断开…',
  offlineGuaranteeLabel: '本地数据',
  offlineGuaranteeText: '断开仅清除已存密钥，本地作品库、随笔与主题列表保持不变。',
  connectedToast: '已连接到云端账号',
  disconnectedToast: '已断开云端连接',
  syncDoneToast: '同步完成',
  requestFailed: '操作失败，请稍后重试。',
  syncSummaryTpl: '同步完成，本地与云端已保持一致。',
  discoverTitle: '发现', discoverTabRecommended: '推荐', discoverTabFollowing: '关注',
  filterAll: '全部', filterReviews: '评价', filterPosts: '随笔', personalizationToggle: '个性化',
  searchPlaceholder: '搜索当前流中的作品、评价或作者…',
  searchEmpty: '当前筛选下没有匹配的动态。', clearSearch: '清除筛选',
  loadMore: '加载更多', loadingMore: '正在加载…', retry: '重试', endFeed: '已显示全部内容',
  emptyRecommended: '云端推荐流暂时没有更多内容。',
  emptyFollowing: '你还没有关注云端同好，或他们近期没有公开动态。',
  cloudRailTitle: '云端桥接', manageCloudLink: '管理同步', openCloudSite: '打开云端',
  cloudFeedErrorTitle: '暂时无法读取云端推荐流',
  cloudFeedErrorAction: '前往云端桥接检查配置',
  offlineGuideTitle: '连接云端，或直接订阅外部节点',
  offlineGuideOwnerDesc: '当前节点处于离线独立模式。你可以绑定免费的 touched.page 账号开启双向同步与跨媒介推荐流，也可以直接在下方浏览器中订阅任意公开的 touched.json 节点。',
  offlineGuideVisitorDesc: '当前节点处于独立模式。你可以直接在浏览器中订阅任意公开的 touched.json 节点；若你是节点主人，解锁后可查看个人云端推荐流。',
  connectCloudCta: '连接 touched.page 账号', unlockOwnerCta: '主人解锁', subscribeExtCta: '订阅外部 touched.json 节点',
  extStreamEmptyTitle: '在浏览器中订阅外部节点',
  extStreamEmptyDesc: '在右侧输入任意公开的 touched.json 链接（如 https://example.com/@user/touched.json），内容会直接由浏览器拉取并按时间汇总到这里，不经过服务器代理。',
  reviewedVerb: '评价了', ratedVerb: '评分了', youAlsoRated: '你也评了「{tier}」',
  readOnCloud: '在云端阅读全文', viewWorkOnCloud: '在云端查看作品', readingMinutes: '约 {min} 分钟阅读',
  batchToday: '今天更新了 {count} 部作品评分', batchDay: '{day} 更新了 {count} 部作品评分',
  today: '今天', yesterday: '昨天', expandFull: '展开全文', collapse: '收起',
  directNodeSectionTitle: '独立节点直连',
  directNodeUrlLabel: '独立节点地址（touched.json）',
  directNodeUrlHint: '填写本节点对外可访问的 touched.json 地址（需支持 HTTPS；本地调试支持 127.0.0.1）。',
  directNodePublicToggle: '允许关注我的同好直接从我的独立节点拉取动态',
  directNodeSaveBtn: '保存节点直连设置',
  directNodeSavingBtn: '正在保存…',
  directNodeSavedToast: '已保存独立节点设置',
  directNodePublishedToast: '已保存并同步独立节点地址到云端',
  visPublic: '已公开', visPrivate: '私密',
};

const COPY_ZH_TW: CloudCopy = {
  ...COPY_ZH_CN,
  pageTitle: '雲端橋接', heading: '雲端橋接', backToSpace: '返回個人空間',
  statusConnected: '已連接雲端', statusOffline: '離線獨立運作',
  offlineLead: '目前節點離線運作，作品、評價與隨筆皆保存在本地。',
  offlineSub: '綁定免費的 touched.page 雲端帳號後，即可同步資料並瀏覽跨媒介推薦流。',
  openDiscoverOffline: '前往發現頁',
  enterCloudDiscover: '進入雲端跨媒介推薦流',
  syncNowBtn: '立即同步', syncingBtn: '正在同步…',
  cloudServerLabel: '雲端位址', cloudAccountLabel: '雲端帳號', apiKeyMaskedLabel: '已存金鑰',
  lastSyncedLabel: '上次同步', neverSynced: '尚未同步', syncedWorksLabel: '已同步作品',
  configSectionTitle: '連接設定',
  cloudUrlFieldLabel: '雲端位址',
  cloudUrlHint: '預設使用 https://touched.page，也可填寫自建雲端位址。',
  cloudKeyFieldLabel: 'API 金鑰',
  cloudKeyPlaceholderSaved: '已儲存，輸入新金鑰可替換',
  cloudKeySettingsLink: '雲端「擴充與金鑰」',
  cloudKeyHint: '前往{link}建立，僅保存在本節點。',
  connectBtn: '儲存並連接', connectingBtn: '正在連接…',
  disconnectBtn: '斷開雲端連接', disconnectingBtn: '正在斷開…',
  offlineGuaranteeLabel: '本地資料',
  offlineGuaranteeText: '斷開僅清除已存金鑰，本地作品庫、隨筆與主題清單保持不變。',
  connectedToast: '已連接到雲端帳號',
  disconnectedToast: '已斷開雲端連接',
  syncDoneToast: '同步完成',
  requestFailed: '操作失敗，請稍後再試。',
  syncSummaryTpl: '同步完成，本地與雲端已保持一致。',
  discoverTitle: '發現', discoverTabRecommended: '推薦', discoverTabFollowing: '關注',
  filterAll: '全部', filterReviews: '評價', filterPosts: '隨筆', personalizationToggle: '個人化',
  searchPlaceholder: '搜尋目前串流中的作品、評價或作者…',
  searchEmpty: '目前篩選下沒有相符的動態。', clearSearch: '清除篩選',
  loadMore: '載入更多', loadingMore: '正在載入…', retry: '重試', endFeed: '已顯示全部內容',
  cloudRailTitle: '雲端橋接', manageCloudLink: '管理同步', openCloudSite: '開啟雲端',
  cloudFeedErrorTitle: '暫時無法讀取雲端推薦流',
  cloudFeedErrorAction: '前往雲端橋接檢查設定',
  offlineGuideTitle: '連接雲端，或直接訂閱外部節點',
  offlineGuideOwnerDesc: '目前節點處於離線獨立模式。你可以綁定免費的 touched.page 帳號開啟雙向同步與跨媒介推薦流，也可以直接在下方瀏覽器中訂閱任意公開的 touched.json 節點。',
  offlineGuideVisitorDesc: '目前節點處於獨立模式。你可以直接在瀏覽器中訂閱任意公開的 touched.json 節點；若你是節點主人，解鎖後可檢視個人雲端推薦流。',
  connectCloudCta: '連接 touched.page 帳號', unlockOwnerCta: '主人解鎖', subscribeExtCta: '訂閱外部 touched.json 節點',
  extStreamEmptyTitle: '在瀏覽器中訂閱外部節點',
  extStreamEmptyDesc: '在右側輸入任意公開的 touched.json 連結，內容會直接由瀏覽器拉取並依時間彙整到這裡。',
  reviewedVerb: '評價了', ratedVerb: '評分了', youAlsoRated: '你也評了「{tier}」',
  readOnCloud: '在雲端閱讀全文', viewWorkOnCloud: '在雲端查看作品', readingMinutes: '約 {min} 分鐘閱讀',
  expandFull: '展開全文', collapse: '收合',
  directNodeSectionTitle: '獨立節點直連',
  directNodeUrlLabel: '獨立節點網址（touched.json）',
  directNodeUrlHint: '填寫本節點對外可存取的 touched.json 網址（需支援 HTTPS；本機除錯支援 127.0.0.1）。',
  directNodePublicToggle: '允許關注我的同好直接從我的獨立節點拉取動態',
  directNodeSaveBtn: '儲存節點直連設定',
  directNodeSavingBtn: '正在儲存…',
  directNodeSavedToast: '已儲存獨立節點設定',
  directNodePublishedToast: '已儲存並同步獨立節點網址到雲端',
  visPublic: '已公開', visPrivate: '私密',
};

const COPY_EN: CloudCopy = {
  pageTitle: 'Cloud Bridge', heading: 'Cloud Bridge', backToSpace: 'Back to space',
  statusConnected: 'Connected', statusOffline: 'Offline standalone',
  offlineLead: 'This node runs offline. Your works, reviews, and posts stay stored locally.',
  offlineSub: 'Connect a free touched.page cloud account anytime for sync and cross-medium discovery.',
  openDiscoverOffline: 'Open Discover',
  enterCloudDiscover: 'Open Cloud Cross-Medium Feed',
  syncNowBtn: 'Sync Now', syncingBtn: 'Syncing…',
  cloudServerLabel: 'Cloud URL', cloudAccountLabel: 'Cloud account', apiKeyMaskedLabel: 'Stored key',
  lastSyncedLabel: 'Last synced', neverSynced: 'Not synced yet', syncedWorksLabel: 'Synced works',
  configSectionTitle: 'Connection',
  cloudUrlFieldLabel: 'Cloud URL',
  cloudUrlHint: 'Defaults to https://touched.page, or enter your own cloud address.',
  cloudKeyFieldLabel: 'API Key',
  cloudKeyPlaceholderNew: 'tp_live_...',
  cloudKeyPlaceholderSaved: 'Saved — enter a new key to replace',
  cloudKeySettingsLink: 'Cloud Extension & Keys',
  cloudKeyHint: 'Create a key in {link}. Stored on this node only.',
  connectBtn: 'Save & Connect', connectingBtn: 'Connecting…',
  disconnectBtn: 'Disconnect Cloud', disconnectingBtn: 'Disconnecting…',
  offlineGuaranteeLabel: 'Local data',
  offlineGuaranteeText: 'Disconnecting only removes the stored key. Your local library, posts, and lists stay untouched.',
  connectedToast: 'Connected to Cloud',
  disconnectedToast: 'Disconnected from Cloud',
  syncDoneToast: 'Sync complete',
  requestFailed: 'Request failed. Please try again.',
  syncSummaryTpl: 'Sync complete. Local and cloud data are up to date.',
  discoverTitle: 'Discover', discoverTabRecommended: 'For You', discoverTabFollowing: 'Following',
  filterAll: 'All', filterReviews: 'Reviews', filterPosts: 'Posts', personalizationToggle: 'Personalized',
  searchPlaceholder: 'Filter loaded works, reviews, or authors…',
  searchEmpty: 'No items match the current filter.', clearSearch: 'Reset filter',
  loadMore: 'Load more', loadingMore: 'Loading…', retry: 'Retry', endFeed: 'End of feed',
  emptyRecommended: 'No more items in your Cloud feed right now.',
  emptyFollowing: 'Follow reviewers on Cloud to build your Following stream.',
  cloudRailTitle: 'Cloud Bridge', manageCloudLink: 'Manage sync', openCloudSite: 'Open Cloud',
  cloudFeedErrorTitle: 'Could not reach Cloud Discover',
  cloudFeedErrorAction: 'Check Cloud Bridge settings',
  offlineGuideTitle: 'Connect Cloud or follow external nodes',
  offlineGuideOwnerDesc: 'This node is running offline. Connect a free touched.page account for cross-medium discovery, or subscribe to any public touched.json node directly in your browser.',
  offlineGuideVisitorDesc: 'This node is in standalone mode. Subscribe to any public touched.json node directly in your browser, or unlock as owner to view your Cloud feed.',
  connectCloudCta: 'Connect touched.page account', unlockOwnerCta: 'Unlock', subscribeExtCta: 'Subscribe to external touched.json',
  extStreamEmptyTitle: 'Browser-direct external nodes',
  extStreamEmptyDesc: 'Paste any public touched.json URL in the sidebar. Your browser fetches it directly via CORS with no server proxy.',
  reviewedVerb: 'reviewed', ratedVerb: 'rated', youAlsoRated: 'You rated {tier}',
  readOnCloud: 'Read on Cloud', viewWorkOnCloud: 'View on Cloud', readingMinutes: '{min} min read',
  batchToday: 'rated {count} works today', batchDay: 'rated {count} works on {day}',
  today: 'Today', yesterday: 'Yesterday', expandFull: 'Read more', collapse: 'Collapse',
  directNodeSectionTitle: 'Direct Node Pull',
  directNodeUrlLabel: 'Personal node URL (touched.json)',
  directNodeUrlHint: 'Public URL to this node’s touched.json (HTTPS required; http://127.0.0.1 allowed locally).',
  directNodePublicToggle: 'Allow followers to pull updates directly from my personal node',
  directNodeSaveBtn: 'Save & Publish Node URL',
  directNodeSavingBtn: 'Saving…',
  directNodeSavedToast: 'Personal node URL saved locally',
  directNodePublishedToast: 'Saved and synced personal node URL to Cloud',
  visPublic: 'Public', visPrivate: 'Private',
};

const COPY_JA: CloudCopy = {
  ...COPY_EN,
  pageTitle: 'クラウド連携', heading: 'クラウド連携', backToSpace: '個人スペースへ戻る',
  statusConnected: '接続済み', statusOffline: 'オフライン独立稼働',
  offlineLead: 'このノードはオフラインで動作しています。作品・レビュー・投稿はすべてローカルに保存されます。',
  offlineSub: '無料の touched.page クラウドアカウントを接続すると、同期とクロス媒体のおすすめを利用できます。',
  openDiscoverOffline: '発見ページを開く',
  enterCloudDiscover: 'クラウド推薦ストリームを開く',
  syncNowBtn: '今すぐ同期', syncingBtn: '同期中…',
  cloudServerLabel: 'クラウド URL', cloudAccountLabel: 'クラウドアカウント', apiKeyMaskedLabel: '保存済みキー',
  lastSyncedLabel: '最終同期', neverSynced: '未同期', syncedWorksLabel: '同期済み作品',
  configSectionTitle: '接続設定',
  cloudUrlFieldLabel: 'クラウド URL',
  cloudUrlHint: '既定は https://touched.page です。自前のクラウド URL も指定できます。',
  cloudKeyFieldLabel: 'API キー',
  cloudKeyPlaceholderSaved: '保存済み — 新しいキーを入力して置き換え',
  cloudKeySettingsLink: 'クラウドの拡張機能とキー',
  cloudKeyHint: '{link}で作成できます。このノード内にのみ保存されます。',
  connectBtn: '保存して接続', connectingBtn: '接続中…',
  disconnectBtn: 'クラウド接続を解除', disconnectingBtn: '解除中…',
  offlineGuaranteeLabel: 'ローカルデータ',
  offlineGuaranteeText: '解除しても保存済みのキーが削除されるだけで、ローカルのライブラリ・投稿・リストはそのまま残ります。',
  connectedToast: 'クラウドに接続しました',
  disconnectedToast: 'クラウド接続を解除しました',
  syncDoneToast: '同期完了',
  requestFailed: '操作に失敗しました。しばらくしてからもう一度お試しください。',
  syncSummaryTpl: '同期が完了しました。ローカルとクラウドは最新です。',
  discoverTitle: '発見', discoverTabRecommended: 'おすすめ', discoverTabFollowing: 'フォロー',
  filterAll: 'すべて', filterReviews: 'レビュー', filterPosts: '投稿', personalizationToggle: 'パーソナライズ',
  connectCloudCta: 'touched.page アカウントを接続', unlockOwnerCta: 'ロック解除', subscribeExtCta: '外部 touched.json を購読',
  directNodeSectionTitle: 'ノード直接接続',
  directNodeUrlLabel: '個人ノード URL（touched.json）',
  directNodeUrlHint: 'このノードの公開 touched.json URL（HTTPS 必須、ローカル検証は 127.0.0.1 可）。',
  directNodePublicToggle: 'フォロワーが個人ノードから直接更新を取得することを許可する',
  directNodeSaveBtn: '保存してクラウドへ反映',
  directNodeSavingBtn: '保存中…',
  directNodeSavedToast: '個人ノード設定を保存しました',
  directNodePublishedToast: '個人ノード URL を保存しクラウドへ同期しました',
  visPublic: '公開中', visPrivate: '非公開',
};

const COPY_KO: CloudCopy = {
  ...COPY_EN,
  pageTitle: '클라우드 브리지', heading: '클라우드 브리지', backToSpace: '개인 공간으로 돌아가기',
  statusConnected: '연결됨', statusOffline: '오프라인 독립 실행',
  offlineLead: '이 노드는 오프라인으로 동작합니다. 모든 작품·평가·포스트는 로컬에 저장됩니다.',
  offlineSub: '무료 touched.page 클라우드 계정을 연결하면 동기화와 크로스 미디어 추천을 이용할 수 있습니다.',
  openDiscoverOffline: '발견 페이지 열기',
  enterCloudDiscover: '클라우드 추천 피드 열기',
  syncNowBtn: '지금 동기화', syncingBtn: '동기화 중…',
  cloudServerLabel: '클라우드 URL', cloudAccountLabel: '클라우드 계정', apiKeyMaskedLabel: '저장된 키',
  lastSyncedLabel: '마지막 동기화', neverSynced: '동기화 전', syncedWorksLabel: '동기화된 작품',
  configSectionTitle: '연결 설정',
  cloudUrlFieldLabel: '클라우드 URL',
  cloudUrlHint: '기본값은 https://touched.page이며, 직접 운영하는 클라우드 주소도 입력할 수 있습니다.',
  cloudKeyFieldLabel: 'API 키',
  cloudKeyPlaceholderSaved: '저장됨 — 새 키를 입력해 교체',
  cloudKeySettingsLink: '클라우드 확장 및 키',
  cloudKeyHint: '{link}에서 생성할 수 있습니다. 이 노드에만 저장됩니다.',
  connectBtn: '저장 및 연결', connectingBtn: '연결 중…',
  disconnectBtn: '클라우드 연결 해제', disconnectingBtn: '연결 해제 중…',
  offlineGuaranteeLabel: '로컬 데이터',
  offlineGuaranteeText: '연결을 해제해도 저장된 키만 삭제되며, 로컬 라이브러리·포스트·목록은 그대로 유지됩니다.',
  connectedToast: '클라우드에 연결되었습니다',
  disconnectedToast: '클라우드 연결이 해제되었습니다',
  syncDoneToast: '동기화 완료',
  requestFailed: '요청에 실패했습니다. 잠시 후 다시 시도해 주세요.',
  syncSummaryTpl: '동기화가 완료되었습니다. 로컬과 클라우드가 최신 상태입니다.',
  discoverTitle: '발견', discoverTabRecommended: '추천', discoverTabFollowing: '팔로잉',
  filterAll: '전체', filterReviews: '평가', filterPosts: '포스트', personalizationToggle: '개인화',
  connectCloudCta: 'touched.page 계정 연결', unlockOwnerCta: '잠금 해제', subscribeExtCta: '외부 touched.json 구독',
  directNodeSectionTitle: '개인 노드 직접 연결',
  directNodeUrlLabel: '개인 노드 주소 (touched.json)',
  directNodeUrlHint: '이 노드의 공개 touched.json 주소를 입력하세요 (HTTPS 필수, 로컬 개발 시 127.0.0.1 허용).',
  directNodePublicToggle: '팔로워가 내 개인 노드에서 직접 소식을 가져오도록 허용',
  directNodeSaveBtn: '저장 및 클라우드 반영',
  directNodeSavingBtn: '저장 중…',
  directNodeSavedToast: '개인 노드 설정을 저장했습니다',
  directNodePublishedToast: '개인 노드 주소를 저장하고 클라우드에 동기화했습니다',
  visPublic: '공개됨', visPrivate: '비공개',
};

export function getCloudCopy(locale: SupportedLocale): CloudCopy {
  switch (locale) {
    case 'zh-TW':
      return COPY_ZH_TW;
    case 'en':
      return COPY_EN;
    case 'ja':
      return COPY_JA;
    case 'ko':
      return COPY_KO;
    default:
      return COPY_ZH_CN;
  }
}

export function formatTpl(tpl: string, vars: Record<string, string | number>): string {
  return tpl.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, key: string) =>
    Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : '',
  );
}
