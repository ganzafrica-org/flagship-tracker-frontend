import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { IconDownload, IconHomeFilled, IconLayoutGrid, IconTable } from "@tabler/icons-react";
import { Button, Dropdown, Label } from "@heroui/react";

import FlagshipsList, { FlagshipStatusBadge, FunderAvatars, type FlagshipCardItem } from "~/components/pages/flagships/flagships-list";
import { ContentTab } from "~/components/content-tab";
import { notifySpreadsheetImport } from "~/components/excel-import-button";
import { toast } from "~/components/app-alert";
import { exportTable, type ExportFormat, type ExportTableOptions } from "~/lib/export/table-export";
import { parseSpreadsheet, SPREADSHEET_ACCEPT, type SpreadsheetRow } from "~/lib/spreadsheet";
import { PageTitleCard } from "~/components/page-title-card";
import AppAlertDialog from "~/components/app-alert-dialog";
import { importFlagshipsFromSheet } from "~/lib/entity-imports";
import { CardGridSkeleton } from "~/components/app-skeleton";
import TableComponent from "~/components/table-component";
import DraftsTabContent from "~/components/offline-drafts/drafts-tab-content";
import { TargetScopeFilter } from "~/components/target-scope-filter";
import { readTargetScope, withTargetScope, writeTargetScope, type TargetScope } from "~/lib/target-scope";
import { ApiError } from "~/lib/api";
import { formatApiErrorMessage } from "~/lib/api-errors";
import { flagshipSummaryQueryOptions } from "~/lib/queries/visualizations";
import { buildFlagshipsExportData } from "~/lib/flagship-details";
import {
  buildFlagshipTableRows,
  deleteFlagship,
  filterFlagshipsByStatusTab,
  flagshipQueryOptions,
  flagshipsQueryOptions,
  mapFlagshipCard,
  FLAGSHIP_STATUS_TAB_ITEMS,
  type FlagshipStatusTab,
  type FundingContribution,
} from "~/lib/queries/flagships";

const FLAGSHIP_TABLE_COLUMNS = [
  { key: "id", label: "#" },
  { key: "projectName", label: "Flagship Name" },
  { key: "valueChain", label: "Value Chain" },
  { key: "totalBudget", label: "Total Budget" },
  { key: "jobsCreated", label: "Jobs Created" },
  { key: "funders", label: "Funders" },
  { key: "status", label: "Status", width: "130px" },
  { key: "action", label: "Action" },
] as const;

export interface FlagshipsIndexPageProps {
  title: string;
  /** Base path without trailing slash, e.g. `/me/flagships` */
  basePath: string;
  addFlagshipPath?: string;
  actionLabel?: string;
  /** M&E only: adds a "Draft" tab showing locally-saved offline flagship submissions. */
  showDraftTab?: boolean;
}

type FlagshipViewTab = FlagshipStatusTab | "draft";

