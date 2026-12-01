import { escapeHtml } from '@touched/widgets';
import type { DemoArticle, DemoFootprint, DemoUserState } from '../data.js';
import { currentLocale, t } from '../i18n.js';
import { formatEditorialDate } from './format-editorial.js';

export interface HeatmapRecords {
  footprints?: DemoFootprint[];
  articles?: DemoArticle[];
  states?: DemoUserState[];
}

export interface HeatmapActivity {
  year: number;
  dayCounts: Map<string, number>;
  activeDays: number;
  totalContributions: number;
}

function normalizeYearDate(raw: string | undefined | null, yearPrefix: string): string {
  const iso = formatEditorialDate(raw).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !iso.startsWith(yearPrefix)) return '';
  return iso;
}

/**
 * Single source of truth for both the rendered heatmap grid and every active-day
 * summary label ("已活跃 N 天" / "共 N 个活跃记录日") on the profile page.
 */
export function computeHeatmapActivity(
  checkinDays: string[],
  records?: HeatmapRecords,
  year = 2026,
): HeatmapActivity {
  const yearPrefix = `${year}-`;
  const dayCounts = new Map<string, number>();

  const bump = (day: string, weight: number) => {
    if (!day) return;
    dayCounts.set(day, (dayCounts.get(day) || 0) + weight);
  };

  for (const rawDay of checkinDays) {
    bump(normalizeYearDate(rawDay, yearPrefix), 1);
  }
  for (const fp of records?.footprints || []) {
    bump(normalizeYearDate(fp.createdAt, yearPrefix), 1);
  }
  for (const art of records?.articles || []) {
    bump(normalizeYearDate(art.publishedAt, yearPrefix), 2);
  }
  for (const st of records?.states || []) {
    bump(normalizeYearDate(st.updatedAt, yearPrefix), 1);
  }

  let activeDays = 0;
  let totalContributions = 0;
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const daysInMonth = new Date(Date.UTC(year, mIdx + 1, 0)).getUTCDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const day = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const count = dayCounts.get(day) || 0;
      if (count > 0) {
        activeDays += 1;
        totalContributions += count;
      }
    }
  }

  return { year, dayCounts, activeDays, totalContributions };
}

export function renderCheckinCalendarHtml(
  checkinDays: string[],
  handle: string,
  records?: HeatmapRecords,
  year = 2026,
): string {
  const activity = computeHeatmapActivity(checkinDays, records, year);
  const { dayCounts, activeDays } = activity;
  const months = Array.from({ length: 12 }, (_, i) =>
    new Intl.DateTimeFormat(currentLocale(), { month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, i, 1))),
  );
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(currentLocale(), { weekday: 'narrow', timeZone: 'UTC' }).format(new Date(Date.UTC(year, 0, 5 + i))),
  );
  const startDow = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
  const monthLabelsSvg = months
    .map((label, mIdx) => {
      const dayOffset = Math.floor((Date.UTC(year, mIdx, 1) - Date.UTC(year, 0, 1)) / 86400000) + startDow;
      const wCol = Math.floor(dayOffset / 7);
      return `<text x="${28 + wCol * 14}" y="14" class="np-svg-month">${escapeHtml(label)}</text>`;
    })
    .join('');
  const weekdayLabelsSvg = weekdays
    .map((w, i) => `<text x="2" y="${24 + i * 14 + 9}" class="np-svg-weekday">${escapeHtml(w)}</text>`)
    .join('');
  const dayRects: string[] = [];
  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const daysInMonth = new Date(Date.UTC(year, mIdx + 1, 0)).getUTCDate();
    for (let d = 1; d <= daysInMonth; d++) {
      const day = `${year}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayOffset = Math.floor((Date.UTC(year, mIdx, d) - Date.UTC(year, 0, 1)) / 86400000) + startDow;
      const col = Math.floor(dayOffset / 7);
      const row = dayOffset % 7;
      const count = dayCounts.get(day) || 0;
      const levelClass = count <= 0 ? '' : `is-l${Math.min(4, count)}`;
      dayRects.push(`<rect x="${28 + col * 14}" y="${24 + row * 14}" width="11" height="11" rx="2.5" class="np-day-cell ${levelClass}"><title>${day} · ${count}</title></rect>`);
    }
  }
  return `
    <div class="np-calendar-card" data-handle="${escapeHtml(handle)}" data-heatmap-active-days="${activeDays}">
      <div class="np-calendar-head">
        <div>
          <h2 class="serif-heading" style="font-size:1.05rem;display:flex;align-items:center;gap:0.4rem;margin:0;">
            ${t('checkInCalendar')} · ${year}
          </h2>
          <span class="sr-only">${t('2026CheckInsAndReadingLogs')}</span>
        </div>
        <div class="np-calendar-head-actions">
          <span class="badge-mono badge-accent" data-heatmap-count-badge>${t('checkedInToday', { count: activeDays })}</span>
          <button type="button" class="tp-close-btn tp-ctrl-xs np-calendar-close-btn" data-heatmap-close-btn onclick="const d=this.closest('details');if(d){d.removeAttribute('open');const b=d.closest('[data-np-tab-panel=&quot;me&quot;]')?.querySelector('[data-checkin-badge]');if(b){b.setAttribute('aria-expanded','false');b.classList.remove('is-active');}}" aria-label="${t('common.close')}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
        </div>
      </div>

      <div class="np-months-grid" aria-label="${t('annualCheckins')}" style="margin:0.85rem 0 0.65rem;">
        <svg viewBox="0 0 780 124" style="width:100%;min-width:680px;min-height:112px;height:auto;display:block;" role="img" aria-label="${t('annualCheckins')}">
          ${monthLabelsSvg}
          ${weekdayLabelsSvg}
          ${dayRects.join('')}
        </svg>
      </div>

      <div style="display:flex;align-items:center;justify-content:flex-end;gap:0.35rem;font-size:0.74rem;color:var(--tp-ink-secondary);">
        <span>${t('notCheckedIn')}</span>
        <span class="np-day-cell" style="display:inline-block;"></span>
        <span class="np-day-cell is-l1" style="display:inline-block;"></span>
        <span class="np-day-cell is-l2" style="display:inline-block;"></span>
        <span class="np-day-cell is-l3" style="display:inline-block;"></span>
        <span class="np-day-cell is-l4" style="display:inline-block;"></span>
        <span>${t('checkedIn')}</span>
      </div>
    </div>
  `;
}
