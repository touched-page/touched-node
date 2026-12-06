import { renderPosterCanvasHelpersScript } from './poster-canvas-helpers.js';

export const POSTER_MOBILE_BREAKPOINT_PX = 768;

/**
 * Matches `/t/:topicId` Tier Wall responsive grid parity:
 * 3 columns on mobile (`<= 768px`) and 4 columns on desktop (`> 768px`).
 */
export function resolvePosterColumns(viewportWidth?: number): 3 | 4 {
  const vw = typeof viewportWidth === 'number' && Number.isFinite(viewportWidth) ? viewportWidth : 1024;
  return vw <= POSTER_MOBILE_BREAKPOINT_PX ? 3 : 4;
}

/**
 * Single-Canvas WYSIWYG Gallery Pill Tier Wall renderer for `/@:handle/poster`.
 * Renders at 1080px logical width @ 2x Retina DPI (2160px PNG) directly from
 * `#tp-poster-data` JSON and live CSS custom properties (`getComputedStyle`).
 */
export function renderPosterCanvasRendererScript(): string {
  return `${renderPosterCanvasHelpersScript()}
    const resolvePosterCols = (viewportWidth) => {
      const vw = typeof viewportWidth === 'number' && Number.isFinite(viewportWidth)
        ? viewportWidth
        : (typeof window !== 'undefined' && Number.isFinite(window.innerWidth) ? window.innerWidth : 1024);
      return vw <= ${POSTER_MOBILE_BREAKPOINT_PX} ? 3 : 4;
    };

    const computePosterLayout = (visibleRows, titleLineCount, cols) => {
      const COLS = cols === 3 || cols === 4 ? cols : resolvePosterCols();
      const isCompact = COLS === 3;
      const PAD_X = isCompact ? 44 : 56;
      const CONTENT_W = POSTER_LOGICAL_W - PAD_X * 2;
      const COL_GAP = isCompact ? 26 : 24;
      const CARD_W = (CONTENT_W - COL_GAP * (COLS - 1)) / COLS;
      const CARD_H = Math.round((CARD_W * 3) / 2);
      const CARD_RADIUS = isCompact ? 16 : 12;
      const TITLE_BLOCK_H = isCompact ? 94 : 82;
      const TITLE_FONT_SIZE = isCompact ? 31 : 28;
      const TITLE_LINE1_Y = isCompact ? 41 : 36;
      const TITLE_LINE2_Y = isCompact ? 79 : 70;
      const GRID_ROW_GAP = isCompact ? 26 : 22;
      const TIER_HEAD_H = isCompact ? 68 : 56;
      const TIER_HEAD_GAP = isCompact ? 24 : 22;
      const TIER_SECTION_GAP = isCompact ? 48 : 42;
      const HEADER_TITLE_SIZE = isCompact ? 50 : 44;
      const HEADER_TITLE_STEP = isCompact ? 60 : 54;
      const SUBTITLE_SIZE = isCompact ? 28 : 24;
      const PILL_H = isCompact ? 66 : 54;
      const PILL_FONT_SIZE = isCompact ? 36 : 31;
      const COUNT_FONT_SIZE = isCompact ? 32 : 27;
      const WATERMARK_SIZE = isCompact ? 25 : 22;
      const extraTitleH = Math.max(0, (titleLineCount || 1) - 1) * HEADER_TITLE_STEP;
      const HEADER_H = (isCompact ? 212 : 196) + extraTitleH;
      const FOOTER_H = isCompact ? 86 : 78;

      let cursorY = HEADER_H;
      const positionedRows = visibleRows.map((row, rIdx) => {
        const gridRows = Math.max(1, Math.ceil(row.items.length / COLS));
        const gridH = gridRows * (CARD_H + TITLE_BLOCK_H) + (gridRows - 1) * GRID_ROW_GAP;
        const sectionY = cursorY;
        cursorY += TIER_HEAD_H + TIER_HEAD_GAP + gridH + (rIdx < visibleRows.length - 1 ? TIER_SECTION_GAP : 34);
        return { ...row, y: sectionY, gridRows };
      });
      if (!positionedRows.length) {
        cursorY = HEADER_H + 220;
      }
      const logicalH = cursorY + FOOTER_H;
      return {
        PAD_X, CONTENT_W, COLS, COL_GAP, CARD_W, CARD_H, CARD_RADIUS,
        TITLE_BLOCK_H, TITLE_FONT_SIZE, TITLE_LINE1_Y, TITLE_LINE2_Y,
        GRID_ROW_GAP, TIER_HEAD_H, TIER_HEAD_GAP,
        HEADER_TITLE_SIZE, HEADER_TITLE_STEP, SUBTITLE_SIZE,
        PILL_H, PILL_FONT_SIZE, COUNT_FONT_SIZE, WATERMARK_SIZE,
        HEADER_H, FOOTER_H, extraTitleH, logicalH, positionedRows,
      };
    };

    const drawPosterToCanvas = (canvas, opts) => {
      const { title, subtitle, watermark, emptyLabel, visibleRows, activeTopic, nsfwMode, palette, coverMap, loading } = opts;
      const drawnNoteLines = {};
      const cols = opts.cols === 3 || opts.cols === 4 ? opts.cols : resolvePosterCols();
      const isCompact = cols === 3;
      const measureCtx = canvas.getContext('2d');
      if (!measureCtx) return false;
      measureCtx.font = '700 ' + (isCompact ? 50 : 44) + 'px ' + palette.fontSans;
      const headerTitleLines = wrapPosterLines(measureCtx, title || watermark, POSTER_LOGICAL_W - (isCompact ? 88 : 112), 2);
      const titleLines = headerTitleLines.length ? headerTitleLines : [watermark];

      const layout = computePosterLayout(visibleRows, titleLines.length, cols);
      const rawPixels = POSTER_LOGICAL_W * layout.logicalH;
      const dpr = rawPixels * 4 > POSTER_MAX_PIXELS
        ? Math.max(1, Math.min(2, Math.sqrt(POSTER_MAX_PIXELS / rawPixels)))
        : 2;

      canvas.width = Math.round(POSTER_LOGICAL_W * dpr);
      canvas.height = Math.round(layout.logicalH * dpr);
      if (typeof canvas.setAttribute === 'function') {
        canvas.setAttribute('data-poster-rendered-cols', String(layout.COLS));
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return false;
      if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Background surface matching Carbon Dark (#09090B) or Porcelain Light (#F4F5F8)
      ctx.fillStyle = palette.bg;
      ctx.fillRect(0, 0, POSTER_LOGICAL_W, layout.logicalH);
      if (palette.isLight) {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, layout.logicalH);
        bgGrad.addColorStop(0, '#FFFFFF');
        bgGrad.addColorStop(0.18, palette.bg);
        bgGrad.addColorStop(1, palette.bg);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, POSTER_LOGICAL_W, layout.logicalH);
      } else if (typeof ctx.createRadialGradient === 'function') {
        const glow = ctx.createRadialGradient(540, -60, 0, 540, -60, 580);
        glow.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
        glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, POSTER_LOGICAL_W, 560);
      }

      // Header (supports clean 1- or 2-line wrapped titles without silent clipping)
      ctx.textAlign = 'start';
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = palette.ink;
      ctx.font = '700 ' + layout.HEADER_TITLE_SIZE + 'px ' + palette.fontSans;
      titleLines.forEach((ln, idx) => {
        ctx.fillText(ln, layout.PAD_X, 96 + idx * layout.HEADER_TITLE_STEP);
      });

      const subY = (isCompact ? 148 : 138) + layout.extraTitleH;
      ctx.fillStyle = palette.inkSecondary;
      ctx.font = '500 ' + layout.SUBTITLE_SIZE + 'px ' + palette.fontSans;
      ctx.fillText(truncateSingleLine(ctx, subtitle, layout.CONTENT_W), layout.PAD_X, subY);

      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.PAD_X, (isCompact ? 182 : 168) + layout.extraTitleH);
      ctx.lineTo(POSTER_LOGICAL_W - layout.PAD_X, (isCompact ? 182 : 168) + layout.extraTitleH);
      ctx.stroke();

      let canBlur = false;
      if ('filter' in ctx) {
        ctx.filter = 'blur(18px)';
        canBlur = ctx.filter === 'blur(18px)';
        ctx.filter = 'none';
      }

      if (!layout.positionedRows.length) {
        ctx.fillStyle = palette.inkMuted;
        ctx.font = '500 22px ' + palette.fontSans;
        ctx.textAlign = 'center';
        ctx.fillText(emptyLabel || '', POSTER_LOGICAL_W / 2, layout.HEADER_H + 112);
        ctx.textAlign = 'start';
      }

      layout.positionedRows.forEach((row) => {
        const tierKey = row.tier;
        const solidColor = palette.tierSolid[tierKey] || palette.tierSolid[5];
        const softColor = palette.tierSoft[tierKey] || palette.tierSoft[5];
        const borderColor = palette.tierBorder[tierKey] || palette.tierBorder[5];
        const inkColor = palette.tierInk[tierKey] || palette.ink;
        const trimmedLabel = String(row.label || '').trim();
        const isSingleChar = /^[A-Za-z0-9]$/.test(trimmedLabel);

        // Bold Gallery Tier Pill (unmistakable section anchor on mobile & desktop)
        ctx.font = '800 ' + (isSingleChar ? layout.PILL_FONT_SIZE + 2 : layout.PILL_FONT_SIZE) + 'px ' + palette.fontSans;
        const textW = Math.ceil(ctx.measureText(trimmedLabel).width);
        const dotRadius = isCompact ? 7 : 5.5;
        const dotSpace = palette.isLight ? 0 : (isCompact ? 24 : 20);
        const pillH = layout.PILL_H;
        const pillRadius = isCompact ? 16 : 13;
        const pillPadX = isCompact ? 54 : 44;
        const pillW = Math.max(palette.isLight ? (isCompact ? 104 : 88) : (isCompact ? 124 : 104), textW + pillPadX + dotSpace);
        const pillX = layout.PAD_X;
        const pillY = row.y + 1;

        traceRoundedRect(ctx, pillX, pillY, pillW, pillH, pillRadius);
        if (palette.isLight) {
          ctx.fillStyle = solidColor;
          ctx.fill();
        } else {
          ctx.fillStyle = softColor;
          ctx.fill();
          ctx.strokeStyle = borderColor;
          ctx.lineWidth = isCompact ? 1.8 : 1.5;
          ctx.stroke();
          ctx.fillStyle = solidColor;
          ctx.beginPath();
          ctx.arc(pillX + (isCompact ? 26 : 21), pillY + pillH / 2, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = palette.isLight ? '#FFFFFF' : inkColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(trimmedLabel, pillX + (palette.isLight ? pillW / 2 : (pillW + dotSpace - 4) / 2), pillY + pillH / 2 + 1);
        ctx.textAlign = 'start';

        // High-contrast right-aligned count + connecting hairline
        const countStr = String(row.items.length);
        ctx.fillStyle = palette.inkSecondary;
        ctx.font = '700 ' + layout.COUNT_FONT_SIZE + 'px ' + palette.fontMono;
        const countW = Math.ceil(ctx.measureText(countStr).width);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(countStr, POSTER_LOGICAL_W - layout.PAD_X, pillY + pillH / 2 + 1);
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'start';

        const ruleStart = pillX + pillW + 18;
        const ruleEnd = POSTER_LOGICAL_W - layout.PAD_X - countW - 16;
        if (ruleEnd > ruleStart + 12) {
          ctx.strokeStyle = palette.border;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(ruleStart, pillY + pillH / 2);
          ctx.lineTo(ruleEnd, pillY + pillH / 2);
          ctx.stroke();
        }

        // Responsive 3-column (mobile) or 4-column (desktop) 2:3 poster grid
        const gridTop = row.y + layout.TIER_HEAD_H + layout.TIER_HEAD_GAP;
        row.items.forEach((item, colIdx) => {
          const cx = layout.PAD_X + (colIdx % layout.COLS) * (layout.CARD_W + layout.COL_GAP);
          const cy = gridTop + Math.floor(colIdx / layout.COLS) * (layout.CARD_H + layout.TITLE_BLOCK_H + layout.GRID_ROW_GAP);
          const coverState = coverMap.get(item.workId) || { status: 'none', img: null };
          const isBlurredNsfw = Boolean(item.isNsfw && nsfwMode === 'blur');

          ctx.save();
          ctx.shadowColor = palette.isLight ? 'rgba(15, 23, 42, 0.11)' : 'rgba(0, 0, 0, 0.42)';
          ctx.shadowBlur = palette.isLight ? 14 : 18;
          ctx.shadowOffsetY = palette.isLight ? 5 : 6;
          traceRoundedRect(ctx, cx, cy, layout.CARD_W, layout.CARD_H, layout.CARD_RADIUS);
          ctx.fillStyle = palette.bgInset;
          ctx.fill();
          ctx.restore();

          ctx.save();
          traceRoundedRect(ctx, cx, cy, layout.CARD_W, layout.CARD_H, layout.CARD_RADIUS);
          ctx.clip();
          ctx.fillStyle = palette.bgInset;
          ctx.fillRect(cx, cy, layout.CARD_W, layout.CARD_H);

          if (isBlurredNsfw) {
            drawNsfwFrostedCard(ctx, cx, cy, layout.CARD_W, layout.CARD_H, palette, coverState.img, canBlur);
          } else if (coverState.img) {
            drawCoverObjectFit(ctx, coverState.img, cx, cy, layout.CARD_W, layout.CARD_H, 1);
          } else if (loading && coverState.status === 'loading') {
            const skel = ctx.createLinearGradient(cx, cy, cx + layout.CARD_W, cy + layout.CARD_H);
            skel.addColorStop(0, palette.isLight ? '#EDF1F7' : '#1C1C23');
            skel.addColorStop(1, palette.isLight ? '#E2E8F0' : '#141419');
            ctx.fillStyle = skel;
            ctx.fillRect(cx, cy, layout.CARD_W, layout.CARD_H);
          } else {
            drawEditorialFallbackCard(ctx, cx, cy, layout.CARD_W, layout.CARD_H, item.cleanTitle, item.category, solidColor, palette);
          }
          const activeNote = String((activeTopic && item.topicNotes && item.topicNotes[activeTopic.id]) || item.summaryNote || '').trim();
          if (activeNote && !isBlurredNsfw) {
            const notePadX = isCompact ? 16 : 12;
            const notePadBottom = isCompact ? 16 : 14;
            const noteFontSize = isCompact ? 23 : 22;
            const noteLineH = isCompact ? 31 : 29;
            ctx.font = '600 ' + noteFontSize + 'px ' + palette.fontSans;
            const noteLines = wrapPosterLines(ctx, activeNote, layout.CARD_W - notePadX * 2, 3);
            if (noteLines.length > 0) {
              drawnNoteLines[item.workId] = noteLines;
              const textBlockH = (noteLines.length - 1) * noteLineH + noteFontSize;
              const fadeTopPad = isCompact ? 46 : 38;
              const scrimH = Math.min(Math.round(layout.CARD_H * 0.62), fadeTopPad + textBlockH + notePadBottom);
              const scrimY = cy + layout.CARD_H - scrimH;
              const scrimGrad = ctx.createLinearGradient(cx, scrimY, cx, cy + layout.CARD_H);
              scrimGrad.addColorStop(0, 'rgba(9, 9, 11, 0)');
              scrimGrad.addColorStop(0.14, 'rgba(9, 9, 11, 0.50)');
              scrimGrad.addColorStop(0.30, 'rgba(9, 9, 11, 0.85)');
              scrimGrad.addColorStop(0.54, 'rgba(9, 9, 11, 0.94)');
              scrimGrad.addColorStop(1, 'rgba(9, 9, 11, 0.985)');
              ctx.fillStyle = scrimGrad;
              ctx.fillRect(cx, scrimY, layout.CARD_W, scrimH);
              ctx.save();
              ctx.shadowColor = 'rgba(0, 0, 0, 0.72)';
              ctx.shadowBlur = 4;
              ctx.shadowOffsetY = 1;
              ctx.fillStyle = '#FFFFFF';
              ctx.textAlign = 'left';
              ctx.textBaseline = 'alphabetic';
              const firstLineY = cy + layout.CARD_H - notePadBottom - (noteLines.length - 1) * noteLineH;
              noteLines.forEach((ln, lnIdx) => {
                ctx.fillText(ln, cx + notePadX, firstLineY + lnIdx * noteLineH);
              });
              ctx.restore();
            }
          }
          ctx.restore();

          ctx.strokeStyle = palette.posterHairline;
          ctx.lineWidth = 1;
          traceRoundedRect(ctx, cx + 0.5, cy + 0.5, layout.CARD_W - 1, layout.CARD_H - 1, layout.CARD_RADIUS);
          ctx.stroke();

          ctx.fillStyle = palette.ink;
          ctx.font = '700 ' + layout.TITLE_FONT_SIZE + 'px ' + palette.fontSans;
          const cardTitleLines = wrapPosterLines(ctx, item.cleanTitle, layout.CARD_W - 4, 2);
          if (cardTitleLines[0]) ctx.fillText(cardTitleLines[0], cx + 2, cy + layout.CARD_H + layout.TITLE_LINE1_Y);
          if (cardTitleLines[1]) ctx.fillText(cardTitleLines[1], cx + 2, cy + layout.CARD_H + layout.TITLE_LINE2_Y);
        });
      });

      const footerY = layout.logicalH - layout.FOOTER_H;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(layout.PAD_X, footerY);
      ctx.lineTo(POSTER_LOGICAL_W - layout.PAD_X, footerY);
      ctx.stroke();

      ctx.fillStyle = palette.watermark;
      ctx.font = '500 ' + layout.WATERMARK_SIZE + 'px ' + palette.fontMono;
      ctx.textAlign = 'right';
      ctx.fillText(watermark, POSTER_LOGICAL_W - layout.PAD_X, footerY + 44);
      ctx.textAlign = 'start';
      canvas.__tpLastDrawnNoteLines = drawnNoteLines;
      if (typeof canvas.setAttribute === 'function') {
        canvas.setAttribute('data-poster-rendered-note-count', String(Object.keys(drawnNoteLines).length));
      }
      return true;
    };
`;
}
