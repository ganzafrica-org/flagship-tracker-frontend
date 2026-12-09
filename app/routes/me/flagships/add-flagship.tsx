import { useEffect, useState } from "react";
import { Button, Dropdown, FieldGroup, Fieldset, Form, Label, Spinner } from "@heroui/react";
import { IconFileImport, IconPlus, IconX } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router";
import { parseDate } from "@internationalized/date";
import type { DateValue } from "@internationalized/date";

import AppDate from "~/components/app-date";
import AppSelect, { NO_DATA_OPTIONS } from "~/components/app-select";
import AppTextField from "~/components/app-text-field";
import AppTextarea from "~/components/app-textarea";
import { fieldControlClass, fieldLabelClass } from "~/components/field-styles";
import FlagshipImportDialog from "~/components/pages/flagships/flagship-import-dialog";
import { PageTitleCard } from "~/components/page-title-card";
import { RwandaLocationSelector, type RwandaLocationValue } from "~/components/rwanda-location-selector";
import { Stepper, type StepConfig } from "~/components/stepper";
import { toast } from "~/components/app-alert";
import { FormPageSkeleton } from "~/components/app-skeleton";
import { ApiError, api } from "~/lib/api";
import { formatApiErrorMessage } from "~/lib/api-errors";
import { isNetworkError } from "~/lib/offline-drafts/network";
import { createFlagshipDraft, deleteDraft, getDraft, updateDraft } from "~/lib/offline-drafts/repository";
import { showDraftSavedToast } from "~/lib/offline-drafts/toast";
import {
  buildCreateFlagshipRequest,
  createFlagship,
  createFlagshipInvestment,
  createFlagshipKpi,
  createFlagshipLocation,
  deleteFlagshipInvestment,
  deleteFlagshipKpi,
  deleteFlagshipLocation,
  ensureFlagshipKpiDefinition,
  type CreateFlagshipInvestmentRequest,
  type CreateFlagshipKpiRequest,
  type CreateFlagshipLocationRequest,
  type CreateFlagshipRequest,
  fetchFlagshipDetail,
  type FlagshipDetailResponse,
  flagshipDetailQueryOptions,
  mapDetailToFlagship,
  updateFlagship,
  updateFlagshipInvestment,
  updateFlagshipKpi,
  updateFlagshipLocation,
} from "~/lib/queries/flagships";
import {
  formatIndicatorNameLabel,
  useFlagshipFormLookups,
  useKpiFormLookups,
} from "~/lib/queries/lookups";

interface PendingKpi extends CreateFlagshipKpiRequest {
  displayLabel: string;
  kpiId?: number;
}

interface PendingInvestment extends CreateFlagshipInvestmentRequest {
  kpiId?: number;
}

interface PendingInvestment extends CreateFlagshipInvestmentRequest {
  displayLabel: string;
  investmentId?: number;
  funderName?: string | null;
}

interface PendingLocation extends CreateFlagshipLocationRequest {
  displayLabel: string;
  locationId?: number;
  siteLabel?: string;
}

function alignLookup(current: string, options: { value: string; label: string }[]): string {
  const trimmed = current.trim();
  if (!trimmed || options.length === 0) return current;
  const match = options.find(
    (option) =>
      option.value.localeCompare(trimmed, undefined, { sensitivity: "accent" }) === 0
      || option.label.localeCompare(trimmed, undefined, { sensitivity: "accent" }) === 0,
  );
  return match?.value ?? current;
}

