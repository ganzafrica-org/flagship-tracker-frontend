import { Button, Card } from "@heroui/react";
import { motion } from "framer-motion";
import { useMemo } from "react";
import {
  IconChartBar,
  IconCashBanknote,
  IconWallet,
  IconMapPin,
} from "@tabler/icons-react";
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import { ChartSkeleton, StatCardSkeleton } from "~/components/app-skeleton";
import { PageTitleCard } from "~/components/page-title-card";
import { StatCard } from "~/components/stat-card";
import { parseFunderNames } from "~/lib/flagship-funders";
import { type Flagship, type FlagshipKpi, type FundingContribution } from "~/lib/queries/flagships";
import type { FlagshipReportContent } from "~/components/pages/reports/report-download-utils";
import { useQuery } from "@tanstack/react-query";
import { flagshipDashboardQueryOptions } from "~/lib/queries/visualizations";
import { TargetScopeFilter } from "~/components/target-scope-filter";
import { pickTarget, readTargetScope, targetScopeFromSearch, type TargetScope } from "~/lib/target-scope";
import { useSearchParams } from "react-router";

const CHART = {
  accent: "var(--accent)",
  warning: "var(--warning)",
} as const;

/** One hue per stat card: line, icon, and a light circle of that same color. No purple. */
const CARD_COLORS = [
  "var(--accent)",
  "var(--warning)",
  "var(--forest)",
  "oklch(58% 0.11 195)",
  "oklch(66% 0.15 42)",
] as const;

const motionFade = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
};

interface SingleFlagshipDetailsProps {
  flagship?: Flagship | null;
  flagshipPageId?: number;
  /** True while the full record (notes, locations, charts) is still on the way. The card fields are already shown. */
  pending?: boolean;
  onViewSummaryPress?: (content: FlagshipReportContent) => void;
  /** Monitoring officers: opens the form that updates this flagship. */
  onUpdatePress?: () => void;
}

