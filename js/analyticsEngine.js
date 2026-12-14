import { classifyBloodPressure } from './bpClassifier.js';
import { parseRecordDateTime } from './recordUtils.js';

/**
 * Pure, read-only Blood Pressure Analytics Engine.
 * Never modifies, deletes, or overwrites any stored user records.
 */
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toDateObject(inputDate, inputTime) {
  const [y, m, d] = (inputDate || '').split('-').map(Number);
  const [hh, mm] = (inputTime || '12:00').split(':').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 12, Number.isFinite(mm) ? mm : 0, 0, 0);
}

export function normalizeRecords(records = []) {
  if (!Array.isArray(records)) return [];

  return records
    .map((record, originalIndex) => {
      const parsed = parseRecordDateTime(record);
      const dateObj = toDateObject(parsed.inputDate, parsed.inputTime);
      const sys = Number(record.sys) || 0;
      const dia = Number(record.dia) || 0;
      const pulse = Number(record.pulse) || 0;
      const status = classifyBloodPressure(sys, dia);

      return {
        originalIndex,
        sys,
        dia,
        pulse,
        note: String(record.note || '').trim(),
        displayDate: parsed.displayDate,
        displayTime: parsed.displayTime,
        dateKey: parsed.inputDate,
        monthKey: parsed.inputDate ? parsed.inputDate.slice(0, 7) : '',
        hour: dateObj.getHours(),
        timestamp: dateObj.getTime(),
        dateObj,
        status,
      };
    })
    .filter((item) => item.sys > 0 && item.dia > 0)
    .sort((a, b) => b.timestamp - a.timestamp);
}

export function filterByRange(items, rangeKey = '30d') {
  if (!items.length || rangeKey === 'all') return items;

  const daysMap = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '6m': 182,
    '1y': 365,
  };
  const days = daysMap[rangeKey];
  if (!days) return items;

  const cutoff = Date.now() - days * MS_PER_DAY;
  return items.filter((item) => item.timestamp >= cutoff);
}

function averageOf(items) {
  if (!items.length) return null;
  const sum = items.reduce(
    (acc, item) => {
      acc.sys += item.sys;
      acc.dia += item.dia;
      acc.pulse += item.pulse;
      return acc;
    },
    { sys: 0, dia: 0, pulse: 0 }
  );
  return {
    sys: Math.round(sum.sys / items.length),
    dia: Math.round(sum.dia / items.length),
    pulse: Math.round(sum.pulse / items.length),
    count: items.length,
  };
}

export function computeTrend(items) {
  if (items.length < 2) {
    return {
      direction: 'steady',
      percent: 0,
      label: 'Baseline Building',
      shortLabel: 'Steady',
      detail: 'Add at least 2 readings to measure BP trend.',
    };
  }

  // Split chronologically into recent half vs earlier half
  const mid = Math.ceil(items.length / 2);
  const recent = items.slice(0, mid);
  const previous = items.slice(mid);

  const recentAvg = averageOf(recent);
  const prevAvg = averageOf(previous);

  // Mean arterial pressure proxy for combined systolic + diastolic shift
  const recentMap = (recentAvg.sys + 2 * recentAvg.dia) / 3;
  const prevMap = (prevAvg.sys + 2 * prevAvg.dia) / 3;
  const pct = prevMap > 0 ? Math.round(((recentMap - prevMap) / prevMap) * 100) : 0;

  if (pct <= -2) {
    const absPct = Math.abs(pct);
    return {
      direction: 'improved',
      percent: absPct,
      label: `BP Improved ${absPct}%`,
      shortLabel: `⬇ ${absPct}%`,
      detail: `Average moved from ${prevAvg.sys}/${prevAvg.dia} to ${recentAvg.sys}/${recentAvg.dia} mmHg.`,
    };
  }

  if (pct >= 2) {
    return {
      direction: 'increased',
      percent: pct,
      label: `BP Increased ${pct}%`,
      shortLabel: `⬆ ${pct}%`,
      detail: `Average moved from ${prevAvg.sys}/${prevAvg.dia} to ${recentAvg.sys}/${recentAvg.dia} mmHg.`,
    };
  }

  return {
    direction: 'steady',
    percent: Math.abs(pct),
    label: 'BP Steady',
    shortLabel: '→ Steady',
    detail: `Consistent around ${recentAvg.sys}/${recentAvg.dia} mmHg.`,
  };
}

