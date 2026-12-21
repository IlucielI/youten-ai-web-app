'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  RefreshCw,
  Cpu,
  Clock,
  Activity,
  Layers,
  BarChart3,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Calendar,
  DollarSign,
} from 'lucide-react';
import { Button } from '@/components/atoms/button';
import { Badge } from '@/components/atoms/badge';
import { Skeleton } from '@/components/atoms/skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/atoms/table';
import { useAIUsage, UsageDatePreset } from '@/hooks/use-ai-usage';
import { useTranslation } from '@/locales';
import { AIUsageDailyTrendDTO } from '@/server/dtos';

const SERVICE_FILTER_OPTIONS = ['STT', 'SUMMARIZATION', 'CHAT', 'EMBEDDING'] as const;

export type UsageCurrency = 'USD' | 'IDR';

export function formatNumber(value: number): string {
  return value.toLocaleString();
}

export function formatUSD(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  if (safe === 0) return '$0.00';
  const abs = Math.abs(safe);
  const decimals = abs >= 1 ? 2 : abs >= 0.01 ? 3 : 4;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatIDR(value: number): string {
  const safe = Number.isFinite(value) ? Math.round(value) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

export function formatCost(
  usd: number | undefined,
  idr: number | undefined,
  currency: UsageCurrency
): string {
  return currency === 'IDR' ? formatIDR(idr ?? 0) : formatUSD(usd ?? 0);
}

export function formatAudioDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  if (total === 0) return '0s';
  const hours = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  return `${secs}s`;
}

function formatShortDate(dateStr: string, locale: string): string {
  const parsed = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function formatDateTime(isoStr: string, locale: string): string {
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  return parsed.toLocaleString(locale === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getServiceBadgeVariant(serviceType: string): 'default' | 'secondary' | 'outline' {
  switch (serviceType.toUpperCase()) {
    case 'STT':
      return 'secondary';
    case 'SUMMARIZATION':
      return 'default';
    default:
      return 'outline';
  }
}

interface DailyTrendChartProps {
  items: AIUsageDailyTrendDTO[];
  locale: string;
  title: string;
  subtitle: string;
  emptyLabel: string;
  promptLabel: string;
  completionLabel: string;
}

const DailyTrendChart: React.FC<DailyTrendChartProps> = ({
  items,
  locale,
  title,
  subtitle,
  emptyLabel,
  promptLabel,
  completionLabel,
}) => {
  const maxTokens = useMemo(
    () => Math.max(1, ...items.map((item) => item.total_tokens)),
    [items]
  );

  const chartHeight = 200;
  const topPad = 16;
  const bottomPad = 28;
  const plotHeight = chartHeight - topPad - bottomPad;
  const barSlotWidth = items.length > 0 ? Math.max(32, Math.floor(640 / items.length)) : 48;
  const svgWidth = Math.max(320, items.length * barSlotWidth + 48);
  const barWidth = Math.min(28, Math.max(12, barSlotWidth - 14));

  return (
    <section
      data-testid="usage-trend-chart"
      className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <span>{title}</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-primary inline-block" aria-hidden="true" />
            {promptLabel}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" aria-hidden="true" />
            {completionLabel}
          </span>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-12 text-center text-sm text-muted-foreground">{emptyLabel}</div>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            role="img"
            aria-label={title}
            viewBox={`0 0 ${svgWidth} ${chartHeight}`}
            className="w-full h-52 min-w-[320px]"
          >
            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((ratio) => {
              const y = topPad + plotHeight * (1 - ratio);
              const labelVal = Math.round(maxTokens * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={40}
                    x2={svgWidth - 8}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.1}
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={34}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fill="currentColor"
                    opacity={0.55}
                  >
                    {labelVal >= 1000 ? `${(labelVal / 1000).toFixed(1)}k` : labelVal}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {items.map((item, idx) => {
              const xCenter = 48 + idx * barSlotWidth + barSlotWidth / 2;
              const x = xCenter - barWidth / 2;
              const totalH = (item.total_tokens / maxTokens) * plotHeight;
              const promptH =
                item.total_tokens > 0
                  ? (item.prompt_tokens / item.total_tokens) * totalH
                  : 0;
              const completionH = Math.max(0, totalH - promptH);
              const baseLineY = topPad + plotHeight;
              const showLabel = items.length <= 10 || idx % Math.ceil(items.length / 8) === 0;

              return (
                <g key={item.date}>
                  <title>
                    {`${item.date}: ${formatNumber(item.total_tokens)} tokens (${promptLabel}: ${formatNumber(item.prompt_tokens)}, ${completionLabel}: ${formatNumber(item.completion_tokens)})`}
                  </title>
                  {promptH > 0 && (
                    <rect
                      x={x}
                      y={baseLineY - promptH}
                      width={barWidth}
                      height={promptH}
                      rx={completionH > 0 ? 0 : 4}
                      className="fill-primary transition-opacity hover:opacity-80"
                    />
                  )}
                  {completionH > 0 && (
                    <rect
                      x={x}
                      y={baseLineY - promptH - completionH}
                      width={barWidth}
                      height={completionH}
                      rx={4}
                      className="fill-emerald-500 transition-opacity hover:opacity-80"
                    />
                  )}
                  {item.total_tokens === 0 && (
                    <rect
                      x={x}
                      y={baseLineY - 2}
                      width={barWidth}
                      height={2}
                      rx={1}
                      fill="currentColor"
                      opacity={0.15}
                    />
                  )}
                  {showLabel && (
                    <text
                      x={xCenter}
                      y={chartHeight - 8}
                      textAnchor="middle"
                      fontSize={10}
                      fill="currentColor"
                      opacity={0.65}
                    >
                      {formatShortDate(item.date, locale)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
};

function getFallbackCustomRange(): { startDate: string; endDate: string } {
  const end = new Date();
  const start = new Date(end.getTime() - 29 * 86400000);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
}

export const UsageDashboard: React.FC = () => {
  const { t, locale } = useTranslation();
  const [currency, setCurrency] = useState<UsageCurrency>('USD');
  const {
    data,
    loading,
    error,
    datePreset,
    startDate,
    endDate,
    serviceType,
    page,
    activeWorkspace,
    setPage,
    selectPreset,
    updateCustomRange,
    updateServiceType,
    refresh,
  } = useAIUsage();

  const [draftStartDate, setDraftStartDate] = useState<string>(startDate);
  const [draftEndDate, setDraftEndDate] = useState<string>(endDate);

  const isMissingDates = !draftStartDate || !draftEndDate;
  const isInvalidRange = Boolean(draftStartDate && draftEndDate && draftStartDate > draftEndDate);

  const handleSelectPreset = (preset: UsageDatePreset) => {
    if (preset === 'custom') {
      if (startDate && endDate) {
        setDraftStartDate(startDate);
        setDraftEndDate(endDate);
      } else {
        const fallback = getFallbackCustomRange();
        setDraftStartDate(fallback.startDate);
        setDraftEndDate(fallback.endDate);
      }
    }
    selectPreset(preset);
  };

  const handleApplyCustomRange = () => {
    if (isMissingDates || isInvalidRange) {
      return;
    }
    updateCustomRange(draftStartDate, draftEndDate);
  };

  const summary = data?.summary ?? {
    total_prompt_tokens: 0,
    total_completion_tokens: 0,
    total_tokens: 0,
    total_audio_seconds: 0,
    total_requests: 0,
    estimated_cost_usd: 0,
    estimated_cost_idr: 0,
  };

  const promptPct =
    summary.total_tokens > 0
      ? Math.round((summary.total_prompt_tokens / summary.total_tokens) * 100)
      : 50;
  const completionPct = summary.total_tokens > 0 ? 100 - promptPct : 50;

  const presets: { key: UsageDatePreset; label: string }[] = [
    { key: '7d', label: t('usage.filters.preset7d') },
    { key: '30d', label: t('usage.filters.preset30d') },
    { key: 'all', label: t('usage.filters.allTime') },
    { key: 'custom', label: t('usage.filters.presetCustom') },
  ];

  const pagination = data?.pagination ?? {
    page,
    limit: 10,
    total_items: 0,
    total_pages: 1,
  };

  return (
    <div data-testid="usage-dashboard" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/dashboard"
            data-testid="back-to-dashboard-link"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('usage.backToDashboard')}</span>
          </Link>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground tracking-tight">
              {t('usage.title')}
            </h1>
            {activeWorkspace?.name && (
              <Badge variant="secondary" className="text-xs font-semibold">
                {activeWorkspace.name}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">{t('usage.subtitle')}</p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={refresh}
          disabled={loading}
          data-testid="usage-refresh-btn"
          className="rounded-xl gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{t('usage.refresh')}</span>
        </Button>
      </div>

      {/* Filters Toolbar */}
      <section className="bg-card text-card-foreground rounded-2xl border border-border p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center bg-muted p-1 rounded-xl border border-border">
            {presets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                aria-pressed={datePreset === preset.key}
                data-testid={`preset-${preset.key}-btn`}
                onClick={() => handleSelectPreset(preset.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  datePreset === preset.key
                    ? 'bg-background text-primary shadow-xs'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {datePreset === 'custom' && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <input
                    type="date"
                    aria-label={t('usage.filters.startDate')}
                    data-testid="custom-start-date"
                    value={draftStartDate}
                    onChange={(e) => setDraftStartDate(e.target.value)}
                    className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                  />
                </div>
                <span className="text-xs text-muted-foreground">-</span>
                <input
                  type="date"
                  aria-label={t('usage.filters.endDate')}
                  data-testid="custom-end-date"
                  value={draftEndDate}
                  onChange={(e) => setDraftEndDate(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-background border border-border rounded-xl text-foreground"
                />
                <Button
                  type="button"
                  size="sm"
                  data-testid="custom-apply-btn"
                  disabled={isMissingDates || isInvalidRange}
                  onClick={handleApplyCustomRange}
                  className="rounded-xl text-xs cursor-pointer"
                >
                  {t('usage.filters.apply')}
                </Button>
              </div>
              {isInvalidRange && (
                <p
                  data-testid="custom-date-error"
                  role="alert"
                  className="text-xs text-destructive font-medium"
                >
                  {t('usage.filters.invalidRange')}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {t('usage.filters.currencyLabel')}:
            </span>
            <div
              data-testid="currency-toggle"
              className="inline-flex items-center bg-muted p-1 rounded-xl border border-border"
            >
              {(['USD', 'IDR'] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  aria-pressed={currency === curr}
                  data-testid={`currency-${curr.toLowerCase()}-btn`}
                  onClick={() => setCurrency(curr)}
                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    currency === curr
                      ? 'bg-background text-primary shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {curr}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="usage-service-filter" className="text-xs font-medium text-muted-foreground">
              {t('usage.filters.serviceLabel')}:
            </label>
            <select
              id="usage-service-filter"
              data-testid="service-type-select"
              value={serviceType}
              onChange={(e) => updateServiceType(e.target.value)}
              className="h-9 px-3 text-xs font-medium bg-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">{t('usage.filters.allServices')}</option>
              {SERVICE_FILTER_OPTIONS.map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Inline Error Banner on Refetch Failure */}
      {error && data && (
        <div
          data-testid="usage-inline-error"
          role="alert"
          className="bg-destructive/5 border border-destructive/20 rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs text-destructive font-medium">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh} className="shrink-0">
            {t('usage.error.retry')}
          </Button>
        </div>
      )}

      {/* Error State */}
      {error && !data && (
        <div
          data-testid="usage-error-state"
          className="bg-destructive/5 border border-destructive/20 rounded-2xl p-6 text-center space-y-3"
        >
          <AlertTriangle className="w-8 h-8 text-destructive mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-bold text-foreground">{t('usage.error.title')}</h2>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={refresh}>
            {t('usage.error.retry')}
          </Button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data ? (
        <div data-testid="usage-loading-skeleton" className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-56 rounded-2xl" />
        </div>
      ) : (
        <>
          {/* KPI Summary Cards */}
          <section
            data-testid="usage-kpi-cards"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4"
          >
            {/* Total Tokens */}
            <div className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('usage.kpi.totalTokens')}
                </span>
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <Cpu className="w-4 h-4" />
                </div>
              </div>
              <p data-testid="kpi-total-tokens" className="text-2xl font-extrabold tracking-tight">
                {formatNumber(summary.total_tokens)}
              </p>
            </div>

            {/* Prompt vs Completion Tokens */}
            <div className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('usage.kpi.promptVsCompletion')}
                </span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Layers className="w-4 h-4" />
                </div>
              </div>
              <p data-testid="kpi-prompt-completion" className="text-sm font-bold">
                <span className="text-primary">{formatNumber(summary.total_prompt_tokens)}</span>
                <span className="text-muted-foreground mx-1.5">/</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  {formatNumber(summary.total_completion_tokens)}
                </span>
              </p>
              <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden flex">
                <div
                  className="bg-primary h-full"
                  style={{ width: `${promptPct}%` }}
                  aria-label={`${t('usage.kpi.promptLabel')}: ${promptPct}%`}
                />
                <div
                  className="bg-emerald-500 h-full"
                  style={{ width: `${completionPct}%` }}
                  aria-label={`${t('usage.kpi.completionLabel')}: ${completionPct}%`}
                />
              </div>
            </div>

            {/* Audio Duration */}
            <div className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('usage.kpi.audioDuration')}
                </span>
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p data-testid="kpi-audio-duration" className="text-2xl font-extrabold tracking-tight">
                {formatAudioDuration(summary.total_audio_seconds)}
              </p>
            </div>

            {/* Total Requests */}
            <div className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('usage.kpi.totalRequests')}
                </span>
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
                  <Activity className="w-4 h-4" />
                </div>
              </div>
              <p data-testid="kpi-total-requests" className="text-2xl font-extrabold tracking-tight">
                {formatNumber(summary.total_requests)}
              </p>
            </div>

            {/* Estimated Cost */}
            <div
              data-testid="kpi-estimated-cost"
              className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  {t('usage.kpi.estimatedCost')}
                </span>
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p
                data-testid="kpi-estimated-cost-primary"
                className="text-2xl font-extrabold tracking-tight tabular-nums"
              >
                {formatCost(summary.estimated_cost_usd, summary.estimated_cost_idr, currency)}
              </p>
              <p
                data-testid="kpi-estimated-cost-equivalent"
                className="text-xs font-medium text-muted-foreground tabular-nums"
              >
                ≈{' '}
                {formatCost(
                  summary.estimated_cost_usd,
                  summary.estimated_cost_idr,
                  currency === 'USD' ? 'IDR' : 'USD'
                )}
              </p>
              <p className="text-[11px] text-muted-foreground/80 leading-tight">
                {t('usage.kpi.estimateNote')}
              </p>
            </div>
          </section>

          {/* Daily Trend Chart */}
          <DailyTrendChart
            items={data?.daily_trend ?? []}
            locale={locale}
            title={t('usage.trend.title')}
            subtitle={t('usage.trend.subtitle')}
            emptyLabel={t('usage.trend.empty')}
            promptLabel={t('usage.kpi.promptLabel')}
            completionLabel={t('usage.kpi.completionLabel')}
          />

          {/* Breakdown by Service & Model */}
          <section
            data-testid="usage-breakdown-section"
            className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-foreground">{t('usage.breakdown.title')}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{t('usage.breakdown.subtitle')}</p>
            </div>

            {(data?.breakdown ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                {t('usage.breakdown.empty')}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('usage.breakdown.service')}</TableHead>
                      <TableHead>{t('usage.breakdown.model')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.promptTokens')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.completionTokens')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.totalTokens')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.audioDuration')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.requests')}</TableHead>
                      <TableHead className="text-right">{t('usage.breakdown.estCost')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(data?.breakdown ?? []).map((row) => (
                      <TableRow key={`${row.service_type}-${row.model_name}`}>
                        <TableCell>
                          <Badge variant={getServiceBadgeVariant(row.service_type)}>
                            {row.service_type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs">{row.model_name}</TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.prompt_tokens)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.completion_tokens)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatNumber(row.total_tokens)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatAudioDuration(row.audio_seconds)}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {formatNumber(row.requests)}
                        </TableCell>
                        <TableCell className="text-right font-semibold tabular-nums">
                          {formatCost(row.estimated_cost_usd, row.estimated_cost_idr, currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </section>

          {/* Activity Log Table */}
          <section
            data-testid="usage-activity-section"
            className="bg-card text-card-foreground rounded-2xl border border-border p-5 shadow-xs space-y-4"
          >
            <div>
              <h2 className="text-base font-bold text-foreground">{t('usage.activity.title')}</h2>
              <p className="text-xs text-muted-foreground mt-0.5">{t('usage.activity.subtitle')}</p>
            </div>

            {(data?.items ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                {t('usage.activity.empty')}
              </p>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('usage.activity.time')}</TableHead>
                        <TableHead>{t('usage.activity.recording')}</TableHead>
                        <TableHead>{t('usage.activity.service')}</TableHead>
                        <TableHead>{t('usage.activity.model')}</TableHead>
                        <TableHead className="text-right">{t('usage.activity.tokens')}</TableHead>
                        <TableHead className="text-right">{t('usage.activity.audio')}</TableHead>
                        <TableHead className="text-right">{t('usage.activity.latency')}</TableHead>
                        <TableHead className="text-right">{t('usage.activity.estCost')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(data?.items ?? []).map((item) => (
                        <TableRow key={item.id}>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDateTime(item.created_at, locale)}
                          </TableCell>
                          <TableCell className="max-w-[240px] truncate">
                            {item.recording_id ? (
                              <Link
                                href={`/recordings/${item.recording_id}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                              >
                                <span className="truncate">
                                  {item.recording_title || item.recording_id}
                                </span>
                                <ExternalLink className="w-3 h-3 shrink-0" />
                              </Link>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {item.recording_title || t('usage.activity.untitledRecording')}
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Badge variant={getServiceBadgeVariant(item.service_type)}>
                              {item.service_type}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-xs font-mono">
                            {item.model_name}{' '}
                            <span className="text-muted-foreground">({item.provider})</span>
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatNumber(item.prompt_tokens)} / {formatNumber(item.completion_tokens)}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums">
                            {formatAudioDuration(item.audio_seconds)}
                          </TableCell>
                          <TableCell className="text-right text-xs tabular-nums text-muted-foreground">
                            {formatNumber(item.latency_ms)} ms
                          </TableCell>
                          <TableCell className="text-right text-xs font-semibold tabular-nums">
                            {formatCost(item.estimated_cost_usd, item.estimated_cost_idr, currency)}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Pagination */}
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-xs text-muted-foreground">
                    {t('usage.pagination.showing', {
                      page: pagination.current_page ?? pagination.page ?? page,
                      totalPages: pagination.total_pages,
                      totalItems: pagination.total_items,
                    })}
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page <= 1 || loading}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      data-testid="usage-prev-page"
                      className="rounded-xl gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>{t('usage.pagination.prev')}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.total_pages || loading}
                      onClick={() => setPage((p) => p + 1)}
                      data-testid="usage-next-page"
                      className="rounded-xl gap-1 cursor-pointer"
                    >
                      <span>{t('usage.pagination.next')}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
};
