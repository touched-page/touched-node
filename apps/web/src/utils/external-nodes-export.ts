import {
  normalizeIsoTimestamp,
  TOUCHED_FOLLOWING_V1,
  xmlEscape,
  type FollowingJsonPayloadV1,
} from './touched-protocol.js';
import { sanitizeExternalHttpUrl, type StoredExternalNode } from './external-nodes.js';

export function mergeFollowingJsonWithExternalNodes(
  serverPayload: FollowingJsonPayloadV1,
  externalNodes: StoredExternalNode[],
): FollowingJsonPayloadV1 {
  const baseList = Array.isArray(serverPayload?.following) ? [...serverPayload.following] : [];
  const seen = new Set(
    baseList
      .flatMap(item => [
        String(item.touchedJsonUrl || '').trim().toLowerCase(),
        String(item.spaceUrl || '').trim().toLowerCase(),
      ])
      .filter(Boolean),
  );
  for (const node of externalNodes) {
    const jsonUrl = sanitizeExternalHttpUrl(node.url);
    const spaceUrl = sanitizeExternalHttpUrl(node.spaceUrl);
    const rssUrl = sanitizeExternalHttpUrl(node.rssUrl);
    if (!jsonUrl || !spaceUrl || !rssUrl) continue;
    if (seen.has(jsonUrl.toLowerCase()) || seen.has(spaceUrl.toLowerCase())) continue;
    seen.add(jsonUrl.toLowerCase());
    seen.add(spaceUrl.toLowerCase());
    baseList.push({
      handle: node.handle,
      displayName: node.displayName,
      spaceUrl,
      touchedJsonUrl: jsonUrl,
      rssUrl,
      followedAt: normalizeIsoTimestamp(node.addedAt),
    });
  }
  return {
    protocol: serverPayload?.protocol || TOUCHED_FOLLOWING_V1,
    generatedAt: serverPayload?.generatedAt || new Date().toISOString(),
    ownerHandle: serverPayload?.ownerHandle || '',
    following: baseList,
  };
}

export function mergeFollowingOpmlWithExternalNodes(
  serverOpmlXml: string,
  externalNodes: StoredExternalNode[],
): string {
  const existingXmlUrls = new Set<string>();
  const xmlUrlRe = /\bxmlUrl="([^"]+)"/g;
  let match: RegExpExecArray | null;
  while ((match = xmlUrlRe.exec(serverOpmlXml)) !== null) {
    existingXmlUrls.add(match[1].replace(/&amp;/g, '&').trim().toLowerCase());
  }
  const extraOutlines: string[] = [];
  for (const node of externalNodes) {
    const rssUrl = sanitizeExternalHttpUrl(node.rssUrl);
    const spaceUrl = sanitizeExternalHttpUrl(node.spaceUrl);
    if (!rssUrl || !spaceUrl || existingXmlUrls.has(rssUrl.toLowerCase())) continue;
    existingXmlUrls.add(rssUrl.toLowerCase());
    const label = node.displayName?.trim()
      ? `${node.displayName.trim()} (@${node.handle} · ${node.host})`
      : `@${node.handle} · ${node.host}`;
    extraOutlines.push(
      `    <outline text="${xmlEscape(label)}" title="${xmlEscape(label)}" type="rss" xmlUrl="${xmlEscape(rssUrl)}" htmlUrl="${xmlEscape(spaceUrl)}" />`,
    );
  }
  if (extraOutlines.length === 0) return serverOpmlXml;
  const closeIdx = serverOpmlXml.lastIndexOf('</body>');
  if (closeIdx === -1) return serverOpmlXml;
  const before = serverOpmlXml.slice(0, closeIdx).replace(/\s*$/, '');
  return `${before}\n${extraOutlines.join('\n')}\n  ${serverOpmlXml.slice(closeIdx)}`;
}
