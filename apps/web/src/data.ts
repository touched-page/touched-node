export * from './data/types.js';
import type { DemoComment as BaseComment, DemoFootprint as BaseFootprint, DemoArticle as BaseArticle } from './data/types.js';

export type DemoComment = Omit<BaseComment, 'authorHandle'> & { authorHandle?: string; replyTo?: string };
export type DemoFootprint = Omit<BaseFootprint, 'comments'> & { comments: DemoComment[] };
export type DemoArticle = Omit<BaseArticle, 'comments'> & { comments: DemoComment[] };
export * from './data/sources.js';
export { makeEditorialCoverDataUri } from './data/covers.js';
export { DEMO_WORKS, DISCOVER_IMPRESSIONS } from './data/works.js';
export { DEMO_STUDY_LIN } from './data/study-lin.js';
export { DEMO_OTHER_STUDIES } from './data/studies-extra.js';