export default function FlagshipsIndexPage({
  title,
  basePath,
  addFlagshipPath,
  actionLabel = "Add Flagship",
}: FlagshipsIndexPageProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<FlagshipViewTab>("all");
  const tabItems = FLAGSHIP_STATUS_TAB_ITEMS;
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [targetScope, setTargetScope] = useState<TargetScope>(() => readTargetScope());
  const [listError, setListError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<{ flagshipId: number; projectName: string } | null>(null);

  const { data: flagships = [], isLoading, isError, error } = useQuery(flagshipsQueryOptions);
  // Card figures come from mv_flagship_summary; funders still come from the flagship list.
  const { data: summaryRows = [], isLoading: summaryLoading } = useQuery(flagshipSummaryQueryOptions);

  const deleteMutation = useMutation({
    mutationFn: deleteFlagship,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: flagshipsQueryOptions.queryKey });
      void queryClient.invalidateQueries({ queryKey: flagshipSummaryQueryOptions.queryKey });
      setToDelete(null);
      setListError(null);
    },
    onError: (err: Error) => {
      setListError(
        err instanceof ApiError ? formatApiErrorMessage(err.message) : err.message || "Failed to delete flagship",
      );
    },
  });

  const filteredFlagships = useMemo(
    () =>
      [...filterFlagshipsByStatusTab(flagships, activeTab === "draft" ? "all" : activeTab)].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
      ),
    [activeTab, flagships],
  );

  const summaryById = useMemo(() => new Map(summaryRows.map((r) => [r.flagshipId, r])), [summaryRows]);

  const flagshipCards: FlagshipCardItem[] = useMemo(
    () =>
      filteredFlagships.map((item, index) => ({
        ...mapFlagshipCard(item, index, summaryById.get(item.flagshipId), targetScope),
        icon: <IconHomeFilled size={18} />,
      })),
    [filteredFlagships, summaryById, targetScope],
  );

  const flagshipRows = useMemo(
    () => buildFlagshipTableRows(filteredFlagships, summaryById, targetScope),
    [filteredFlagships, summaryById, targetScope],
  );

  function changeTargetScope(next: TargetScope) {
    writeTargetScope(next);
    setTargetScope(next);
  }

  function handleDelete(row: { flagshipId: number; projectName: string }) {
    setListError(null);
    setToDelete(row);
  }

  const tableActions = (row: { id: number; flagshipId: number; projectName: string }) => [
    {
      label: "View Details",
      onClick: () => navigate(withTargetScope(`${basePath}/${row.flagshipId}`, targetScope), { viewTransition: true }),
    },
    ...(addFlagshipPath
      ? [
          {
            label: "Update",
            onClick: () =>
              navigate(
                `${addFlagshipPath}?editId=${encodeURIComponent(String(row.flagshipId))}&returnTo=${encodeURIComponent(basePath)}`,
                { viewTransition: true },
              ),
          },
          {
            label: "Delete",
            onClick: () => handleDelete(row),
            color: "danger" as const,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 w-full min-w-0">
      <PageTitleCard
        title={title}
        actionSlot={
          <div className="flex gap-3">
            <FlagshipDataMenu
              canImport={Boolean(addFlagshipPath)}
              exportDisabled={flagshipRows.length === 0}
              getExportOptions={() => ({
                title: "List of Flagships",
                fileBase: "flagships",
                ...buildFlagshipsExportData(filteredFlagships),
              })}
              onImport={async (rows) => {
                const outcome = await importFlagshipsFromSheet(rows);
                void queryClient.invalidateQueries({ queryKey: flagshipsQueryOptions.queryKey });
                setListError(outcome.errors.length ? outcome.errors.slice(0, 6).join(" ") : null);
                notifySpreadsheetImport(outcome, outcome.created === 1 ? "flagship" : "flagships");
              }}
            />
            {addFlagshipPath ? (
              <Button
                variant="primary"
                className="!rounded-3xl font-medium"
                onPress={() => navigate(addFlagshipPath, { viewTransition: true })}
              >
                {actionLabel}
              </Button>
            ) : null}
          </div>
        }
      />
      <ContentTab
        items={tabItems}
        activeId={activeTab}
        onChange={(id) => setActiveTab(id as FlagshipViewTab)}
        endSlot={
          activeTab === "draft" ? null : (
          <div className="flex items-center gap-2">
            <TargetScopeFilter value={targetScope} onChange={changeTargetScope} />
          <Button
            isIconOnly
            variant={viewMode === "table" ? "primary" : "outline"}
            aria-label={viewMode === "table" ? "Switch to card view" : "Switch to table view"}
            onPress={() => setViewMode((prev) => (prev === "cards" ? "table" : "cards"))}
          >
            {viewMode === "table" ? <IconLayoutGrid size={18} /> : <IconTable size={18} />}
          </Button>
          </div>
          )
        }
      />
      {listError ? (
        <p className="rounded-lg border border-(--danger) bg-(--danger)/10 px-4 py-3 text-sm text-(--danger)">
          {listError}
        </p>
      ) : null}
      {activeTab === "draft" ? (
        <DraftsTabContent entityType="flagship" editPath={addFlagshipPath ?? "/me/flagships/add-flagship"} />
      ) : isError ? (
        <p className="text-sm text-danger py-8 text-center">
          {error instanceof Error ? error.message : "Failed to load flagships."}
        </p>
      ) : viewMode === "cards" ? (
        isLoading || summaryLoading ? (
          <CardGridSkeleton />
        ) : (
        <FlagshipsList
          items={flagshipCards}
          className="w-full"
          onPrefetch={(item) => {
            void queryClient.prefetchQuery(flagshipQueryOptions(item.id));
          }}
          onViewMore={(item) => navigate(withTargetScope(`${basePath}/${item.id}`, targetScope), { viewTransition: true })}
        />
        )
      ) : (
        <TableComponent
          tableSectionTitle="List of Flagships"
          tableAriaLabel="Flagships table"
          rows={flagshipRows as unknown as Record<string, unknown>[] & { id: number }[]}
          loading={isLoading || summaryLoading}
          emptyMessage="No flagships yet"
          searchPlaceholder="Search by project, code, cluster, value chain, status…"
          searchKeys={["projectName", "valueChain", "code", "cluster", "status"]}
          columns={[...FLAGSHIP_TABLE_COLUMNS]}
          minTableWidthClassName="min-w-[1100px]"
          filterByTab={() => true}
          actions={tableActions as never}
          cellRenderers={{
            funders: (row) => (
              <FunderAvatars funders={(row.funderContributions as FundingContribution[]) ?? []} />
            ),
            status: (row) => <FlagshipStatusBadge status={String(row.status ?? "")} />,
          }}
        />
      )}
      <AppAlertDialog
        isOpen={toDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setToDelete(null);
        }}
        title="Delete flagship?"
        description={
          toDelete
            ? `Are you sure you want to delete "${toDelete.projectName}"? This cannot be undone.`
            : ""
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isPending={deleteMutation.isPending}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete.flagshipId)}
      />
    </div>
  );
}

