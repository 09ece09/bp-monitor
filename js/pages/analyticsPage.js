import { initAuth, isSignedIn, signIn, signOut } from '../auth.js';
import { loadRecordsFromDrive, resetDriveState } from '../driveApi.js';
import {
  normalizeRecords,
  filterByRange,
  computeHealthScore,
  computeTrend,
  computeZoneDistribution,
  computeHeatmapData,
  computeMonthlySummary,
  computeComparisons,
  generateSmartInsights,
} from '../analyticsEngine.js';
import { renderHeader } from '../components/header.js';
import { renderAuthView, setAuthStatus } from '../components/authView.js';
import { renderBpLineChart } from '../components/analytics/bpLineChart.js';
import { renderZoneDonutChart } from '../components/analytics/zoneDonutChart.js';
import { renderWeeklyHeatmap } from '../components/analytics/weeklyHeatmap.js';
import {
  renderAnalyticsHero,
  renderTrendCard,
  renderMonthlySummary,
  renderSmartInsights,
  renderComparisons,
  renderAnalyticsTimeline,
} from '../components/analytics/analyticsSections.js';
import { startAutoRefresh } from '../autoRefresh.js';

/**
 * Read-only controller for analytics.html.
 * Only reads existing records from Google Drive — never modifies or deletes data.
 */
const state = {
  normalized: [],
  activeRange: '30d',
};

const elements = {
  header: document.getElementById('app-header'),
  statusEl: document.getElementById('analytics-status'),
  authSection: document.getElementById('analytics-auth-section'),
  dashboard: document.getElementById('analytics-dashboard'),
  heroSection: document.getElementById('analytics-hero-section'),
  chartSection: document.getElementById('analytics-chart-section'),
  trendSection: document.getElementById('analytics-trend-section'),
  donutSection: document.getElementById('analytics-donut-section'),
  heatmapSection: document.getElementById('analytics-heatmap-section'),
  summarySection: document.getElementById('analytics-summary-section'),
  insightsSection: document.getElementById('analytics-insights-section'),
  comparisonSection: document.getElementById('analytics-comparison-section'),
  timelineSection: document.getElementById('analytics-timeline-section'),
};

function setStatus(message = '', type = 'info') {
  if (!message) {
    elements.statusEl.classList.add('hidden');
    elements.statusEl.textContent = '';
    return;
  }
  elements.statusEl.textContent = message;
  elements.statusEl.className = `status-message ${type}`;
}

function renderChartOnly() {
  const filtered = filterByRange(state.normalized, state.activeRange);
  renderBpLineChart(elements.chartSection, filtered, {
    activeRange: state.activeRange,
    onRangeChange: (newRange) => {
      state.activeRange = newRange;
      renderChartOnly();
    },
  });
}

function renderDashboard() {
  const items = state.normalized;

  renderAnalyticsHero(elements.heroSection, computeHealthScore(items));
  renderChartOnly();
  renderTrendCard(elements.trendSection, computeTrend(items));
  renderZoneDonutChart(elements.donutSection, computeZoneDistribution(items));
  renderWeeklyHeatmap(elements.heatmapSection, computeHeatmapData(items, 12));
  renderMonthlySummary(elements.summarySection, computeMonthlySummary(items));
  renderSmartInsights(elements.insightsSection, generateSmartInsights(items));
  renderComparisons(elements.comparisonSection, computeComparisons(items));
  renderAnalyticsTimeline(elements.timelineSection, items);
}

function renderShell() {
  const signedIn = isSignedIn();

  renderHeader(elements.header, {
    activePage: 'analytics',
    isSignedIn: signedIn,
    loginHref: './login.html?next=analytics.html',
    onSignOut: handleSignOut,
  });

  if (!signedIn) {
    elements.dashboard.classList.add('hidden');
    elements.authSection.classList.remove('hidden');
    renderAuthView(elements.authSection, {
      title: 'Health Analytics',
      description: 'Tap the account icon below to view your blood pressure analytics.',
      onSignIn: () => {
        setAuthStatus(elements.authSection, 'Connecting account...', 'info');
        signIn();
      },
      showBackHome: true,
    });
    return;
  }

  elements.authSection.classList.add('hidden');
  elements.dashboard.classList.remove('hidden');
  renderDashboard();
}

async function loadAnalyticsData() {
  if (!isSignedIn()) return;

  setStatus('Loading health analytics...', 'info');
  try {
    const rawRecords = await loadRecordsFromDrive();
    state.normalized = normalizeRecords(rawRecords);
    // Default to All Time if user has records older than 30 days and none in last 30 days
    if (
      state.normalized.length > 0 &&
      filterByRange(state.normalized, state.activeRange).length === 0
    ) {
      state.activeRange = 'all';
    }
    setStatus('');
    renderDashboard();
  } catch (err) {
    console.error(err);
    setStatus(`Could not load analytics: ${err.message}`, 'error');
  }
}

function handleSignOut() {
  signOut();
  resetDriveState();
  state.normalized = [];
  setStatus('You have been signed out.', 'info');
  renderShell();
}

async function bootstrap() {
  startAutoRefresh();
  renderShell();

  await initAuth({
    onSuccess: async () => {
      renderShell();
      await loadAnalyticsData();
    },
    onError: (message) => {
      setAuthStatus(elements.authSection, message, 'error');
    },
  });

  if (isSignedIn()) {
    await loadAnalyticsData();
  }
}

bootstrap();