export function computeHealthScore(items) {
  if (!items.length) {
    return {
      score: 0,
      avgBp: '—',
      classification: { key: 'normal', label: 'No Data', badgeClass: 'badge-normal' },
      trend: computeTrend([]),
    };
  }

  const avg = averageOf(items);
  const classification = classifyBloodPressure(avg.sys, avg.dia);
  const trend = computeTrend(items);

  const weights = { normal: 100, elevated: 82, high: 58, critical: 25 };
  const rawScore =
    items.reduce((acc, item) => acc + (weights[item.status.key] ?? 70), 0) / items.length;
  const score = Math.max(10, Math.min(100, Math.round(rawScore)));

  return {
    score,
    avgBp: `${avg.sys} / ${avg.dia}`,
    avgSys: avg.sys,
    avgDia: avg.dia,
    avgPulse: avg.pulse,
    classification,
    trend,
  };
}

export function computeZoneDistribution(items) {
  const counts = { normal: 0, elevated: 0, high: 0, critical: 0 };
  for (const item of items) {
    if (counts[item.status.key] !== undefined) {
      counts[item.status.key] += 1;
    }
  }
  const total = items.length;

  const zones = [
    { key: 'normal', label: 'Normal', color: '#10B981', count: counts.normal },
    { key: 'elevated', label: 'Elevated', color: '#3B82F6', count: counts.elevated },
    { key: 'high', label: 'High', color: '#F59E0B', count: counts.high },
    { key: 'critical', label: 'Critical', color: '#EF4444', count: counts.critical },
  ].map((z) => ({
    ...z,
    percent: total > 0 ? Math.round((z.count / total) * 100) : 0,
  }));

  return { total, zones };
}