function FlagshipDataMenu({
  canImport,
  exportDisabled,
  getExportOptions,
  onImport,
}: {
  canImport: boolean;
  exportDisabled: boolean;
  getExportOptions: () => Omit<ExportTableOptions, "format"> | Promise<Omit<ExportTableOptions, "format">>;
  onImport: (rows: SpreadsheetRow[]) => void | Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const rows = await parseSpreadsheet(file);
      if (rows.length === 0) {
        toast.warning("That spreadsheet has no data rows.");
        return;
      }
      await onImport(rows);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read that spreadsheet.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function runExport(format: ExportFormat) {
    setBusy(true);
    try {
      await exportTable({ ...(await getExportOptions()), format });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {canImport ? (
        <input
          ref={inputRef}
          type="file"
          accept={SPREADSHEET_ACCEPT}
          className="sr-only"
          aria-label="Import spreadsheet"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      ) : null}
      <Dropdown>
        <Button
          variant="outline"
          className="!rounded-full"
          isDisabled={busy}
          aria-label={canImport ? "Import or export" : "Export"}
        >
          <IconDownload size={16} />
          {busy ? "Working…" : canImport ? "Import / Export" : "Export"}
        </Button>
        <Dropdown.Popover className="min-w-max">
          <Dropdown.Menu
            disabledKeys={exportDisabled ? ["xlsx", "pdf"] : []}
            onAction={(key) => {
              if (key === "import") inputRef.current?.click();
              else if (key === "xlsx" || key === "pdf") void runExport(key);
            }}
          >
            {canImport ? (
              <Dropdown.Item id="import" textValue="Import spreadsheet">
                <Label>Import spreadsheet</Label>
              </Dropdown.Item>
            ) : null}
            <Dropdown.Item id="xlsx" textValue="Export Excel (.xlsx)">
              <Label>Export Excel (.xlsx)</Label>
            </Dropdown.Item>
            <Dropdown.Item id="pdf" textValue="Export PDF (.pdf)">
              <Label>Export PDF (.pdf)</Label>
            </Dropdown.Item>
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </>
  );
}