function splitSavedList(value: string | null | undefined): string[] {
  if (!value?.trim() || value.includes("(")) return value?.trim() ? [value.trim()] : [];
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

function toDateValue(raw: string | null | undefined): DateValue | null {
  if (!raw) return null;
  const match = String(raw).match(/(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  try {
    return parseDate(`${match[1]}-${match[2]}-${match[3]}`);
  } catch {
    return null;
  }
}

function withSavedOption(options: { label: string; value: string }[], saved: string[]): { label: string; value: string }[] {
  const extras = saved
    .map((value) => value.trim())
    .filter((value) => value && !options.some((option) => option.value === value))
    .map((value) => ({ label: value, value }));
  return extras.length ? [...extras, ...options] : options;
}

function ChipField({
  label,
  items,
  options,
  disabled,
  placeholder,
  onAdd,
  onRemove,
}: {
  label: string;
  items: string[];
  options: { label: string; value: string }[];
  disabled?: boolean;
  placeholder: string;
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
}) {
  const taken = new Set(items.map((item) => item.toLowerCase()));
  const remaining = options.filter(
    (option) => option.value && !taken.has(option.value.toLowerCase()) && !taken.has(option.label.toLowerCase()),
  );
  return (
    <div className="w-full">
      <span className={fieldLabelClass}>{label}</span>
      <div className={`${fieldControlClass} field-control--chips flex h-auto max-h-none min-h-9 flex-wrap items-center gap-1.5 !px-2 py-1`}>
        {items.map((name, index) => (
          <span key={`${name}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-(--accent) px-2.5 py-0.5 text-xs font-medium text-(--accent-foreground)">
            {name}
            <button type="button" className="inline-flex" aria-label={`Remove ${name}`} onClick={() => onRemove(index)}>
              <IconX size={12} stroke={2.5} />
            </button>
          </span>
        ))}
        <Dropdown>
          <Button
            type="button"
            isIconOnly
            variant="ghost"
            className="!size-6 !min-h-0 !bg-transparent"
            isDisabled={disabled || remaining.length === 0}
            aria-label={`Add ${label}`}
          >
            <IconPlus size={16} />
          </Button>
          <Dropdown.Popover className="min-w-max">
            <Dropdown.Menu onAction={(key) => onAdd(String(key))}>
              {remaining.map((option) => (
                <Dropdown.Item key={option.value} id={option.value} textValue={option.label}>
                  <Label>{option.label}</Label>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
        {items.length === 0 ? <span className="text-sm text-(--muted)">{placeholder}</span> : null}
      </div>
    </div>
  );
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

const PROGRESS_NOTE = "progress_note";
const PROGRESS_SUMMARY = "progress_summary";
const PROGRESS_ACTION = "action_to_be_done";
const PROGRESS_INDICATORS = new Set([PROGRESS_NOTE, PROGRESS_SUMMARY, PROGRESS_ACTION]);

const STEPS: StepConfig[] = [
  { id: "basic-details", label: "Basic Flagship Details" },
  { id: "investment", label: "Investment" },
  { id: "kpis", label: "KPIs" },
  { id: "location", label: "Location" },
  { id: "progress", label: "Progress" },
];

interface PendingProgress {
  year: number;
  reportingPeriod: string;
  summary: string;
  note: string;
  action: string;
  summaryKpiId?: number;
  noteKpiId?: number;
  actionKpiId?: number;
}

function progressFromKpis(kpis: { kpiId: number; indicatorName: string; notes: string | null; year: number; reportingPeriod: string }[]): PendingProgress[] {
  const grouped = new Map<string, PendingProgress>();
  for (const kpi of kpis) {
    if (!PROGRESS_INDICATORS.has(kpi.indicatorName)) continue;
    const key = `${kpi.year}-${kpi.reportingPeriod}`;
    const entry = grouped.get(key) ?? {
      year: kpi.year,
      reportingPeriod: kpi.reportingPeriod,
      summary: "",
      note: "",
      action: "",
    };
    const text = kpi.notes?.trim() ?? "";
    if (kpi.indicatorName === PROGRESS_SUMMARY) {
      entry.summary = text;
      entry.summaryKpiId = kpi.kpiId;
    } else if (kpi.indicatorName === PROGRESS_ACTION) {
      entry.action = text;
      entry.actionKpiId = kpi.kpiId;
    } else {
      entry.note = text;
      entry.noteKpiId = kpi.kpiId;
    }
    grouped.set(key, entry);
  }
  return [...grouped.values()].sort((a, b) => b.year - a.year || b.reportingPeriod.localeCompare(a.reportingPeriod));
}

const DEFAULT_LOCATION: RwandaLocationValue = {
  province: "",
  district: "",
  sector: "",
  cell: "",
  village: "",
};

function formatDateValue(date: DateValue | null): string | undefined {
  if (!date) return undefined;
  return date.toString();
}

/** Year and quarter at the moment the row is created. */
function createdPeriod(): { year: number; reportingPeriod: "Q1" | "Q2" | "Q3" | "Q4" } {
  const now = new Date();
  const quarter = (Math.floor(now.getMonth() / 3) + 1) as 1 | 2 | 3 | 4;
  return { year: now.getFullYear(), reportingPeriod: `Q${quarter}` };
}

export function meta() {
  return [{ title: "Add Flagship | M&E" }];
}

export default function MeAddFlagshipPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const editId = Number(searchParams.get("editId") || 0);
  const isUpdateMode = Number.isFinite(editId) && editId > 0;
  const returnTo = searchParams.get("returnTo") || "/me/flagships";
  const draftIdRaw = Number(searchParams.get("draftId") || 0);
  const draftId = Number.isFinite(draftIdRaw) && draftIdRaw > 0 ? draftIdRaw : null;

  const { data: flagshipDetail, isLoading: detailLoading, isError: detailError } = useQuery({
    ...flagshipDetailQueryOptions(editId),
    enabled: isUpdateMode,
  });
  const [draftData, setDraftData] = useState<{
    payload: CreateFlagshipRequest;
    pendingKpis: PendingKpi[];
    pendingInvestments: PendingInvestment[];
    pendingLocations: PendingLocation[];
    createdEntityId?: number;
  } | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);
  useEffect(() => {
    if (!draftId) {
      setDraftData(null);
      return;
    }
    setDraftLoading(true);
    void getDraft(draftId).then((draft) => {
      setDraftData(
        draft && draft.entityType === "flagship"
          ? {
              payload: draft.payload,
              pendingKpis: draft.pendingKpis,
              pendingInvestments: draft.pendingInvestments ?? [],
              pendingLocations: draft.pendingLocations ?? [],
              createdEntityId: draft.createdEntityId,
            }
          : null,
      );
      setDraftLoading(false);
    });
  }, [draftId]);

  const [currentStep, setCurrentStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  // Step 0 fields
  const [flagshipName, setFlagshipName] = useState("");
  const [flagshipCode, setFlagshipCode] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState<DateValue | null>(null);
  const [endDate, setEndDate] = useState<DateValue | null>(null);
  const [implementingAgency, setImplementingAgency] = useState("");
  const [targetYouthCount, setTargetYouthCount] = useState("");
  const [budgetTotalRwf, setBudgetTotalRwf] = useState("");
  const [flagshipCluster, setFlagshipCluster] = useState("");
  const [flagshipStatus, setFlagshipStatus] = useState("");
  const [primaryValueChain, setPrimaryValueChain] = useState("");
  const [valueChainItems, setValueChainItems] = useState<string[]>([]);
  const [funderNames, setFunderNames] = useState<string[]>([]);
  // Step 1 fields
  const [investmentAmount, setInvestmentAmount] = useState("");
  const [investmentCurrency, setInvestmentCurrency] = useState("RWF");
  const [investmentSourceType, setInvestmentSourceType] = useState("");
  const [investmentDate, setInvestmentDate] = useState<DateValue | null>(null);
  const [investmentDisbursementType, setInvestmentDisbursementType] = useState("");
  const [investmentFunderId, setInvestmentFunderId] = useState("");
  const [investments, setInvestments] = useState<PendingInvestment[]>([]);
  const [editingInvestment, setEditingInvestment] = useState<number | null>(null);

  // Step 2 fields
  const [kpiIndicatorName, setKpiIndicatorName] = useState("");
  const [kpiIndicatorTier, setKpiIndicatorTier] = useState("");
  const [kpiValueType, setKpiValueType] = useState("");
  const [kpiBaselineValue, setKpiBaselineValue] = useState("");
  const [kpiTargetValue, setKpiTargetValue] = useState("");
  const [kpiActualValue, setKpiActualValue] = useState("");
  const [pendingKpis, setPendingKpis] = useState<PendingKpi[]>([]);
  const [editingKpi, setEditingKpi] = useState<number | null>(null);
  const [editingLocation, setEditingLocation] = useState<number | null>(null);

  // Step 3 fields
  const [location, setLocation] = useState<RwandaLocationValue>(DEFAULT_LOCATION);
  const [locationLabel, setLocationLabel] = useState("");
  const [locations, setLocations] = useState<PendingLocation[]>([]);
  const [progressEntries, setProgressEntries] = useState<PendingProgress[]>([]);
  const [editingProgress, setEditingProgress] = useState<number | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [progressSummary, setProgressSummary] = useState("");
  const [progressNote, setProgressNote] = useState("");
  const [progressAction, setProgressAction] = useState("");

  const {
    clusterOptions,
    statusOptions,
    valueChainOptions,
    implementingAgencyOptions,
    funderOptions,
    funderIdOptions,
    sourceTypeOptions,
    disbursementTypeOptions,
    currencyOptions,
    isLoading: lookupsLoading,
    isError: lookupsError,
  } = useFlagshipFormLookups(flagshipCluster);

  const {
    indicatorOptions: kpiIndicatorOptions,
    definitionByName,
    tierLabels,
    valueTypeLabels,
    tierOptions,
    valueTypeOptions,
    isLoading: kpiLookupsLoading,
    isError: kpiLookupsError,
    hasCode: hasFlagshipCodeForKpi,
    definitionsEmpty,
  } = useKpiFormLookups(flagshipCode);

  useEffect(() => {
    if (lookupsLoading) return;
    setFlagshipCluster((current) => alignLookup(current, clusterOptions));
    setFlagshipStatus((current) => alignLookup(current, statusOptions));
    setImplementingAgency((current) => alignLookup(current, implementingAgencyOptions));
    setValueChainItems((items) => {
      const next = items.map((item) => alignLookup(item, valueChainOptions));
      return next.every((item, index) => item === items[index]) ? items : next;
    });
    setFunderNames((items) => {
      const next = items.map((item) => alignLookup(item, funderOptions));
      return next.every((item, index) => item === items[index]) ? items : next;
    });
  }, [lookupsLoading, clusterOptions, statusOptions, implementingAgencyOptions, valueChainOptions, funderOptions]);

  useEffect(() => {
    setKpiIndicatorName("");
    setKpiIndicatorTier("");
    setKpiValueType("");
  }, [flagshipCode]);

  useEffect(() => {
    setPrefilled(false);
  }, [editId, draftId]);

  useEffect(() => {
    const source = isUpdateMode ? flagshipDetail : draftData?.payload;
    if ((!isUpdateMode && !draftId) || !source || prefilled) return;

    setFlagshipName(source.flagshipName);
    setFlagshipCode(source.flagshipCode);
    setDescription(source.description ?? "");
    setFlagshipCluster(source.flagshipCluster);
    setFlagshipStatus(source.status);
    const savedChains = isUpdateMode && flagshipDetail?.valueChains?.length
      ? flagshipDetail.valueChains.map((chain) => chain.valueChain).filter(Boolean)
      : splitSavedList(source.primaryValueChain);
    setValueChainItems(savedChains);
    setPrimaryValueChain(savedChains[0] ?? source.primaryValueChain ?? "");
    const savedFunders = isUpdateMode && flagshipDetail?.fundingContributions?.length
      ? flagshipDetail.fundingContributions.map((funder) => funder.name).filter(Boolean)
      : splitSavedList("funders" in source ? source.funders : null);
    setFunderNames(savedFunders);
    setImplementingAgency(source.implementingAgency ?? "");
    setTargetYouthCount(
      source.targetYouthCount != null ? String(source.targetYouthCount) : "",
    );
    setBudgetTotalRwf(
      source.budgetTotalRwf != null ? String(source.budgetTotalRwf) : "",
    );
    if (isUpdateMode && flagshipDetail) {
      setLocations(
        (flagshipDetail.locations ?? []).map((loc) => ({
          locationId: loc.id,
          province: loc.province,
          district: loc.district,
          sector: loc.sector,
          displayLabel: [loc.district, loc.sector, loc.province].filter(Boolean).join(", "),
        })),
      );
      setInvestments(
        (flagshipDetail.investments ?? []).map((row) => ({
          investmentId: row.investmentId,
          amount: row.amount,
          currency: row.currency,
          sourceType: row.sourceType,
          funderId: row.funderId ?? 0,
          funderName: row.funderName ?? row.investorName,
          investmentDate: row.investmentDate,
          year: row.year,
          disbursementType: row.disbursementType,
          notes: row.notes,
          displayLabel: [row.funderName ?? row.investorName, row.amount != null ? `${row.amount} ${row.currency}` : "", row.sourceType]
            .filter(Boolean)
            .join(" · "),
        })),
      );
      setPendingKpis(
        (flagshipDetail.kpis ?? [])
          .filter((kpi) => !PROGRESS_INDICATORS.has(kpi.indicatorName))
          .map((kpi) => ({
            kpiId: kpi.kpiId,
            indicatorTier: kpi.indicatorTier,
            indicatorName: kpi.indicatorName,
            indicatorValueType: kpi.indicatorValueType ?? "",
            baselineValue: kpi.baselineValue,
            targetValue: kpi.targetValue,
            actualValue: kpi.actualValue,
            measurementPoint: kpi.measurementPoint,
            year: kpi.year,
            reportingPeriod: kpi.reportingPeriod,
            verified: kpi.verified ?? false,
            displayLabel: kpi.indicatorName,
          })),
      );
      setProgressEntries(progressFromKpis(flagshipDetail.kpis ?? []));
    }

    setStartDate(toDateValue(source.startDate));
    setEndDate(toDateValue(source.endDate));
    if (!isUpdateMode && draftData) {
      setPendingKpis(draftData.pendingKpis);
      setInvestments(draftData.pendingInvestments);
      setLocations(draftData.pendingLocations);
      if (draftData.createdEntityId) setServerFlagshipId(draftData.createdEntityId);
    }

    setPrefilled(true);
  }, [isUpdateMode, draftId, flagshipDetail, draftData, prefilled]);

  const saveMutation = useMutation({
    mutationFn: async (body: ReturnType<typeof buildCreateFlagshipRequest>) => {
      if (isUpdateMode) {
        return updateFlagship(editId, body);
      }
      return createFlagship(body);
    },
  });

  function handleKpiIndicatorChange(name: string) {
    setKpiIndicatorName(name);
    const definition = definitionByName.get(name);
    if (definition) {
      setKpiIndicatorTier(definition.indicatorTier);
      setKpiValueType(definition.indicatorValueType);
    } else {
      setKpiIndicatorTier("");
      setKpiValueType("");
    }
  }

  const stepHasValue =
    currentStep === 0 ? !!(flagshipName || flagshipCode || flagshipCluster) :
    currentStep === 1 ? !!(investmentAmount || investmentCurrency || investmentFunderId) :
    currentStep === 2 ? !!(kpiIndicatorName || kpiIndicatorTier) :
    currentStep === 3 ? !!(location.province) :
    currentStep === 4 ? !!(progressSummary || progressNote || progressAction) :
    false;

  function goNext() {
    setCurrentStep((s) => s + 1);
  }

  function clearInvestmentForm() {
    setInvestmentAmount("");
    setInvestmentCurrency("RWF");
    setInvestmentSourceType("");
    setInvestmentFunderId("");
    setInvestmentDate(null);
    setInvestmentDisbursementType("");
    setEditingInvestment(null);
  }

  function currentInvestment(): PendingInvestment | null {
    const amount = Number(investmentAmount.replace(/,/g, "").trim());
    const funderId = Number.parseInt(investmentFunderId, 10);
    if (!Number.isFinite(amount) || amount <= 0) return null;
    if (!investmentCurrency || !investmentSourceType) return null;
    if (!Number.isFinite(funderId) || funderId < 1) return null;
    const year = investmentDate?.year ?? new Date().getFullYear();
    const funderLabel = funderIdOptions.find((option) => option.value === investmentFunderId)?.label ?? "Funder";
    const existing = editingInvestment == null ? null : investments[editingInvestment];
    return {
      amount,
      currency: investmentCurrency,
      sourceType: investmentSourceType,
      funderId,
      investmentDate: formatDateValue(investmentDate) ?? null,
      year,
      disbursementType: investmentDisbursementType || null,
      notes: existing?.notes ?? null,
      displayLabel: `${year}: ${amount} ${investmentCurrency} — ${funderLabel}`,
    };
  }

  function existingFlagshipId(): number | null {
    if (isUpdateMode) return editId;
    return serverFlagshipId ?? null;
  }

  /** Replace the cached flagship so details and the form show the save without a reload. */
  async function publishFlagship(flagshipId: number) {
    const detail = await queryClient.fetchQuery({
      queryKey: ["flagships", flagshipId, "detail"],
      queryFn: ({ signal }) => fetchFlagshipDetail(flagshipId, signal),
      staleTime: 0,
    });
    queryClient.setQueryData(["flagships", flagshipId], mapDetailToFlagship(detail));
    queryClient.setQueryData<FlagshipDetailResponse[]>(["flagships"], (current) =>
      current?.map((row) => (row.flagshipId === flagshipId ? detail : row)),
    );
    void queryClient.invalidateQueries({ queryKey: ["viz", "flagship-summary"] });
    void queryClient.invalidateQueries({ queryKey: ["viz", "flagship", String(flagshipId)] });
    return detail;
  }

  function childError(error: unknown, fallback: string) {
    toast.error(error instanceof ApiError ? formatApiErrorMessage(error.message) : error instanceof Error ? error.message : fallback);
  }

  async function addInvestmentEntry() {
    const row = currentInvestment();
    if (!row) return;
    const flagshipId = existingFlagshipId();
    const editing = editingInvestment;
    const { displayLabel: _displayLabel, investmentId: _investmentId, funderName: _funderName, ...body } = row;
    setSavingKey("investment");
    try {
      if (editing == null) {
        let next = row;
        if (flagshipId) {
          const created = await createFlagshipInvestment(flagshipId, body);
          next = { ...row, investmentId: created.investmentId };
        }
        setInvestments((prev) => [...prev, next]);
      } else {
        const existing = investments[editing];
        if (flagshipId && existing?.investmentId) {
          await updateFlagshipInvestment(flagshipId, existing.investmentId, body);
        }
        const next = { ...row, investmentId: existing?.investmentId };
        setInvestments((prev) => prev.map((item, index) => (index === editing ? next : item)));
      }
      clearInvestmentForm();
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not save that investment.");
    } finally {
      setSavingKey(null);
    }
  }

  async function removeInvestmentEntry(index: number) {
    const row = investments[index];
    if (!row) return;
    const flagshipId = existingFlagshipId();
    setSavingKey(`investment-delete-${index}`);
    try {
      if (flagshipId && row.investmentId) await deleteFlagshipInvestment(flagshipId, row.investmentId);
      setInvestments((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
      if (editingInvestment === index) clearInvestmentForm();
      else if (editingInvestment != null && editingInvestment > index) setEditingInvestment(editingInvestment - 1);
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not delete that investment.");
    } finally {
      setSavingKey(null);
    }
  }

  function editInvestmentEntry(index: number) {
    const row = investments[index];
    if (!row) return;
    setEditingInvestment(index);
    setInvestmentAmount(String(row.amount));
    const funderFromName = funderIdOptions.find(
      (option) => option.label.localeCompare(row.funderName ?? "", undefined, { sensitivity: "accent" }) === 0,
    );
    setInvestmentFunderId(row.funderId > 0 ? String(row.funderId) : funderFromName?.value ?? "");
    setInvestmentSourceType(alignLookup(row.sourceType, sourceTypeOptions));
    setInvestmentCurrency(alignLookup(row.currency, currencyOptions));
    setInvestmentDisbursementType(alignLookup(row.disbursementType ?? "", disbursementTypeOptions));
    setInvestmentDate(toDateValue(row.investmentDate));
  }

  function currentLocation(): PendingLocation | null {
    if (!location.province || !location.district) return null;
    const sector = location.sector.trim() || null;
    const siteLabel = locationLabel.trim();
    const parts = [location.province, location.district, sector, siteLabel].filter(Boolean);
    return {
      province: location.province,
      district: location.district,
      sector,
      siteLabel: siteLabel || undefined,
      displayLabel: parts.join(" / "),
    };
  }

  function clearLocationForm() {
    setLocation(DEFAULT_LOCATION);
    setLocationLabel("");
    setEditingLocation(null);
  }

  async function addLocationEntry() {
    const row = currentLocation();
    if (!row) return;
    const flagshipId = existingFlagshipId();
    const editing = editingLocation;
    const body = { province: row.province, district: row.district, sector: row.sector };
    setSavingKey("location");
    try {
      if (editing == null) {
        let next = row;
        if (flagshipId) {
          const created = await createFlagshipLocation(flagshipId, body);
          next = { ...row, locationId: created.id };
        }
        setLocations((prev) => [...prev, next]);
      } else {
        const existing = locations[editing];
        if (flagshipId && existing?.locationId) {
          await updateFlagshipLocation(flagshipId, existing.locationId, body);
        }
        const next = { ...row, locationId: existing?.locationId };
        setLocations((prev) => prev.map((item, index) => (index === editing ? next : item)));
      }
      clearLocationForm();
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not save that location.");
    } finally {
      setSavingKey(null);
    }
  }

  function editLocationEntry(index: number) {
    const row = locations[index];
    if (!row) return;
    setEditingLocation(index);
    setLocation({ ...DEFAULT_LOCATION, province: row.province, district: row.district, sector: row.sector ?? "" });
    setLocationLabel(row.siteLabel ?? "");
  }

  async function removeLocationEntry(index: number) {
    const row = locations[index];
    if (!row) return;
    const flagshipId = existingFlagshipId();
    setSavingKey(`location-delete-${index}`);
    try {
      if (flagshipId && row.locationId) await deleteFlagshipLocation(flagshipId, row.locationId);
      setLocations((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
      if (editingLocation === index) clearLocationForm();
      else if (editingLocation != null && editingLocation > index) setEditingLocation(editingLocation - 1);
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not delete that location.");
    } finally {
      setSavingKey(null);
    }
  }

  function clearProgressForm() {
    setProgressSummary("");
    setProgressNote("");
    setProgressAction("");
    setEditingProgress(null);
  }

  function progressMeta(indicatorName: string) {
    const definition = definitionByName.get(indicatorName);
    return {
      indicatorTier: definition?.indicatorTier ?? "outcome",
      indicatorValueType: definition?.indicatorValueType ?? "other",
    };
  }

  function existingProgressKpi(indicatorName: string, year: number, reportingPeriod: string) {
    return (flagshipDetail?.kpis ?? []).find(
      (kpi) =>
        kpi.indicatorName === indicatorName
        && kpi.year === year
        && kpi.reportingPeriod === reportingPeriod,
    );
  }

  async function saveProgressPiece(
    flagshipId: number,
    indicatorName: string,
    text: string,
    year: number,
    reportingPeriod: string,
    kpiId: number | undefined,
  ): Promise<number | undefined> {
    const trimmed = text.trim();
    const stored = existingProgressKpi(indicatorName, year, reportingPeriod);
    const id = kpiId ?? stored?.kpiId;
    if (!trimmed) {
      if (id) await deleteFlagshipKpi(flagshipId, id);
      return undefined;
    }
    const meta = progressMeta(indicatorName);
    const body: CreateFlagshipKpiRequest = {
      indicatorName,
      indicatorTier: stored?.indicatorTier ?? meta.indicatorTier,
      indicatorValueType: stored?.indicatorValueType ?? meta.indicatorValueType,
      measurementPoint: stored?.measurementPoint ?? 0,
      year,
      reportingPeriod,
      verified: stored?.verified ?? false,
      notes: trimmed,
    };
    if (id) {
      await api.put(`/api/flagships/${flagshipId}/kpis/${id}`, body);
      return id;
    }
    await ensureFlagshipKpiDefinition(flagshipCode, {
      indicatorName,
      indicatorTier: body.indicatorTier,
      indicatorValueType: body.indicatorValueType,
    });
    try {
      const created = await createFlagshipKpi(flagshipId, body);
      return created.kpiId;
    } catch (error) {
      if (!(error instanceof ApiError) || (error.status !== 409 && !/already exists|duplicate kpi/i.test(error.message))) {
        throw error;
      }
      const detail = await fetchFlagshipDetail(flagshipId);
      const match = (detail.kpis ?? []).find(
        (kpi) => kpi.indicatorName === indicatorName && kpi.year === year && kpi.reportingPeriod === reportingPeriod,
      );
      if (!match) throw error;
      await api.put(`/api/flagships/${flagshipId}/kpis/${match.kpiId}`, {
        ...body,
        indicatorTier: match.indicatorTier,
        indicatorValueType: match.indicatorValueType ?? body.indicatorValueType,
        measurementPoint: match.measurementPoint,
      });
      return match.kpiId;
    }
  }

  async function persistProgressEntry(flagshipId: number, entry: PendingProgress): Promise<PendingProgress> {
    return {
      ...entry,
      summaryKpiId: await saveProgressPiece(flagshipId, PROGRESS_SUMMARY, entry.summary, entry.year, entry.reportingPeriod, entry.summaryKpiId),
      noteKpiId: await saveProgressPiece(flagshipId, PROGRESS_NOTE, entry.note, entry.year, entry.reportingPeriod, entry.noteKpiId),
      actionKpiId: await saveProgressPiece(flagshipId, PROGRESS_ACTION, entry.action, entry.year, entry.reportingPeriod, entry.actionKpiId),
    };
  }

  function draftProgressEntry(): PendingProgress | null {
    const summary = progressSummary.trim();
    const note = progressNote.trim();
    const action = progressAction.trim();
    if (!summary && !note && !action) return null;
    const period = editingProgress == null ? createdPeriod() : progressEntries[editingProgress] ?? createdPeriod();
    const existingIndex = editingProgress ?? progressEntries.findIndex(
      (entry) => entry.year === period.year && entry.reportingPeriod === period.reportingPeriod,
    );
    const previous = existingIndex >= 0 ? progressEntries[existingIndex] : undefined;
    return {
      year: period.year,
      reportingPeriod: period.reportingPeriod,
      summary,
      note,
      action,
      summaryKpiId: previous?.summaryKpiId,
      noteKpiId: previous?.noteKpiId,
      actionKpiId: previous?.actionKpiId,
    };
  }

  async function addProgressEntry() {
    const row = draftProgressEntry();
    if (!row) return;
    const existingIndex = progressEntries.findIndex(
      (entry) => entry.year === row.year && entry.reportingPeriod === row.reportingPeriod,
    );
    const index = editingProgress ?? existingIndex;
    const flagshipId = existingFlagshipId();
    setSavingKey("progress");
    try {
      const saved = flagshipId ? await persistProgressEntry(flagshipId, row) : row;
      setProgressEntries((prev) => (index >= 0 ? prev.map((item, itemIndex) => (itemIndex === index ? saved : item)) : [saved, ...prev]));
      clearProgressForm();
      if (flagshipId) {
        const detail = await publishFlagship(flagshipId);
        setProgressEntries(progressFromKpis(detail.kpis ?? []));
      }
    } catch (error) {
      childError(error, "Could not save that progress.");
    } finally {
      setSavingKey(null);
    }
  }

  function editProgressEntry(index: number) {
    const row = progressEntries[index];
    if (!row) return;
    setEditingProgress(index);
    setProgressSummary(row.summary);
    setProgressNote(row.note);
    setProgressAction(row.action);
  }

  async function removeProgressEntry(index: number) {
    const row = progressEntries[index];
    if (!row) return;
    const flagshipId = existingFlagshipId();
    setSavingKey(`progress-delete-${index}`);
    try {
      if (flagshipId) {
        for (const kpiId of [row.summaryKpiId, row.noteKpiId, row.actionKpiId]) {
          if (kpiId) await deleteFlagshipKpi(flagshipId, kpiId);
        }
      }
      setProgressEntries((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
      if (editingProgress === index) clearProgressForm();
      else if (editingProgress != null && editingProgress > index) setEditingProgress(editingProgress - 1);
      if (flagshipId) {
        const detail = await publishFlagship(flagshipId);
        setProgressEntries(progressFromKpis(detail.kpis ?? []));
      }
    } catch (error) {
      childError(error, "Could not delete that progress.");
    } finally {
      setSavingKey(null);
    }
  }

  /** Queued rows plus the row currently on the form, so Submit saves it without a separate Add click. */
  function collectInvestments(): PendingInvestment[] {
    const current = currentInvestment();
    if (!current) return investments;
    if (editingInvestment == null) return [...investments, current];
    return investments.map((item, index) => (index === editingInvestment ? current : item));
  }

  function collectLocations(): PendingLocation[] {
    const current = currentLocation();
    if (!current) return locations;
    if (editingLocation == null) return [...locations, current];
    return locations.map((item, index) => (index === editingLocation ? current : item));
  }

  function clearKpiForm() {
    setKpiIndicatorName("");
    setKpiIndicatorTier("");
    setKpiValueType("");
    setKpiBaselineValue("");
    setKpiTargetValue("");
    setKpiActualValue("");
    setEditingKpi(null);
  }

  async function addKpiEntry() {
    const definition = definitionByName.get(kpiIndicatorName);
    const indicatorName = definition?.indicatorName
      ?? kpiIndicatorName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
    const indicatorTier = definition?.indicatorTier ?? kpiIndicatorTier;
    const indicatorValueType = definition?.indicatorValueType ?? kpiValueType;
    if (!indicatorName || !indicatorTier || !indicatorValueType) return;

    const existing = editingKpi == null ? null : pendingKpis[editingKpi];
    const period = existing
      ? { year: existing.year, reportingPeriod: existing.reportingPeriod }
      : createdPeriod();

    const row: PendingKpi = {
      indicatorName,
      indicatorTier,
      indicatorValueType,
      baselineValue: parseOptionalNumber(kpiBaselineValue),
      targetValue: parseOptionalNumber(kpiTargetValue),
      actualValue: parseOptionalNumber(kpiActualValue),
      measurementPoint: existing?.measurementPoint ?? 0,
      year: period.year,
      reportingPeriod: period.reportingPeriod,
      verified: false,
      displayLabel: formatIndicatorNameLabel(indicatorName),
    };

    const flagshipId = existingFlagshipId();
    const editing = editingKpi;
    const { displayLabel: _displayLabel, kpiId: _kpiId, ...body } = row;
    setSavingKey("kpi");
    try {
      if (editing == null) {
        let next = row;
        if (flagshipId) {
          if (body.indicatorName && body.indicatorTier && body.indicatorValueType) {
            await ensureFlagshipKpiDefinition(flagshipCode, {
              indicatorName: body.indicatorName,
              indicatorTier: body.indicatorTier,
              indicatorValueType: body.indicatorValueType,
            });
          }
          const created = await createFlagshipKpi(flagshipId, body);
          next = { ...row, kpiId: created.kpiId };
        }
        setPendingKpis((prev) => [...prev, next]);
      } else {
        const previous = pendingKpis[editing];
        if (flagshipId && previous?.kpiId) {
          await updateFlagshipKpi(flagshipId, previous.kpiId, body);
        }
        const next = { ...row, kpiId: previous?.kpiId };
        setPendingKpis((prev) => prev.map((item, index) => (index === editing ? next : item)));
      }
      clearKpiForm();
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not save that KPI.");
    } finally {
      setSavingKey(null);
    }
  }

  async function removeKpiEntry(index: number) {
    const row = pendingKpis[index];
    if (!row) return;
    const flagshipId = existingFlagshipId();
    setSavingKey(`kpi-delete-${index}`);
    try {
      if (flagshipId && row.kpiId) await deleteFlagshipKpi(flagshipId, row.kpiId);
      setPendingKpis((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
      if (editingKpi === index) clearKpiForm();
      else if (editingKpi != null && editingKpi > index) setEditingKpi(editingKpi - 1);
      if (flagshipId) await publishFlagship(flagshipId);
    } catch (error) {
      childError(error, "Could not delete that KPI.");
    } finally {
      setSavingKey(null);
    }
  }

  function editKpiEntry(index: number) {
    const row = pendingKpis[index];
    if (!row) return;
    setEditingKpi(index);
    setKpiIndicatorName(row.indicatorName);
    setKpiIndicatorTier(row.indicatorTier);
    setKpiValueType(row.indicatorValueType);
    setKpiBaselineValue(row.baselineValue == null ? "" : String(row.baselineValue));
    setKpiTargetValue(row.targetValue == null ? "" : String(row.targetValue));
    setKpiActualValue(row.actualValue == null ? "" : String(row.actualValue));
  }

  function buildFlagshipPayload(): CreateFlagshipRequest {
    return buildCreateFlagshipRequest({
      flagshipName,
      flagshipCode,
      flagshipCluster,
      status: flagshipStatus,
      description,
      primaryValueChain: valueChainItems.join(", ") || primaryValueChain,
      startDate: formatDateValue(startDate),
      endDate: formatDateValue(endDate),
      implementingAgency,
      targetYouthCount,
      budgetTotalRwf,
      funders: funderNames.join(", ") || undefined,
    });
  }

  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [serverFlagshipId, setServerFlagshipId] = useState<number | undefined>();

  function draftExtras(body: CreateFlagshipRequest, createdEntityId?: number) {
    return {
      payload: body,
      pendingKpis,
      pendingInvestments: collectInvestments(),
      pendingLocations: collectLocations(),
      ...(createdEntityId ? { createdEntityId } : {}),
    };
  }

  async function rememberDraft(body: CreateFlagshipRequest, createdEntityId?: number) {
    const extras = draftExtras(body, createdEntityId);
      if (draftId) {
      await updateDraft(draftId, extras);
      } else {
      await createFlagshipDraft(body, extras.pendingKpis, {
        pendingInvestments: extras.pendingInvestments,
        pendingLocations: extras.pendingLocations,
        createdEntityId,
      });
    }
  }

  async function handleSaveDraft() {
    setIsSavingDraft(true);
    try {
      await rememberDraft(buildFlagshipPayload(), draftData?.createdEntityId);
      showDraftSavedToast();
      navigate(returnTo, { viewTransition: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save draft");
    } finally {
      setIsSavingDraft(false);
    }
  }

  async function handleSubmit() {
    if (!flagshipName.trim() || !flagshipCode.trim() || !flagshipCluster || !flagshipStatus) {
      setSubmitError("Complete required fields on Basic Flagship Details (name, code, cluster, status).");
      setCurrentStep(0);
      return;
    }

    setSubmitError(null);
    setIsSubmittingForm(true);
    const body = buildFlagshipPayload();
    const kpis = [...pendingKpis];
    const investmentRows = collectInvestments();
    const locationRows = collectLocations();
    setInvestments(investmentRows);
    setLocations(locationRows);
    setInvestmentAmount("");
    setInvestmentFunderId("");
    setInvestmentDate(null);
    setLocation(DEFAULT_LOCATION);
    setLocationLabel("");
    let flagshipId = isUpdateMode ? editId : serverFlagshipId;
    let kpiIndex = 0;
    let investmentIndex = 0;
    let locationIndex = 0;

    try {
      if (isUpdateMode) {
      const saved = await saveMutation.mutateAsync(body);
        flagshipId = saved.flagshipId;
      } else if (flagshipId) {
        const saved = await updateFlagship(flagshipId, body);
        flagshipId = saved.flagshipId;
      } else {
        const saved = await saveMutation.mutateAsync(body);
        flagshipId = saved.flagshipId;
        setServerFlagshipId(flagshipId);
      }

      if (flagshipId) {
        for (; kpiIndex < kpis.length; kpiIndex++) {
          const row = kpis[kpiIndex];
          const { displayLabel: _displayLabel, kpiId, ...kpiBody } = row;
          if (kpiId) {
            if (editingKpi === kpiIndex) await updateFlagshipKpi(flagshipId, kpiId, kpiBody);
            continue;
          }
          await ensureFlagshipKpiDefinition(body.flagshipCode, {
            indicatorName: kpiBody.indicatorName,
            indicatorTier: kpiBody.indicatorTier,
            indicatorValueType: kpiBody.indicatorValueType,
          });
          await createFlagshipKpi(flagshipId, kpiBody);
        }
        for (; investmentIndex < investmentRows.length; investmentIndex++) {
          const row = investmentRows[investmentIndex];
          const { displayLabel: _displayLabel, investmentId, funderName: _funderName, ...investmentBody } = row;
          if (investmentId) {
            if (editingInvestment === investmentIndex) await updateFlagshipInvestment(flagshipId, investmentId, investmentBody);
            continue;
          }
          await createFlagshipInvestment(flagshipId, investmentBody);
        }
        for (; locationIndex < locationRows.length; locationIndex++) {
          const row = locationRows[locationIndex];
          const { displayLabel: _displayLabel, locationId, siteLabel: _siteLabel, ...locationBody } = row;
          if (locationId) {
            if (editingLocation === locationIndex) await updateFlagshipLocation(flagshipId, locationId, locationBody);
            continue;
          }
          await createFlagshipLocation(flagshipId, locationBody);
        }
        const progressRows = (() => {
          const drafted = draftProgressEntry();
          if (!drafted) return progressEntries;
          const index = progressEntries.findIndex(
            (entry) => entry.year === drafted.year && entry.reportingPeriod === drafted.reportingPeriod,
          );
          if (index < 0) return [drafted, ...progressEntries];
          return progressEntries.map((entry, entryIndex) => (entryIndex === index ? drafted : entry));
        })();
        const savedProgress: PendingProgress[] = [];
        for (const entry of progressRows) {
          savedProgress.push(await persistProgressEntry(flagshipId, entry));
        }
        setProgressEntries(savedProgress);
        clearProgressForm();
      }

      if (flagshipId) await publishFlagship(flagshipId);
      if (draftId) void deleteDraft(draftId);
      navigate(
        isUpdateMode ? returnTo : `/me/flagships/${flagshipId}`,
        { viewTransition: true },
      );
    } catch (error) {
      if (!isUpdateMode) {
        const remainingKpis = kpis.slice(kpiIndex);
        const remainingInvestments = investmentRows.slice(investmentIndex);
        const remainingLocations = locationRows.slice(locationIndex);
        setPendingKpis(remainingKpis);
        setInvestments(remainingInvestments);
        setLocations(remainingLocations);
        if (flagshipId) setServerFlagshipId(flagshipId);
        const remaining = {
          payload: body,
          pendingKpis: remainingKpis,
          pendingInvestments: remainingInvestments,
          pendingLocations: remainingLocations,
          ...(flagshipId ? { createdEntityId: flagshipId } : {}),
        };
        if (isNetworkError(error) || flagshipId) {
          void (draftId ? updateDraft(draftId, remaining) : createFlagshipDraft(body, remaining.pendingKpis, {
            pendingInvestments: remaining.pendingInvestments,
            pendingLocations: remaining.pendingLocations,
            createdEntityId: flagshipId,
          }));
        }
      if (isNetworkError(error)) {
        showDraftSavedToast();
        navigate(returnTo, { viewTransition: true });
        return;
        }
      }
      if (error instanceof ApiError) {
        setSubmitError(formatApiErrorMessage(error.message));
      } else if (error instanceof Error) {
        setSubmitError(error.message || "Failed to save flagship");
      } else {
        setSubmitError("Failed to save flagship");
      }
    } finally {
      setIsSubmittingForm(false);
    }
  }

  const selectOptions = (apiOptions: typeof clusterOptions, loading: boolean) => {
    if (loading) return [{ label: "Loading…", value: "" }];
    if (apiOptions.length === 0) return NO_DATA_OPTIONS;
    return apiOptions;
  };

  if ((isUpdateMode && detailLoading) || (draftId && draftLoading)) {
    return <FormPageSkeleton />;
  }

  return (
    <div className="flex flex-col gap-5 w-full min-w-0">
      <PageTitleCard
        title={isUpdateMode ? "Update Flagship" : "Flagship Projects Management"}
        actionSlot={
          <div className="flex gap-3">
            {isUpdateMode && progressEntries.length === 0 ? (
              <Button
                variant="outline"
                className="!rounded-3xl !border-(--accent) !font-semibold !text-(--accent)"
                onPress={() => setCurrentStep(STEPS.length - 1)}
              >
                Add progress
              </Button>
            ) : null}
            {isUpdateMode ? null : (
            <Button variant="outline" className="!rounded-3xl font-medium shrink-0" onPress={() => setImportOpen(true)}>
              <IconFileImport size={16} />
              Import
            </Button>
            )}
          </div>
        }
      />
      {isUpdateMode ? null : (
        <FlagshipImportDialog isOpen={importOpen} onClose={() => setImportOpen(false)} flagshipsPath="/me/flagships" />
      )}

      {isUpdateMode && detailError ? (
        <p className="rounded-lg border border-(--danger) bg-(--danger)/10 px-4 py-3 text-sm text-(--danger)">
          Could not load flagship details for editing.
        </p>
      ) : null}

      {lookupsError || kpiLookupsError ? (
        <p className="rounded-lg border border-(--danger) bg-(--danger)/10 px-4 py-3 text-sm text-(--danger)">
          Could not load form options. Check that you are logged in and try again.
        </p>
      ) : null}

      {submitError ? (
        <p className="rounded-lg border border-(--danger) bg-(--danger)/10 px-4 py-3 text-sm text-(--danger)">
          {submitError}
        </p>
      ) : null}

      <Stepper
          steps={STEPS}
          currentStep={currentStep}
          onBack={() => {
            if (currentStep === 0) navigate(returnTo, { viewTransition: true });
            else setCurrentStep((s) => s - 1);
          }}
          onNext={goNext}
          onSkip={() => setCurrentStep((s) => s + 1)}
          onSubmit={handleSubmit}
          onSaveDraft={handleSaveDraft}
          isSavingDraft={isSavingDraft}
          stepHasValue={stepHasValue}
          isSubmitting={isSubmittingForm}
          isNextDisabled={lookupsLoading && currentStep === 0}
        >
          <Form className="w-full" onSubmit={(e) => { e.preventDefault(); goNext(); }}>
            <Fieldset className="w-full border-none p-0">
              <FieldGroup className="grid w-full items-start gap-x-6 gap-y-5 sm:grid-cols-10">
                {currentStep === 0 ? (
                  <>
                    <AppTextField
                      name="flagshipName"
                      label="Flagship Name"
                      placeholder="Full program name"
                      className="sm:col-span-5 w-full"
                      value={flagshipName}
                      onChange={setFlagshipName}
                      isRequired
                    />
                    <AppTextField
                      name="flagshipCode"
                      label="Flagship Code"
                      placeholder="e.g., YEPA"
                      className="sm:col-span-5 w-full"
                      value={flagshipCode}
                      onChange={setFlagshipCode}
                      isRequired
                      isDisabled={isUpdateMode}
                    />
                    <AppSelect
                      name="flagshipCluster"
                      label="Flagship Cluster"
                      placeholder="Select cluster"
                      className="sm:col-span-5 w-full"
                      selectedKey={flagshipCluster}
                      onSelectionChange={setFlagshipCluster}
                      options={selectOptions(withSavedOption(clusterOptions, [flagshipCluster]), lookupsLoading)}
                      isRequired
                      isDisabled={lookupsLoading}
                    />
                    <div className="self-start sm:col-span-5">
                      <ChipField
                        label="Value chain"
                        items={valueChainItems}
                        options={withSavedOption(valueChainOptions, valueChainItems)}
                        disabled={lookupsLoading || !flagshipCluster}
                        placeholder={flagshipCluster ? "Add a value chain" : "Select cluster first"}
                        onAdd={(value) => {
                          const next = alignLookup(value, valueChainOptions) || value;
                          if (!next || valueChainItems.some((item) => item.localeCompare(next, undefined, { sensitivity: "accent" }) === 0)) return;
                          setValueChainItems((items) => [...items, next]);
                        }}
                        onRemove={(index) => setValueChainItems((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                      />
                    </div>
                    <AppTextarea
                      name="description"
                      label="Description"
                      placeholder="Narrative description of the program"
                      className="sm:col-span-5 w-full self-start"
                      rows={2}
                      value={description}
                      onChange={setDescription}
                    />
                    <div className="grid w-full grid-cols-1 items-start gap-4 self-start sm:col-span-5 sm:grid-cols-2">
                    <AppDate
                      name="startDate"
                      label="Start Date"
                        className="min-w-0 w-full"
                      value={startDate}
                      onChange={setStartDate}
                    />
                    <AppDate
                      name="endDate"
                      label="End Date"
                        className="min-w-0 w-full"
                      value={endDate}
                      onChange={setEndDate}
                    />
                    </div>
                    <AppSelect
                      name="implementingAgency"
                      label="Implementing Agency"
                      placeholder="Select agency (optional)"
                      className="sm:col-span-5 w-full"
                      selectedKey={implementingAgency}
                      onSelectionChange={setImplementingAgency}
                      options={selectOptions(withSavedOption(implementingAgencyOptions, [implementingAgency]), lookupsLoading)}
                      isDisabled={lookupsLoading}
                    />
                    <div className="self-start sm:col-span-5">
                      <ChipField
                        label="Funders"
                        items={funderNames}
                        options={withSavedOption(funderOptions, funderNames)}
                        disabled={lookupsLoading}
                        placeholder="Add a funder"
                        onAdd={(value) => {
                          const next = alignLookup(value, funderOptions) || value;
                          if (!next || funderNames.some((item) => item.localeCompare(next, undefined, { sensitivity: "accent" }) === 0)) return;
                          setFunderNames((items) => [...items, next]);
                        }}
                        onRemove={(index) => setFunderNames((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                      />
                    </div>
                    <AppTextField
                      name="targetYouthCount"
                      label="Target Youth Count"
                      type="number"
                      placeholder="0"
                      className="sm:col-span-5 w-full"
                      value={targetYouthCount}
                      onChange={setTargetYouthCount}
                      min={1}
                      step={1}
                    />
                    <AppTextField
                      name="budgetTotalRwf"
                      label="Budget Total (RWF)"
                      placeholder="Minimum 1"
                      className="sm:col-span-5 w-full"
                      value={budgetTotalRwf}
                      onChange={setBudgetTotalRwf}
                      inputMode="numeric"
                    />
                    <AppSelect
                      name="status"
                      label="Status"
                      placeholder="Select status"
                      className="sm:col-span-5 w-full"
                      selectedKey={flagshipStatus}
                      onSelectionChange={setFlagshipStatus}
                      options={selectOptions(withSavedOption(statusOptions, [flagshipStatus]), lookupsLoading)}
                      isRequired
                      isDisabled={lookupsLoading}
                    />
                  </>
                ) : null}

                {currentStep === 1 ? (
                  <>
                    <div className="grid w-full grid-cols-1 items-start gap-4 self-start sm:col-span-5 sm:grid-cols-[minmax(0,1fr)_9rem]">
                    <AppTextField
                      name="investmentAmount"
                      label="Investment Amount"
                      placeholder="0"
                        className="min-w-0 w-full"
                      value={investmentAmount}
                      onChange={setInvestmentAmount}
                      inputMode="decimal"
                      isRequired
                    />
                    <AppSelect
                      name="investmentCurrency"
                      label="Currency"
                        placeholder="RWF"
                        className="min-w-0 w-full"
                      selectedKey={investmentCurrency}
                      onSelectionChange={setInvestmentCurrency}
                        options={selectOptions(
                          currencyOptions.map((option) => ({
                            ...option,
                            label: ({ RWF: "RWF", USD: "$ (dollars)", EUR: "€ (euro)", GBP: "£ (pound)" } as Record<string, string>)[option.value] ?? option.value,
                          })),
                          lookupsLoading,
                        )}
                      isRequired
                      isDisabled={lookupsLoading}
                    />
                    </div>
                    <AppDate
                      name="investmentDate"
                      label="Investment Date"
                      className="w-full self-start sm:col-span-5"
                      value={investmentDate}
                      onChange={setInvestmentDate}
                    />
                    <AppSelect
                      name="investmentDisbursementType"
                      label="Disbursement Type"
                      placeholder="Select disbursement type"
                      className="w-full self-start sm:col-span-5"
                      selectedKey={investmentDisbursementType}
                      onSelectionChange={setInvestmentDisbursementType}
                      options={selectOptions(disbursementTypeOptions, lookupsLoading)}
                      isDisabled={lookupsLoading}
                    />
                    <div className="grid w-full grid-cols-1 items-start gap-4 self-start sm:col-span-5 sm:grid-cols-2">
                      <AppSelect
                        name="investmentSourceType"
                        label="Source Type"
                        placeholder="Select source type"
                        className="min-w-0 w-full"
                        selectedKey={investmentSourceType}
                        onSelectionChange={setInvestmentSourceType}
                        options={selectOptions(sourceTypeOptions, lookupsLoading)}
                        isRequired
                        isDisabled={lookupsLoading}
                      />
                      <AppSelect
                        name="investmentFunderId"
                        label="Funder"
                        placeholder="Select funder"
                        className="min-w-0 w-full"
                        selectedKey={investmentFunderId}
                        onSelectionChange={setInvestmentFunderId}
                        options={selectOptions(funderIdOptions, lookupsLoading)}
                        isRequired
                        isDisabled={lookupsLoading}
                      />
                    </div>
                    <div className="sm:col-span-10 -mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        className="!h-8 !min-h-0 gap-1 !bg-transparent !px-1 !font-bold text-(--accent)"
                        onPress={addInvestmentEntry}
                        isPending={savingKey === "investment"}
                        isDisabled={savingKey != null && savingKey !== "investment"}
                      >
                        {({ isPending }) => (
                          <>
                            {isPending ? <Spinner color="current" size="sm" /> : <IconPlus size={16} stroke={2.5} />}
                            {isPending ? "Saving..." : editingInvestment == null ? "Add new investment" : "Save investment"}
                          </>
                        )}
                      </Button>
                    </div>
                    {investments.length > 0 ? (
                      <div className="sm:col-span-10 space-y-2">
                        {investments.map((entry, index) => (
                          <div key={`${entry.displayLabel}-${index}`} className="flex items-start justify-between gap-3">
                            <p className="text-sm text-(--foreground-700)">
                              {index + 1}. {entry.displayLabel}
                            </p>
                            <div className="flex shrink-0 items-center">
                              <Button type="button" variant="ghost" className="!h-8 !min-h-0 !px-2" onPress={() => editInvestmentEntry(index)}>
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="!h-8 !min-h-0 gap-1 !px-2 text-(--danger)"
                                onPress={() => void removeInvestmentEntry(index)}
                                isPending={savingKey === `investment-delete-${index}`}
                                isDisabled={savingKey != null && savingKey !== `investment-delete-${index}`}
                              >
                                {({ isPending }) => (
                                  <>
                                    {isPending ? <Spinner color="current" size="sm" /> : null}
                                    {isPending ? "Deleting..." : "Delete"}
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : null}

                {currentStep === 2 ? (
                  <>
                    {definitionsEmpty ? (
                      <p className="sm:col-span-10 text-sm text-(--foreground-600)">
                        This flagship code has no saved indicators yet. Enter one below and it is saved with the flagship.
                      </p>
                    ) : null}
                    {definitionsEmpty ? (
                      <AppTextField
                        name="kpiIndicatorName"
                        label="KPI Indicator Name"
                        placeholder="Jobs created"
                        className="sm:col-span-5 w-full"
                        value={kpiIndicatorName}
                        onChange={setKpiIndicatorName}
                        isRequired
                        isDisabled={!hasFlagshipCodeForKpi}
                      />
                    ) : (
                    <AppSelect
                      name="kpiIndicatorName"
                      label="KPI Indicator Name"
                      placeholder={
                        hasFlagshipCodeForKpi ? "Select approved KPI name" : "Enter flagship code first"
                      }
                      className="sm:col-span-5 w-full"
                      selectedKey={kpiIndicatorName}
                      onSelectionChange={handleKpiIndicatorChange}
                        options={selectOptions(kpiIndicatorOptions.filter((option) => !PROGRESS_INDICATORS.has(option.value)), kpiLookupsLoading)}
                      isRequired
                        isDisabled={!hasFlagshipCodeForKpi || kpiLookupsLoading}
                      />
                    )}
                    {definitionsEmpty ? (
                      <AppSelect
                        name="kpiIndicatorTier"
                        label="Indicator Tier"
                        placeholder="Select tier"
                        className="sm:col-span-5 w-full"
                        selectedKey={kpiIndicatorTier}
                        onSelectionChange={setKpiIndicatorTier}
                        options={selectOptions(tierOptions, kpiLookupsLoading)}
                        isRequired
                        isDisabled={!hasFlagshipCodeForKpi || kpiLookupsLoading}
                      />
                    ) : (
                    <AppTextField
                      name="kpiIndicatorTier"
                      label="Indicator Tier"
                      placeholder="Set automatically from indicator"
                      className="sm:col-span-5 w-full"
                      value={tierLabels.get(kpiIndicatorTier) ?? kpiIndicatorTier}
                      onChange={() => {}}
                      isDisabled
                    />
                    )}
                    {definitionsEmpty ? (
                      <AppSelect
                        name="kpiValueType"
                        label="Indicator Value Type"
                        placeholder="Select value type"
                        className="sm:col-span-5 w-full"
                        selectedKey={kpiValueType}
                        onSelectionChange={setKpiValueType}
                        options={selectOptions(valueTypeOptions, kpiLookupsLoading)}
                        isRequired
                        isDisabled={!hasFlagshipCodeForKpi || kpiLookupsLoading}
                      />
                    ) : (
                    <AppTextField
                      name="kpiValueType"
                      label="Indicator Value Type"
                      placeholder="Set automatically from indicator"
                      className="sm:col-span-5 w-full"
                      value={valueTypeLabels.get(kpiValueType) ?? kpiValueType}
                      onChange={() => {}}
                      isDisabled
                    />
                    )}
                    <AppTextField
                      name="kpiBaselineValue"
                      label="Baseline Value"
                      type="number"
                      placeholder="0"
                      className="sm:col-span-5 w-full"
                      value={kpiBaselineValue}
                      onChange={setKpiBaselineValue}
                      min={0}
                      step={0.01}
                    />
                    <AppTextField
                      name="kpiTargetValue"
                      label="Target Value"
                      type="number"
                      placeholder="0"
                      className="sm:col-span-5 w-full"
                      value={kpiTargetValue}
                      onChange={setKpiTargetValue}
                      min={0}
                      step={0.01}
                    />
                    <AppTextField
                      name="kpiActualValue"
                      label="Actual Value"
                      type="number"
                      placeholder="0"
                      className="sm:col-span-5 w-full"
                      value={kpiActualValue}
                      onChange={setKpiActualValue}
                      min={0}
                      step={0.01}
                    />
                    <div className="sm:col-span-10 -mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        className="!h-8 !min-h-0 gap-1 !bg-transparent !px-1 !font-bold text-(--accent)"
                        onPress={addKpiEntry}
                        isPending={savingKey === "kpi"}
                        isDisabled={savingKey != null && savingKey !== "kpi"}
                      >
                        {({ isPending }) => (
                          <>
                            {isPending ? <Spinner color="current" size="sm" /> : <IconPlus size={16} stroke={2.5} />}
                            {isPending ? "Saving..." : editingKpi == null ? "Add new KPI" : "Save KPI"}
                          </>
                        )}
                      </Button>
                    </div>
                    {pendingKpis.length > 0 ? (
                      <div className="sm:col-span-10 space-y-2">
                        {pendingKpis.map((entry, index) => (
                          <div key={`${entry.indicatorName}-${entry.year}-${entry.reportingPeriod}-${index}`} className="flex items-start justify-between gap-3">
                            <p className="text-sm text-(--foreground-700)">
                              {index + 1}. {entry.displayLabel} — {entry.year} {entry.reportingPeriod}
                            </p>
                            <div className="flex shrink-0 items-center">
                              <Button type="button" variant="ghost" className="!h-8 !min-h-0 !px-2" onPress={() => editKpiEntry(index)}>
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="!h-8 !min-h-0 gap-1 !px-2 text-(--danger)"
                                onPress={() => void removeKpiEntry(index)}
                                isPending={savingKey === `kpi-delete-${index}`}
                                isDisabled={savingKey != null && savingKey !== `kpi-delete-${index}`}
                              >
                                {({ isPending }) => (
                                  <>
                                    {isPending ? <Spinner color="current" size="sm" /> : null}
                                    {isPending ? "Deleting..." : "Delete"}
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : null}

                {currentStep === 3 ? (
                  <>
                    <div className="sm:col-span-10">
                      <span className="mb-2 block text-sm font-medium text-(--foreground)">
                        Flagship Location
                      </span>
                      <RwandaLocationSelector value={location} onChange={setLocation} />
                    </div>
                    <AppTextField
                      name="locationLabel"
                      label="Location Label"
                      placeholder="Optional site label for this location"
                      className="sm:col-span-10 w-full"
                      value={locationLabel}
                      onChange={setLocationLabel}
                    />
                    <div className="sm:col-span-10 -mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        className="!h-8 !min-h-0 gap-1 !bg-transparent !px-1 !font-bold text-(--accent)"
                        onPress={addLocationEntry}
                        isPending={savingKey === "location"}
                        isDisabled={savingKey != null && savingKey !== "location"}
                      >
                        {({ isPending }) => (
                          <>
                            {isPending ? <Spinner color="current" size="sm" /> : <IconPlus size={16} stroke={2.5} />}
                            {isPending ? "Saving..." : editingLocation == null ? "Add new location" : "Save location"}
                          </>
                        )}
                      </Button>
                    </div>
                    {locations.length > 0 ? (
                      <div className="sm:col-span-10 space-y-2">
                        {locations.map((entry, index) => (
                          <div key={`${entry.displayLabel}-${index}`} className="flex items-start justify-between gap-3">
                            <p className="text-sm text-(--foreground-700)">
                              {index + 1}. {entry.displayLabel}
                            </p>
                            <div className="flex shrink-0 items-center">
                              <Button type="button" variant="ghost" className="!h-8 !min-h-0 !px-2" onPress={() => editLocationEntry(index)}>
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="!h-8 !min-h-0 gap-1 !px-2 text-(--danger)"
                                onPress={() => void removeLocationEntry(index)}
                                isPending={savingKey === `location-delete-${index}`}
                                isDisabled={savingKey != null && savingKey !== `location-delete-${index}`}
                              >
                                {({ isPending }) => (
                                  <>
                                    {isPending ? <Spinner color="current" size="sm" /> : null}
                                    {isPending ? "Deleting..." : "Delete"}
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                ) : null}
              </FieldGroup>
            </Fieldset>
          </Form>

                {currentStep === 4 ? (
                  <div className="flex flex-col gap-5">
                    {progressEntries.length === 0 || editingProgress != null ? (
                      <>
                        <AppTextarea
                          name="progressSummary"
                          label="Progress summary"
                          placeholder="Short summary of progress so far"
                          className="w-full"
                          rows={3}
                          value={progressSummary}
                          onChange={setProgressSummary}
                        />
                        <AppTextarea
                          name="progressNote"
                          label="Progress note"
                          placeholder="What happened this quarter"
                          className="w-full"
                          rows={4}
                          value={progressNote}
                          onChange={setProgressNote}
                        />
                        <AppTextarea
                          name="progressAction"
                          label="Action to be done"
                          placeholder="What still needs to be done"
                          className="w-full"
                          rows={3}
                          value={progressAction}
                          onChange={setProgressAction}
                        />
                        <div className="-mt-2 flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            className="!h-8 !min-h-0 gap-1 !bg-transparent !px-1 !font-bold text-(--accent)"
                            onPress={() => void addProgressEntry()}
                            isPending={savingKey === "progress"}
                            isDisabled={savingKey != null && savingKey !== "progress"}
                          >
                            {({ isPending }) => (
                              <>
                                {isPending ? <Spinner color="current" size="sm" /> : editingProgress == null ? <IconPlus size={16} stroke={2.5} /> : null}
                                {isPending ? "Saving..." : editingProgress == null ? "Add progress" : "Save progress"}
                              </>
                            )}
                          </Button>
                        </div>
                      </>
                    ) : null}
                    {progressEntries.length > 0 && editingProgress == null ? (
                      <div className="space-y-4">
                        {progressEntries.map((entry, index) => (
                          <div key={`${entry.year}-${entry.reportingPeriod}`} className="flex items-start justify-between gap-3">
                            <div className="space-y-3 text-sm text-(--foreground)">
                              {entry.summary ? (
                                <p><span className="font-semibold">Progress summary. </span>{entry.summary}</p>
                              ) : null}
                              {entry.note ? (
                                <p><span className="font-semibold">Progress note ({entry.year} · {entry.reportingPeriod}). </span>{entry.note}</p>
                              ) : null}
                              {entry.action ? (
                                <p><span className="font-semibold">Action to be done. </span>{entry.action}</p>
                              ) : null}
                            </div>
                            <div className="flex shrink-0 items-center">
                              <Button type="button" variant="ghost" className="!h-8 !min-h-0 !px-2" onPress={() => editProgressEntry(index)}>
                                Update
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="!h-8 !min-h-0 gap-1 !px-2 text-(--danger)"
                                onPress={() => void removeProgressEntry(index)}
                                isPending={savingKey === `progress-delete-${index}`}
                                isDisabled={savingKey != null && savingKey !== `progress-delete-${index}`}
                              >
                                {({ isPending }) => (
                                  <>
                                    {isPending ? <Spinner color="current" size="sm" /> : null}
                                    {isPending ? "Deleting..." : "Delete"}
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                ) : null}
        </Stepper>
    </div>
  );
}