export function computeHeatmapData(items, weeks = 12) {
  const countsByDay = new Map();
  for (const item of items) {
    if (!item.dateKey) continue;
    countsByDay.set(item.dateKey, (countsByDay.get(item.dateKey) || 0) + 1);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Align grid end to Saturday of current week for clean GitHub-style columns
  const totalDays = weeks * 7;
  const start = new Date(today.getTime() - (totalDays - 1) * MS_PER_DAY);

  const cells = [];
  let activeDays = 0;

  for (let i = 0; i < totalDays; i++) {
    const dt = new Date(start.getTime() + i * MS_PER_DAY);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    const count = countsByDay.get(key) || 0;
    if (count > 0) activeDays += 1;

    const level = count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;
    const label = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    cells.push({ key, label, count, level, dayOfWeek: dt.getDay() });
  }

  return { cells, activeDays, totalDays };
}

function formatMonthLabel(monthKey) {
  if (!monthKey) return '—';
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

export function computeMonthlySummary(items) {
  if (!items.length) {
    return {
      avgSys: '—',
      avgDia: '—',
      avgPulse: '—',
      highest: '—',
      lowest: '—',
      recordedDays: 0,
      bestMonth: '—',
      currentTrend: 'No Data',
    };
  }

  const avg = averageOf(items);
  let highest = items[0];
  let lowest = items[0];
  const uniqueDays = new Set();
  const byMonth = new Map();

  for (const item of items) {
    if (item.sys > highest.sys || (item.sys === highest.sys && item.dia > highest.dia)) {
      highest = item;
    }
    if (item.sys < lowest.sys || (item.sys === lowest.sys && item.dia < lowest.dia)) {
      lowest = item;
    }
    if (item.dateKey) uniqueDays.add(item.dateKey);
    if (item.monthKey) {
      const list = byMonth.get(item.monthKey) || [];
      list.push(item);
      byMonth.set(item.monthKey, list);
    }
  }

  let bestMonthKey = '';
  let bestMonthScore = -1;
  for (const [mKey, list] of byMonth.entries()) {
    const score = computeHealthScore(list).score;
    if (score > bestMonthScore) {
      bestMonthScore = score;
      bestMonthKey = mKey;
    }
  }

  const trend = computeTrend(items);

  return {
    avgSys: `${avg.sys} mmHg`,
    avgDia: `${avg.dia} mmHg`,
    avgPulse: `${avg.pulse} bpm`,
    highest: `${highest.sys}/${highest.dia}`,
    lowest: `${lowest.sys}/${lowest.dia}`,
    recordedDays: uniqueDays.size,
    bestMonth: formatMonthLabel(bestMonthKey),
    currentTrend: trend.shortLabel,
  };
}

export function computeComparisons(items) {
  const now = Date.now();
  const thisWeek = items.filter((i) => i.timestamp >= now - 7 * MS_PER_DAY);
  const lastWeek = items.filter(
    (i) => i.timestamp < now - 7 * MS_PER_DAY && i.timestamp >= now - 14 * MS_PER_DAY
  );

  const thisMonth = items.filter((i) => i.timestamp >= now - 30 * MS_PER_DAY);
  const lastMonth = items.filter(
    (i) => i.timestamp < now - 30 * MS_PER_DAY && i.timestamp >= now - 60 * MS_PER_DAY
  );

  function buildPair(title, currentList, baseList, currentLabel, baseLabel) {
    const curr = averageOf(currentList);
    const base = averageOf(baseList);
    let deltaText = 'Not enough data';
    let direction = 'steady';

    if (curr && base) {
      const diffSys = curr.sys - base.sys;
      if (diffSys <= -2) {
        direction = 'improved';
        deltaText = `⬇ ${Math.abs(diffSys)} mmHg lower`;
      } else if (diffSys >= 2) {
        direction = 'increased';
        deltaText = `⬆ ${diffSys} mmHg higher`;
      } else {
        direction = 'steady';
        deltaText = '→ Nearly identical';
      }
    }

    return {
      title,
      currentLabel,
      baseLabel,
      currentAvg: curr,
      baseAvg: base,
      deltaText,
      direction,
    };
  }

  return [
    buildPair('This Week vs Last Week', thisWeek, lastWeek, 'This Week', 'Last Week'),
    buildPair('This Month vs Last Month', thisMonth, lastMonth, 'Last 30 Days', 'Prior 30 Days'),
    buildPair('Recent vs Overall Average', thisMonth, items, 'Last 30 Days', 'All Time'),
  ];
}

export function generateSmartInsights(items) {
  if (!items.length) {
    return [
      {
        icon: 'sparkles',
        tone: 'info',
        title: 'Start Building Insights',
        text: 'Log a few blood pressure readings across different times of day to unlock personalized health patterns.',
      },
    ];
  }

  const insights = [];

  // 1. Morning vs Evening pattern
  const morning = items.filter((i) => i.hour >= 5 && i.hour < 12);
  const evening = items.filter((i) => i.hour >= 17 && i.hour <= 23);
  if (morning.length > 0 && evening.length > 0) {
    const mAvg = averageOf(morning);
    const eAvg = averageOf(evening);
    if (eAvg.sys <= mAvg.sys - 3) {
      insights.push({
        icon: 'moon',
        tone: 'good',
        title: 'Evening Calm Pattern',
        text: `Your average BP is lower in the evening (${eAvg.sys}/${eAvg.dia}) compared to mornings (${mAvg.sys}/${mAvg.dia}).`,
      });
    } else if (mAvg.sys <= eAvg.sys - 3) {
      insights.push({
        icon: 'sun',
        tone: 'good',
        title: 'Morning Baseline Strength',
        text: `Your blood pressure is calmer in the morning (${mAvg.sys}/${mAvg.dia}) than in the evening (${eAvg.sys}/${eAvg.dia}).`,
      });
    }
  }

  // 2. Post-meal / lunch note pattern
  const mealItems = items.filter((i) => /lunch|dinner|meal|coffee|tea|food|after/i.test(i.note));
  const elevatedMeals = mealItems.filter((i) => i.status.key !== 'normal');
  if (mealItems.length >= 1 && elevatedMeals.length >= 1) {
    insights.push({
      icon: 'activity',
      tone: 'warn',
      title: 'Post-Meal Pattern',
      text: `${elevatedMeals.length} of ${mealItems.length} readings with meal/caffeine notes were above the normal range.`,
    });
  }

  // 3. 30-day trend insight
  const last30 = filterByRange(items, '30d');
  const trend30 = computeTrend(last30);
  if (trend30.direction === 'improved') {
    insights.push({
      icon: 'trendDown',
      tone: 'good',
      title: '30-Day Improvement',
      text: `Your blood pressure has improved by ${trend30.percent}% over the last 30 days. ${trend30.detail}`,
    });
  } else if (trend30.direction === 'increased') {
    insights.push({
      icon: 'trendUp',
      tone: 'warn',
      title: 'Recent Upward Shift',
      text: `Readings trended ${trend30.percent}% higher recently. ${trend30.detail}`,
    });
  } else {
    insights.push({
      icon: 'check',
      tone: 'good',
      title: 'Steady Consistency',
      text: `Your readings have stayed remarkably consistent around ${computeHealthScore(last30).avgBp} mmHg.`,
    });
  }

  // 4. Healthy zone share
  const dist = computeZoneDistribution(items);
  const normalZone = dist.zones.find((z) => z.key === 'normal');
  if (normalZone) {
    insights.push({
      icon: 'heart',
      tone: normalZone.percent >= 70 ? 'good' : 'info',
      title: 'Healthy Zone Share',
      text: `${normalZone.percent}% of your ${dist.total} recorded reading(s) fall within the Normal blood pressure range.`,
    });
  }

  return insights.slice(0, 4);
}