function labelize(name: string): string {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

/** Longer figures step down so the number and unit stay inside the card. */
function statFontClass(stat: string): string {
  const digits = stat.replace(/\D/g, "").length;
  if (digits >= 13) return "text-[clamp(0.875rem,10cqi,1.25rem)]";
  if (digits >= 10) return "text-[clamp(1rem,11cqi,1.375rem)]";
  return "text-[clamp(1.125rem,12cqi,1.5rem)]";
}

function kpiCardLabel(kpi: IndicatorRow): string {
  const fromIndicator = labelize(kpi.indicatorName);
  const chain = kpi.valueChain?.trim();
  if (chain && !isRevenueKpi(kpi) && chain.length < fromIndicator.length) return chain;
  return fromIndicator;
}

function shareOfTarget(actual: number, target: number | null | undefined): { label: string; value: number } {
  if (target == null || target <= 0) return { label: "0%", value: 0 };
  const value = Math.round((actual / target) * 1000) / 10;
  return { label: `${Number.isInteger(value) ? value.toFixed(0) : value}%`, value };
}

function formatKpiStat(value: number, valueType: string | null | undefined): { amount: string; unit?: string } {
  const type = (valueType ?? "").toLowerCase();
  const amount = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (type === "rwf" || type === "currency") return { amount, unit: "RWF" };
  if (type === "percent" || type === "percentage") return { amount, unit: "%" };
  if (!type || type === "count" || type === "number" || type === "other") return { amount };
  return { amount, unit: valueType ?? undefined };
}

function isRevenueKpi(kpi: IndicatorRow): boolean {
  return kpi.indicatorName === "annual_revenue" || (kpi.indicatorValueType ?? "").toLowerCase() === "rwf";
}

interface IndicatorRow {
  kpiId?: number;
  indicatorName: string;
  indicatorValueType?: string | null;
  year?: number | null;
  actualValue?: number | null;
  targetValue?: number | null;
  target2026?: number | null;
  targetProgramme?: number | null;
  disaggregation?: string | null;
  valueChain?: string | null;
}

/** One row per indicator name. Actual and target come from that indicator's latest year. */
function rowsByIndicator(rows: IndicatorRow[], exclude: Set<string>): IndicatorRow[] {
  const byName = new Map<string, IndicatorRow[]>();
  for (const row of rows) {
    if (!row.indicatorName || exclude.has(row.indicatorName)) continue;
    const list = byName.get(row.indicatorName) ?? [];
    list.push(row);
    byName.set(row.indicatorName, list);
  }

  const cards: IndicatorRow[] = [];
  for (const [indicatorName, list] of byName) {
    const sorted = [...list].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
    const latestYear = sorted[0]?.year ?? null;
    const sameYear = sorted.filter((row) => (row.year ?? null) === latestYear);
    const total = sameYear.find((row) => !row.disaggregation);
    const hasActual = total?.actualValue != null || sameYear.some((row) => row.actualValue != null);
    const actual = total?.actualValue != null
      ? total.actualValue
      : sameYear.reduce((sum, row) => sum + (row.actualValue ?? 0), 0);
    const ordered = [total, ...sameYear, ...sorted].filter((row): row is IndicatorRow => row != null);
    const target2026 = ordered.find((row) => row.target2026 != null)?.target2026
      ?? ordered.find((row) => row.targetValue != null)?.targetValue
      ?? null;
    const targetProgramme = ordered.find((row) => row.targetProgramme != null)?.targetProgramme ?? null;
    if (!hasActual && target2026 == null && targetProgramme == null) continue;
    const sample = total ?? sameYear[0];
    cards.push({
      kpiId: sample?.kpiId,
      indicatorName,
      indicatorValueType: sample?.indicatorValueType,
      year: latestYear,
      actualValue: hasActual ? actual : 0,
      target2026,
      targetProgramme,
      valueChain: sample?.valueChain,
    });
  }
  return cards.sort((a, b) => a.indicatorName.localeCompare(b.indicatorName));
}

function funderMark(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  return name.replace(/[^A-Za-z]/g, "").slice(0, 2).toUpperCase();
}

function formatContributionDetail(contribution: FundingContribution): string | null {
  const parts: string[] = [];
  const amount = contribution.amount?.trim();
  const currency = contribution.currency?.trim();
  const description = contribution.description?.trim();
  if (amount) parts.push(currency ? `${currency} ${amount}` : amount);
  if (description) parts.push(description);
  return parts.length > 0 ? parts.join(" · ") : null;
}

export function SingleFlagshipDetails({
  flagship,
  pending = false,
  onViewSummaryPress,
  onUpdatePress,
}: SingleFlagshipDetailsProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const targetScope: TargetScope = targetScopeFromSearch(searchParams.get("target")) ?? readTargetScope();
  function setTargetScope(next: TargetScope) {
    const params = new URLSearchParams(searchParams);
    params.set("target", next);
    setSearchParams(params, { replace: true });
  }
  const { data: viz } = useQuery({
    ...flagshipDashboardQueryOptions(flagship?.id ?? 0),
    enabled: Boolean(flagship?.id),
  });

  const kpis = flagship?.kpis ?? [];

  const progressEntries = useMemo(() => {
    const grouped = new Map<string, { year: number; reportingPeriod: string; summary: string; note: string; action: string }>();
    for (const kpi of kpis) {
      if (!["progress_note", "progress_summary", "action_to_be_done"].includes(kpi.indicatorName)) continue;
      const key = `${kpi.year}-${kpi.reportingPeriod}`;
      const entry = grouped.get(key) ?? { year: kpi.year, reportingPeriod: kpi.reportingPeriod, summary: "", note: "", action: "" };
      const text = kpi.notes?.trim() ?? "";
      if (kpi.indicatorName === "progress_summary") entry.summary = text;
      else if (kpi.indicatorName === "action_to_be_done") entry.action = text;
      else entry.note = text;
      grouped.set(key, entry);
    }
    return [...grouped.values()]
      .filter((entry) => entry.summary || entry.note || entry.action)
      .sort((a, b) => b.year - a.year || b.reportingPeriod.localeCompare(a.reportingPeriod));
  }, [kpis]);

  const progressForReport = useMemo(() => {
    const savedSummary = flagship?.progressSummary?.trim() ?? "";
    const entries = progressEntries.map((entry) => ({ ...entry }));
    if (savedSummary && !entries.some((entry) => entry.summary)) {
      if (entries.length === 0) {
        entries.push({
          year: 0,
          reportingPeriod: flagship?.progressSummaryPeriod?.trim() || "",
          summary: savedSummary,
          note: "",
          action: "",
        });
      } else {
        entries[0] = { ...entries[0], summary: savedSummary };
      }
    }
    return entries.map((entry) => ({
      when: [entry.year || null, entry.reportingPeriod].filter(Boolean).join(" · "),
      summary: entry.summary,
      note: entry.note,
      action: entry.action,
    }));
  }, [flagship?.progressSummary, flagship?.progressSummaryPeriod, progressEntries]);

  const viewKpis = viz?.kpis ?? [];
  const headlineKpis = useMemo(() => {
    const skip = new Set(["jobs_created", "progress_note", "progress_summary", "action_to_be_done"]);
    const fromView = rowsByIndicator(viewKpis, skip);
    const fromFlagship = rowsByIndicator(kpis, skip);
    if (fromFlagship.length === 0) return fromView;
    const byName = new Map(fromView.map((row) => [row.indicatorName, row]));
    const merged = fromFlagship.map((row) => {
      const match = byName.get(row.indicatorName);
    return {
        ...row,
        actualValue: match?.actualValue ?? row.actualValue,
        target2026: match ? match.target2026 ?? null : row.target2026,
        targetProgramme: match ? match.targetProgramme ?? null : row.targetProgramme,
      };
    });
    const names = new Set(merged.map((row) => row.indicatorName));
    return [...merged, ...fromView.filter((row) => !names.has(row.indicatorName))];
  }, [kpis, viewKpis]);

  const jobsRows = useMemo(
    () => kpis.filter((kpi) => kpi.indicatorName === "jobs_created" && !kpi.disaggregation),
    [kpis],
  );

  const jobsByYear = useMemo(() => {
    const byYear = new Map<number, { year: string; actual: number; target: number | null }>();
    for (const kpi of jobsRows) {
      if (kpi.year == null) continue;
      const entry = byYear.get(kpi.year) ?? { year: String(kpi.year), actual: 0, target: null };
      if (kpi.actualValue != null) entry.actual += kpi.actualValue;
      if (kpi.targetValue != null) entry.target = (entry.target ?? 0) + kpi.targetValue;
      byYear.set(kpi.year, entry);
    }
    return Array.from(byYear.values()).sort((a, b) => Number(a.year) - Number(b.year));
  }, [jobsRows]);

  const jobsFromView = useMemo(
    () => rowsByIndicator(viewKpis.filter((kpi) => kpi.indicatorName === "jobs_created"), new Set())[0] ?? null,
    [viewKpis],
  );
  const latestJobs = jobsByYear[jobsByYear.length - 1];
  const jobsActual = jobsFromView?.actualValue ?? flagship?.jobsCreated ?? latestJobs?.actual ?? 0;
  const jobsTarget = pickTarget(targetScope, jobsFromView?.target2026, jobsFromView?.targetProgramme);

  const genderJobs = useMemo(() => {
    const maleFromView = flagship?.jobsCreatedMale;
    const femaleFromView = flagship?.jobsCreatedFemale;
    if (maleFromView != null || femaleFromView != null) {
      const maleValue = maleFromView ?? 0;
      const femaleValue = femaleFromView ?? 0;
    return {
        total: maleValue + femaleValue,
      data: [
          { name: "Female", value: femaleValue, fill: CHART.warning },
          { name: "Male", value: maleValue, fill: CHART.accent },
        ],
      };
    }
    const sexRows = (viewKpis.length > 0 ? viewKpis : kpis).filter((kpi) => kpi.indicatorName === "jobs_created");
    const latestSexYear = sexRows.reduce((year, kpi) => Math.max(year, kpi.year ?? 0), 0);
    const maleValue = sexRows.find((kpi) => kpi.disaggregation === "by_sex_male" && (kpi.year ?? 0) === latestSexYear)?.actualValue ?? null;
    const femaleValue = sexRows.find((kpi) => kpi.disaggregation === "by_sex_female" && (kpi.year ?? 0) === latestSexYear)?.actualValue ?? null;
    if (maleValue == null && femaleValue == null) return null;
    return {
      total: (maleValue ?? 0) + (femaleValue ?? 0),
      data: [
        { name: "Female", value: femaleValue ?? 0, fill: CHART.warning },
        { name: "Male", value: maleValue ?? 0, fill: CHART.accent },
      ],
    };
  }, [flagship?.jobsCreatedFemale, flagship?.jobsCreatedMale, kpis, viewKpis]);

  const valueChainEntries = useMemo(() => {
    const fromTable = flagship?.valueChains ?? [];
    if (fromTable.length > 0) {
      return [...fromTable]
        .sort((a, b) => Number(b.primary) - Number(a.primary) || a.valueChain.localeCompare(b.valueChain))
        .map((item) => ({ name: item.valueChain, primary: item.primary, cluster: item.cluster }));
    }
    return (flagship?.primaryValueChain ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean)
      .map((name) => ({ name, primary: false, cluster: null as string | null }));
  }, [flagship?.primaryValueChain, flagship?.valueChains]);

  const valueChainStages = useMemo(
    () => (flagship?.valueChainStages ?? []).map((stage) => stage.trim()).filter(Boolean),
    [flagship?.valueChainStages],
  );

  const locations = useMemo(() => {
    const grouped = new Map<string, string[]>();
    const source = flagship?.locations?.length
      ? flagship.locations
      : (viz?.locations ?? []).map((loc) => ({ province: loc.province, district: loc.district }));
    for (const loc of source) {
      const province = (loc.province ?? "").trim();
      const district = (loc.district ?? "").trim();
      if (!province || !district) continue;
      const existing = grouped.get(province) ?? [];
      if (!existing.includes(district)) existing.push(district);
      grouped.set(province, existing);
    }
    return Array.from(grouped.entries())
      .map(([province, districts]) => ({
        province,
        districts: districts.sort((a, b) => a.localeCompare(b)),
      }))
      .sort((a, b) => a.province.localeCompare(b.province));
  }, [flagship?.locations, viz?.locations]);

  const funderEntries = useMemo(() => {
    const contributions = (flagship?.fundingContributions ?? []).filter((item) => item.name?.trim());
    if (contributions.length > 0) {
      return contributions.map((contribution) => ({
        key: contribution.name,
        name: contribution.name.trim(),
        detail: formatContributionDetail(contribution),
      }));
    }
    return parseFunderNames(flagship?.funders).map((name) => ({
      key: name,
      name,
      detail: null as string | null,
    }));
  }, [flagship?.funders, flagship?.fundingContributions]);

  const budgetTarget = flagship?.budgetTotalRwf != null && flagship.budgetTotalRwf > 0
    ? flagship.budgetTotalRwf.toLocaleString("en-US", { maximumFractionDigits: 0 })
    : null;
  // Mobilized budget is not stored yet, so the figure on the card stays at 0.
  const budgetMobilized = 0;
  const budgetShare = shareOfTarget(budgetMobilized, flagship?.budgetTotalRwf);
  const statCards = [
    {
      key: "budget",
      label: "Budget mobilized",
      stat: budgetMobilized.toLocaleString("en-US", { maximumFractionDigits: 0 }),
      unit: "RWF",
      icon: <IconCashBanknote size={20} />,
      progress: {
        text: budgetTarget ? `Target ${budgetTarget} RWF` : "of 0 RWF target",
        percent: budgetShare.label,
        value: budgetShare.value,
      },
    },
    ...headlineKpis
      .slice()
      .sort((a, b) => Number(isRevenueKpi(b)) - Number(isRevenueKpi(a)) || a.indicatorName.localeCompare(b.indicatorName))
      .map((kpi) => {
        const formatted = formatKpiStat(kpi.actualValue ?? 0, kpi.indicatorValueType);
        const targetValue = pickTarget(targetScope, kpi.target2026, kpi.targetProgramme);
        const target = targetValue != null && targetValue > 0
          ? formatKpiStat(targetValue, kpi.indicatorValueType)
          : null;
        const targetText = target
          ? ["Target", target.amount, target.unit].filter(Boolean).join(" ")
          : ["of 0", formatted.unit, "target"].filter(Boolean).join(" ");
        const share = shareOfTarget(kpi.actualValue ?? 0, targetValue);
      return {
          key: `kpi-${kpi.kpiId}`,
          label: kpiCardLabel(kpi),
          stat: formatted.amount,
          unit: formatted.unit,
          icon: isRevenueKpi(kpi) ? <IconWallet size={20} /> : <IconChartBar size={20} />,
          progress: { text: targetText, percent: share.label, value: share.value },
        };
      }),
  ];

  return (
    <div className="space-y-6 w-full min-w-0">
      <PageTitleCard
        title={flagship?.name?.trim() || "Flagship"}
        actionSlot={
          <div className="flex flex-wrap items-center justify-end gap-3">
            <TargetScopeFilter value={targetScope} onChange={setTargetScope} />
            {onUpdatePress ? (
              <Button
                variant="outline"
                className="!rounded-3xl !border-(--accent) !font-semibold !text-(--accent)"
                isDisabled={!flagship}
                onPress={onUpdatePress}
              >
                Update data
              </Button>
            ) : null}
            <Button
              variant="primary"
              className="!rounded-3xl"
              isDisabled={!flagship}
              onPress={() => {
                if (!flagship || !onViewSummaryPress) return;
                const genderTotal = genderJobs?.total ?? null;
                onViewSummaryPress({
                  title: flagship.name?.trim() || "Flagship",
                  stats: statCards.map((card) => ({
                    label: card.label,
                    value: [card.stat, card.unit].filter(Boolean).join(" "),
                  })),
                  jobsCreated: jobsActual,
                  jobsTarget,
                  jobsPercent: jobsTarget != null && jobsTarget > 0 ? Math.round((jobsActual / jobsTarget) * 100) : null,
                  jobsByYear: jobsByYear.map((row) => ({ year: row.year, total: row.actual })),
                  genderTotal,
                  gender: (genderJobs?.data ?? []).map((slice) => ({
                    name: slice.name,
                    value: slice.value,
                    share: genderTotal && genderTotal > 0 ? Math.round((slice.value / genderTotal) * 100) : 0,
                  })),
                  description: flagship.description?.trim() || "",
                  startDate: flagship.startDate,
                  endDate: flagship.endDate,
                  locations: locations.map((location) => ({
                    province: location.province,
                    districts: location.districts.join(", "),
                  })),
                  notes: progressEntries.map((entry) => ({
                    when: [entry.year, entry.reportingPeriod].filter(Boolean).join(" · "),
                    text: [
                      entry.summary ? `Progress summary: ${entry.summary}` : "",
                      entry.note ? `Progress note: ${entry.note}` : "",
                      entry.action ? `Action to be done: ${entry.action}` : "",
                    ].filter(Boolean).join("\n"),
                  })),
                  progress: progressForReport,
                  valueChains: valueChainEntries.map((chain) => chain.name).join(", "),
                  valueChainStages: valueChainStages.join(", "),
                  funders: funderEntries.map((entry) => entry.detail ? `${entry.name} (${entry.detail})` : entry.name),
                  code: flagship.code,
                  status: flagship.status === "planning"
                    ? "Pending"
                    : flagship.status.charAt(0).toUpperCase() + flagship.status.slice(1),
                  cluster: flagship.cluster,
                  implementingAgency: flagship.implementingAgency ?? "",
                  budget: budgetTarget ? `${budgetTarget} RWF` : "",
                });
              }}
            >
              Generate Report
            </Button>
          </div>
        }
      />

      <motion.div {...motionFade} transition={{ duration: 0.2 }}>
        {pending ? (
          <ChartSkeleton height="h-36" />
        ) : (
        <Card className="border-transparent bg-(--accent)/10">
          <Card.Content className="flex flex-col gap-4 p-4">
            {progressEntries.length === 0 ? (
              <p className="text-sm text-(--muted)">No progress note is recorded for this flagship.</p>
            ) : (
              progressEntries.map((entry) => (
                <div key={`${entry.year}-${entry.reportingPeriod}`} className="flex flex-col gap-3">
                  {entry.note ? (
                    <div>
                      <h3 className="text-sm font-bold text-(--foreground)">
                        Progress note
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-(--foreground)">{entry.note}</p>
                    </div>
                  ) : null}
                  {entry.action ? (
                    <div>
                      <h3 className="text-sm font-bold text-(--foreground)">Action to be done</h3>
                      <p className="mt-1 text-sm leading-relaxed text-(--foreground)">{entry.action}</p>
                    </div>
                  ) : null}
                </div>
              ))
            )}
          </Card.Content>
        </Card>
        )}
      </motion.div>

      <motion.div
        {...motionFade}
        transition={{ duration: 0.2 }}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {pending
          ? Array.from({ length: 5 }).map((_, index) => <StatCardSkeleton key={index} progress />)
          : statCards.map((card, index) => (
          <StatCard
            key={card.key}
            className="h-full min-w-0"
            color={CARD_COLORS[index % CARD_COLORS.length]}
            icon={card.icon}
            stat={card.stat}
            unit={card.unit}
            label={card.label}
            labelOnOwnLine
            progress={card.progress}
            statClassName={statFontClass(card.stat)}
          />
        ))}
      </motion.div>

      <motion.div {...motionFade} transition={{ duration: 0.2 }} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {pending ? (
          <>
            <ChartSkeleton height="h-52" />
            <ChartSkeleton height="h-52" />
          </>
        ) : (
        <>
        <Card className="flex h-full min-h-[220px] flex-col">
          <Card.Header className="flex-col items-start gap-0.5">
            <Card.Title>Jobs for youth: progress vs target</Card.Title>
            <p className="text-xs text-(--muted)">Jobs created against the youth target</p>
          </Card.Header>
          <Card.Content className="flex flex-1 items-center p-4 pt-0">
            {jobsTarget != null && jobsTarget > 0 ? (
              <JobsGauge current={jobsActual} target={jobsTarget} />
            ) : (
              <p className="w-full text-center text-sm text-(--muted)">No youth jobs target is recorded for this flagship.</p>
            )}
          </Card.Content>
        </Card>
        <GenderPanel
          label="Jobs created by gender"
          total={genderJobs?.total ?? null}
          data={genderJobs?.data ?? null}
          empty="Jobs are not split by gender for this flagship."
          variant="donut"
        />
        </>
        )}
      </motion.div>

      <motion.div {...motionFade} transition={{ duration: 0.2 }}>
        {pending ? (
          <ChartSkeleton height="h-40" />
        ) : (
        <Card className="h-full">
          <Card.Content className="flex flex-col gap-4 p-6">
            <div className="space-y-3">
              <h3 className="text-base font-bold text-(--foreground)">Project description</h3>
              <p className="text-base leading-snug text-(--muted)">
                {flagship?.description?.trim() || "No description is recorded for this flagship."}
              </p>
              {flagship?.startDate || flagship?.endDate ? (
                <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-(--muted)">
                  {flagship?.startDate ? <span>Start: <strong className="text-(--foreground)">{flagship.startDate}</strong></span> : null}
                  {flagship?.endDate ? <span>End: <strong className="text-(--foreground)">{flagship.endDate}</strong></span> : null}
                </div>
              ) : null}
                </div>
            <div>
              <h3 className="mb-2 text-base font-bold text-(--foreground)">Implementation locations</h3>
              {locations.length === 0 ? (
                flagship?.primaryDistrict?.trim() ? (
                  <div className="flex min-w-0 items-start gap-2">
                    <IconMapPin size={18} stroke={1.35} className="mt-0.5 shrink-0 text-(--accent)" aria-hidden />
                    <p className="text-sm font-semibold">{flagship.primaryDistrict.trim()}</p>
                </div>
                ) : (
                  <p className="text-sm text-(--muted)">No locations are recorded for this flagship.</p>
                )
              ) : (
                <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                  {locations.map((loc) => (
                    <div key={loc.province} className="flex min-w-0 items-start gap-2">
                      <IconMapPin size={18} stroke={1.35} className="mt-0.5 shrink-0 text-(--accent)" aria-hidden />
                      <div className="text-sm">
                        <p className="font-semibold">{loc.province}</p>
                        <p className="text-(--muted)">{loc.districts.join(", ")}</p>
              </div>
              </div>
                  ))}
                </div>
              )}
            </div>
          </Card.Content>
        </Card>
        )}
      </motion.div>

      <div className="grid grid-cols-1 items-stretch gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1.6fr)]">
        {pending ? (
          <>
            <ChartSkeleton height="h-28" />
            <ChartSkeleton height="h-28" />
            <ChartSkeleton height="h-28" />
                  </>
                ) : (
                  <>
        <Card className="h-full">
          <Card.Header>
            <Card.Title>Value chain stages</Card.Title>
          </Card.Header>
          <Card.Content className="p-4 pt-0">
            {valueChainStages.length === 0 ? (
              <p className="text-sm text-(--muted)">No stage is recorded for this flagship.</p>
            ) : (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {valueChainStages.map((stage) => (
                  <li
                    key={stage}
                    className="rounded-full bg-(--accent)/10 px-3 py-1 text-sm font-medium text-(--foreground)"
                  >
                    {stage}
                  </li>
                ))}
              </ul>
            )}
          </Card.Content>
        </Card>

        <Card className="h-full">
          <Card.Header>
            <Card.Title>Value chain</Card.Title>
          </Card.Header>
          <Card.Content className="p-4 pt-0">
            {valueChainEntries.length === 0 ? (
              <p className="text-sm text-(--muted)">No value chain is recorded for this flagship.</p>
            ) : (
              <p className="text-sm text-(--foreground)">{valueChainEntries.map((chain) => chain.name).join(", ")}</p>
            )}
          </Card.Content>
        </Card>

        <Card className="h-full">
          <Card.Header>
            <Card.Title>Funders</Card.Title>
          </Card.Header>
          <Card.Content className="p-4 pt-0">
            {funderEntries.length === 0 ? (
              <p className="text-sm text-(--muted)">No funders are recorded for this flagship.</p>
            ) : (
              <ul className="m-0 flex list-none flex-wrap items-center gap-x-4 gap-y-2 p-0">
                {funderEntries.map((entry, index) => (
                  <li key={entry.key} className="flex items-center gap-2">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                      style={{ backgroundColor: index % 2 === 0 ? "var(--accent)" : "var(--warning)" }}
                    >
                      {funderMark(entry.name)}
                    </span>
                    <span className="text-sm font-semibold">{entry.name}</span>
                    {entry.detail ? <span className="text-xs text-(--muted)">{entry.detail}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </Card.Content>
        </Card>
        </>
        )}
      </div>
    </div>
  );
}

function JobsGauge({ current, target }: { current: number; target: number }) {
  const remainder = Math.max(0, target - current);
  const percent = Math.round((current / target) * 100);
  return (
    <div className="flex w-full items-center gap-4">
      <div className="relative h-[150px] min-w-0 flex-1">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <PieChart margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
            <Pie
              data={[
                { name: "Actual jobs", value: Math.min(current, target), fill: CHART.accent },
                { name: "Remaining to target", value: remainder, fill: "var(--default)" },
              ]}
              dataKey="value"
              stroke="none"
              startAngle={180}
              endAngle={0}
              cx="50%"
              cy="78%"
              innerRadius={52}
              outerRadius={78}
            >
              <Cell fill={CHART.accent} />
              <Cell fill="var(--default)" />
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute left-1/2 top-[72%] -translate-x-1/2 -translate-y-1/2 text-center">
          <span className="text-3xl font-bold text-(--foreground)">{percent}%</span>
          <p className="text-xs text-(--muted)">complete</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-4 pr-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-(--muted)">Jobs created</p>
          <p className="text-2xl font-bold leading-none text-(--foreground)">{current.toLocaleString("en-US")}</p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-(--muted)">Youth target</p>
          <p className="text-2xl font-bold leading-none text-(--foreground)">{target.toLocaleString("en-US")}</p>
        </div>
      </div>
    </div>
  );
}

function GenderPanel({
  label,
  total,
  data,
  empty,
  variant,
}: {
  label: string;
  total: number | null;
  data: { name: string; value: number; fill: string }[] | null;
  empty: string;
  variant: "donut" | "pie";
}) {
  const shownTotal = total ?? data?.reduce((sum, entry) => sum + entry.value, 0) ?? 0;
  return (
    <Card className="flex h-full min-h-[220px] flex-col overflow-hidden">
      <Card.Header className="flex-col items-start gap-0.5">
        <Card.Title>{label}</Card.Title>
        {data != null ? (
          <p className="text-xs text-(--muted)">{shownTotal.toLocaleString("en-US")} jobs in total</p>
        ) : null}
      </Card.Header>
      {data == null ? (
        <p className="flex flex-1 items-center justify-center px-4 pb-4 text-center text-sm text-(--muted)">{empty}</p>
      ) : (
        <div className="flex flex-1 items-center gap-2 px-2 pb-4">
          <div className="relative h-[160px] w-[46%] min-w-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                  cx="50%"
                cy="50%"
                  innerRadius={variant === "donut" ? 42 : 0}
                  outerRadius={62}
                stroke="none"
              >
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
            <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
              <span className="text-2xl font-bold text-(--foreground)">
                {shownTotal.toLocaleString("en-US")}
              </span>
        </div>
      </div>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {data.map((entry) => {
              const share = shownTotal > 0 ? Math.round((entry.value / shownTotal) * 100) : 0;
              return (
                <li key={entry.name} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: entry.fill }} />
                  <span className="font-medium">{entry.name}</span>
                  <span className="text-(--muted)">
                    {entry.value.toLocaleString("en-US")} · {share}%
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}

