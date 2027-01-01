import { useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  ExternalLink,
  Pin,
  PinOff,
  RefreshCw,
  Search,
  Settings2,
  Unplug,
  Wrench,
} from "lucide-react";
import { useQueries } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import type { AppId } from "@/lib/api";
import type { Provider, Settings } from "@/types";
import type { AppMode } from "@/types/proxy";
import { APP_IDS, appHas } from "@/config/appSpecs";
import { APP_DISPLAY_NAME, AppGlyph } from "@/components/shell/AppGlyph";
import {
  summarizeProviderModels,
  type AgentModelSummary,
} from "@/components/apps/agentModelSummary";
import { AppPageHeader } from "@/components/shell/AppPageHeader";
import { isAppManaged } from "@/config/appConfig";
import { useAppModeViews } from "@/lib/query/proxy";
import { providersQueryOptions } from "@/lib/query/queries";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type WorkspaceFilter = "all" | "connected" | "attention";

export interface AgentWorkspaceProps {
  orderedApps: AppId[];
  installedStatus: Partial<Record<AppId, boolean>>;
  installedStatusReady: boolean;
  settings?: Settings | null;
  pinnedAgents: readonly AppId[];
  takeoverStatus?: Partial<Record<AppId, boolean>>;
  takeoverPending: boolean;
  onOpenConnection: (app: AppId) => void;
  onOpenAppConfig: (app: AppId) => void;
  onTogglePinned: (app: AppId) => void;
  onToggleTakeover: (app: AppId, enabled: boolean, stack: boolean) => void;
  onOpenClientManagement: () => void;
  onCheckStatus: () => void;
}

interface AgentRowState {
  app: AppId;
  installed: boolean;
  managed: boolean;
  mode: AppMode;
  attached: boolean;
  needsRepair: boolean;
  provider?: Provider;
  modelSummary: AgentModelSummary;
  providerId: string;
  providerCount: number;
  providerLoading: boolean;
  attention: boolean;
  connected: boolean;
}

export function AgentWorkspace({
  orderedApps,
  installedStatus,
  installedStatusReady,
  settings,
  pinnedAgents,
  takeoverStatus,
  takeoverPending,
  onOpenConnection,
  onOpenAppConfig,
  onTogglePinned,
  onToggleTakeover,
  onOpenClientManagement,
  onCheckStatus,
}: AgentWorkspaceProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<WorkspaceFilter>("all");
  const [showNotInstalled, setShowNotInstalled] = useState(false);
  const [showDisabled, setShowDisabled] = useState(false);
  const modeViews = useAppModeViews(true);
  const providerQueries = useQueries({
    queries: APP_IDS.map((app) => ({
      ...providersQueryOptions(app),
      enabled: isAppManaged(settings, app) && installedStatus[app] === true,
      staleTime: 15_000,
    })),
  });
  const providerData = useMemo(
    () =>
      Object.fromEntries(
        APP_IDS.map((app, index) => [app, providerQueries[index]?.data]),
      ),
    [providerQueries],
  );

  const rows = useMemo<AgentRowState[]>(
    () =>
      orderedApps.map((app) => {
        const managed = isAppManaged(settings, app);
        const installed = installedStatus[app] === true;
        const modeView = modeViews[app];
        const mode = modeView?.mode ?? "direct";
        const providerQuery = providerQueries[APP_IDS.indexOf(app)];
        const providers = providerData[app]?.providers ?? {};
        const providerId = modeView
          ? mode === "direct"
            ? (modeView.directProviderId ??
              providerData[app]?.currentProviderId ??
              "")
            : (modeView.routeProviderId ?? "")
          : (providerData[app]?.currentProviderId ?? "");
        const connected = modeView?.attached ?? takeoverStatus?.[app] ?? false;
        const needsRepair = Boolean(
          modeView && mode !== "direct" && !modeView.attached,
        );
        const providerLoading = Boolean(
          managed &&
            installed &&
            appHas(app, "routeMode") &&
            !providerQuery?.isFetched,
        );
        const attention =
          needsRepair ||
          Boolean(
            managed &&
              installed &&
              appHas(app, "routeMode") &&
              !providerLoading &&
              Object.keys(providers).length === 0,
          );
        return {
          app,
          installed,
          managed,
          mode,
          attached: connected,
          needsRepair,
          providerId,
          provider: providerId ? providers[providerId] : undefined,
          modelSummary: summarizeProviderModels(
            app,
            providerId ? providers[providerId] : undefined,
          ),
          providerCount: Object.keys(providers).length,
          providerLoading,
          attention,
          connected,
        };
      }),
    [
      installedStatus,
      modeViews,
      orderedApps,
      providerData,
      providerQueries,
      settings,
      takeoverStatus,
    ],
  );

  const terms = search.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const matches = (row: AgentRowState) => {
    const name = `${APP_DISPLAY_NAME[row.app]} ${row.app}`.toLocaleLowerCase();
    return (
      terms.every((term) => name.includes(term)) &&
      (filter === "all" ||
        (filter === "connected" && row.connected) ||
        (filter === "attention" && row.attention))
    );
  };
  const available = rows.filter((row) => row.managed && row.installed);
  const connectedRows = available.filter(
    (row) => row.connected && matches(row),
  );
  const readyRows = available.filter((row) => !row.connected && matches(row));
  const disabledRows = rows.filter(
    (row) => !row.managed && row.installed && matches(row),
  );
  const missingRows = rows.filter((row) => !row.installed && matches(row));
  const connectedCount = available.filter((row) => row.connected).length;
  const attentionCount = available.filter((row) => row.attention).length;
  const installedCount = rows.filter((row) => row.installed).length;
  const hasSearch = terms.length > 0 || filter !== "all";
  const noResults =
    connectedRows.length +
      readyRows.length +
      disabledRows.length +
      missingRows.length ===
    0;

  const groupHeading = (label: string, count: number, icon?: ReactNode) => (
    <div className="mb-2 mt-5 flex items-center gap-2 px-1 first:mt-0">
      {icon}
      <h2 className="m-0 text-body font-semibold text-fg-1">{label}</h2>
      <span className="rounded-full bg-subtle px-2 py-0.5 text-caption tabular-nums text-fg-2">
        {count}
      </span>
    </div>
  );

  const cardList = (items: AgentRowState[]) => (
    <div className="grid gap-3 xl:grid-cols-2">
      {items.map((row) => (
        <AgentWorkspaceCard
          key={row.app}
          row={row}
          pinned={pinnedAgents.includes(row.app)}
          takeoverPending={takeoverPending}
          onOpenConnection={onOpenConnection}
          onOpenAppConfig={onOpenAppConfig}
          onTogglePinned={onTogglePinned}
          onToggleTakeover={onToggleTakeover}
        />
      ))}
    </div>
  );

  return (
    <>
      <AppPageHeader
        icon={<Bot className="h-5 w-5" strokeWidth={1.6} />}
        title={t("nav.agents")}
        titleExtra={
          <span className="hidden text-caption text-fg-3 md:inline">
            {t("agentWorkspace.headerHint")}
          </span>
        }
        actions={
          <div className="flex items-center gap-2">
            <Button variant="neutral" size="compact" onClick={onCheckStatus}>
              <RefreshCw className="size-3.5" />
              {t("appsPage.checkUpdates")}
            </Button>
            <Button
              variant="quiet"
              size="compact"
              onClick={onOpenClientManagement}
            >
              <Wrench className="size-3.5" />
              {t("agentWorkspace.clientManagement")}
            </Button>
          </div>
        }
      />

      <main
        id="main-content"
        className="min-h-0 flex-1 overflow-y-auto scroll-stable"
      >
        <div className="mx-auto max-w-[1320px] px-6 pb-10 pt-5">
          {!installedStatusReady ? (
            <div
              className="rounded-panel border border-border bg-surface px-4 py-8 text-center text-body text-fg-2"
              role="status"
            >
              {t("common.loading")}
            </div>
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                <SummaryCard
                  icon={<Wrench className="size-4" />}
                  label={t("agentWorkspace.summaryInstalled")}
                  value={installedCount}
                  note={t("agentWorkspace.summaryInstalledNote", {
                    count: rows.length,
                  })}
                  tone="neutral"
                />
                <SummaryCard
                  icon={<Check className="size-4" />}
                  label={t("agentWorkspace.summaryConnected")}
                  value={connectedCount}
                  note={t("agentWorkspace.summaryConnectedNote")}
                  tone="route"
                />
                <SummaryCard
                  icon={<AlertTriangle className="size-4" />}
                  label={t("agentWorkspace.summaryAttention")}
                  value={attentionCount}
                  note={t("agentWorkspace.summaryAttentionNote")}
                  tone={attentionCount > 0 ? "warning" : "neutral"}
                />
              </div>

              <div className="mt-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative min-w-0 flex-1 lg:max-w-md">
                  <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
                  <Input
                    className="ps-9"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder={t("agentDirectory.search")}
                    aria-label={t("agentDirectory.search")}
                  />
                </div>
                <div
                  className="flex flex-wrap gap-1 rounded-control border border-border bg-surface p-1"
                  role="group"
                  aria-label={t("agentWorkspace.filterLabel")}
                >
                  {(
                    [
                      ["all", "agentWorkspace.filterAll"],
                      ["connected", "agentWorkspace.filterConnected"],
                      ["attention", "agentWorkspace.filterAttention"],
                    ] as const
                  ).map(([value, labelKey]) => (
                    <Button
                      key={value}
                      variant="quiet"
                      size="compact"
                      aria-pressed={filter === value}
                      className={cn(
                        "h-7 px-2.5",
                        filter === value && "bg-subtle text-fg-1 shadow-sm",
                      )}
                      onClick={() => setFilter(value)}
                    >
                      {t(labelKey)}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="mt-5 space-y-5">
                {connectedRows.length > 0 && (
                  <section aria-label={t("agentWorkspace.groupConnected")}>
                    {groupHeading(
                      t("agentWorkspace.groupConnected"),
                      connectedRows.length,
                      <Check className="size-4 text-route-text" />,
                    )}
                    {cardList(connectedRows)}
                  </section>
                )}
                {readyRows.length > 0 && (
                  <section aria-label={t("agentWorkspace.groupReady")}>
                    {groupHeading(
                      t("agentWorkspace.groupReady"),
                      readyRows.length,
                      <Unplug className="size-4 text-fg-3" />,
                    )}
                    {cardList(readyRows)}
                  </section>
                )}
                {hasSearch && disabledRows.length > 0 && (
                  <section aria-label={t("agentWorkspace.groupDisabled")}>
                    {groupHeading(
                      t("agentWorkspace.groupDisabled"),
                      disabledRows.length,
                    )}
                    {cardList(disabledRows)}
                  </section>
                )}
                {!hasSearch && disabledRows.length > 0 && (
                  <WorkspaceFold
                    title={t("agentWorkspace.groupDisabled")}
                    count={disabledRows.length}
                    open={showDisabled}
                    onToggle={() => setShowDisabled((open) => !open)}
                  >
                    {cardList(disabledRows)}
                  </WorkspaceFold>
                )}
                {hasSearch && missingRows.length > 0 && (
                  <section aria-label={t("agentWorkspace.groupNotInstalled")}>
                    {groupHeading(
                      t("agentWorkspace.groupNotInstalled"),
                      missingRows.length,
                    )}
                    {cardList(missingRows)}
                  </section>
                )}
                {!hasSearch && missingRows.length > 0 && (
                  <WorkspaceFold
                    title={t("agentWorkspace.groupNotInstalled")}
                    count={missingRows.length}
                    open={showNotInstalled}
                    onToggle={() => setShowNotInstalled((open) => !open)}
                  >
                    <p className="mb-3 text-body text-fg-2">
                      {t("agentWorkspace.notInstalledHint")}
                    </p>
                    {cardList(missingRows)}
                  </WorkspaceFold>
                )}
                {noResults && (
                  <div className="rounded-panel border border-dashed border-border-strong bg-surface px-5 py-10 text-center">
                    <CircleHelp className="mx-auto size-5 text-fg-3" />
                    <p className="mt-2 text-body text-fg-2">
                      {t("agentWorkspace.noResults")}
                    </p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  note,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  note: string;
  tone: "neutral" | "route" | "warning";
}) {
  const toneClass = {
    neutral: "text-fg-2",
    route: "text-route-text",
    warning: "text-warning-text",
  }[tone];
  return (
    <div className="rounded-panel border border-border bg-surface px-4 py-3.5">
      <div className="flex items-center gap-2 text-caption font-medium text-fg-2">
        <span className={toneClass}>{icon}</span>
        {label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-[26px] font-semibold leading-none tabular-nums text-fg-1">
          {value}
        </span>
        <span className="text-caption text-fg-3">{note}</span>
      </div>
    </div>
  );
}

function WorkspaceFold({
  title,
  count,
  open,
  onToggle,
  children,
}: {
  title: string;
  count: number;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <section className="overflow-hidden rounded-panel border border-border bg-surface">
      <button
        type="button"
        className="flex w-full items-center gap-2 px-4 py-3 text-start hover:bg-subtle focus-visible:outline-ring"
        aria-expanded={open}
        onClick={onToggle}
      >
        {open ? (
          <ChevronUp className="size-4 text-fg-3" />
        ) : (
          <ChevronDown className="size-4 text-fg-3" />
        )}
        <span className="font-medium text-fg-1">{title}</span>
        <span className="rounded-full bg-subtle px-2 py-0.5 text-caption tabular-nums text-fg-2">
          {count}
        </span>
        <span className="ms-auto text-caption text-fg-3">
          {open ? t("agentWorkspace.hideGroup") : t("agentWorkspace.showGroup")}
        </span>
      </button>
      {open && <div className="border-t border-border p-3">{children}</div>}
    </section>
  );
}

function AgentWorkspaceCard({
  row,
  pinned,
  takeoverPending,
  onOpenConnection,
  onOpenAppConfig,
  onTogglePinned,
  onToggleTakeover,
}: {
  row: AgentRowState;
  pinned: boolean;
  takeoverPending: boolean;
  onOpenConnection: (app: AppId) => void;
  onOpenAppConfig: (app: AppId) => void;
  onTogglePinned: (app: AppId) => void;
  onToggleTakeover: (app: AppId, enabled: boolean, stack: boolean) => void;
}) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const canRoute = appHas(row.app, "routeMode");
  const displayName = APP_DISPLAY_NAME[row.app];
  const statusLabel = !row.managed
    ? t("agentWorkspace.statusDisabled")
    : !row.installed
      ? t("agentWorkspace.statusNotInstalled")
      : row.needsRepair
        ? t("agentWorkspace.statusRepair")
        : row.providerLoading
          ? t("common.loading")
          : canRoute && row.providerCount === 0
            ? t("agentWorkspace.noProvider")
            : row.connected
              ? row.mode === "stack"
                ? t("nav.mode.stack")
                : t("nav.mode.route")
              : t("agentWorkspace.statusDirect");
  const statusClass = row.needsRepair
    ? "border-warning-border bg-warning-soft text-warning-text"
    : row.attention
      ? "border-warning-border bg-warning-soft text-warning-text"
      : row.connected
        ? row.mode === "stack"
          ? "border-stack-border bg-stack-soft text-stack-text"
          : "border-route-border bg-route-soft text-route-text"
        : "border-border-strong bg-subtle text-fg-2";
  const providerName =
    row.provider?.name ?? (row.providerId || t("agentWorkspace.noProvider"));
  const providerValue = row.providerLoading
    ? t("common.loading")
    : row.providerCount === 0
      ? t("agentWorkspace.noProvider")
      : row.provider
        ? providerName
        : !canRoute
          ? t("agentWorkspace.providerCount", { count: row.providerCount })
          : providerName;
  const capabilities = [
    ["routeMode", "route"],
    ["stack", "stack"],
    ["skills", "skills"],
    ["mcp", "mcp"],
    ["prompts", "prompts"],
  ] as const;

  return (
    <article
      className={cn(
        "overflow-hidden rounded-panel border bg-surface transition-colors",
        row.attention
          ? "border-warning-border"
          : row.connected
            ? "border-route-border"
            : "border-border",
      )}
    >
      <div className="flex min-w-0 items-start gap-3 p-4">
        <AppGlyph app={row.app} size={28} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-strong text-fg-1">{displayName}</h3>
            <span
              className={cn(
                "inline-flex h-5 items-center rounded-full border px-2 text-badge",
                statusClass,
              )}
            >
              {statusLabel}
            </span>
            {pinned && (
              <Pin
                className="size-3.5 text-fg-3"
                aria-label={t("agentDirectory.pin", { name: displayName })}
              />
            )}
          </div>
          <div className="mt-2 grid gap-x-5 gap-y-1 text-caption text-fg-2 sm:grid-cols-[auto_minmax(0,1fr)]">
            <span className="text-fg-3">
              {t("agentWorkspace.connectionTarget")}
            </span>
            <span className="min-w-0 truncate" title={providerValue}>
              {providerValue}
            </span>
            {row.modelSummary.configuredDefault && (
              <>
                <span className="text-fg-3">
                  {t("agentWorkspace.configuredDefaultModel")}
                </span>
                <span
                  className="min-w-0 truncate"
                  title={row.modelSummary.configuredDefault}
                >
                  {row.modelSummary.configuredDefault}
                </span>
              </>
            )}
            {row.modelSummary.declaredModels.length > 0 && (
              <>
                <span className="text-fg-3">
                  {t("agentWorkspace.providerModelList")}
                </span>
                <span
                  className="min-w-0 truncate"
                  title={row.modelSummary.declaredModels.join(", ")}
                >
                  {row.modelSummary.declaredModels.join(", ")}
                </span>
              </>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5">
          {canRoute && row.managed && row.installed ? (
            <Switch
              size="sm"
              checked={row.connected}
              disabled={
                takeoverPending ||
                row.needsRepair ||
                row.providerLoading ||
                row.providerCount === 0
              }
              aria-label={t(
                row.connected
                  ? "agentDirectory.disableTakeover"
                  : "agentDirectory.enableTakeover",
                { name: displayName },
              )}
              onCheckedChange={(enabled) =>
                onToggleTakeover(row.app, enabled, row.mode === "stack")
              }
            />
          ) : (
            <span className="text-caption text-fg-3">
              {!row.installed
                ? t("agentWorkspace.statusNotInstalled")
                : t("agentWorkspace.statusDirect")}
            </span>
          )}
          {canRoute && (
            <span className="text-caption text-fg-3">
              {t("agentWorkspace.proxySwitch")}
            </span>
          )}
        </div>
      </div>

      {row.needsRepair && (
        <div className="mx-4 mb-3 flex flex-wrap items-center gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2 text-caption text-warning-text">
          <AlertTriangle className="size-3.5 shrink-0" />
          <span className="flex-1">{t("agentWorkspace.repairHint")}</span>
          <Button
            variant="neutral"
            size="compact"
            onClick={() =>
              onToggleTakeover(row.app, true, row.mode === "stack")
            }
          >
            <RefreshCw className="size-3.5" />
            {t("agentWorkspace.reapply")}
          </Button>
        </div>
      )}
      {canRoute &&
        row.managed &&
        row.installed &&
        !row.providerLoading &&
        row.providerCount === 0 &&
        !row.needsRepair && (
          <div className="mx-4 mb-3 flex flex-wrap items-center gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2 text-caption text-warning-text">
            <AlertTriangle className="size-3.5 shrink-0" />
            <span className="flex-1">{t("agentWorkspace.noProviderHint")}</span>
            <Button
              variant="neutral"
              size="compact"
              onClick={() => onOpenConnection(row.app)}
            >
              {t("agentWorkspace.manageConnection")}
            </Button>
          </div>
        )}

      <div className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3">
        <Button
          variant={row.connected ? "route" : "neutral"}
          size="compact"
          disabled={!row.managed || !row.installed}
          onClick={() => onOpenConnection(row.app)}
        >
          <ExternalLink className="size-3.5" />
          {t("agentWorkspace.manageConnection")}
        </Button>
        <Button
          variant="quiet"
          size="compact"
          onClick={() => onOpenAppConfig(row.app)}
        >
          <Settings2 className="size-3.5" />
          {t("agentDirectory.openConfig", { name: displayName })}
        </Button>
        <span className="flex-1" />
        <Button
          variant="quiet"
          size="icon-compact"
          className="size-7"
          aria-label={t(
            pinned ? "agentDirectory.unpin" : "agentDirectory.pin",
            { name: displayName },
          )}
          onClick={() => onTogglePinned(row.app)}
        >
          {pinned ? (
            <PinOff className="size-3.5" />
          ) : (
            <Pin className="size-3.5" />
          )}
        </Button>
        <Button
          variant="quiet"
          size="compact"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
        >
          {expanded
            ? t("agentWorkspace.hideDetails")
            : t("agentWorkspace.showDetails")}
          {expanded ? (
            <ChevronUp className="size-3.5" />
          ) : (
            <ChevronDown className="size-3.5" />
          )}
        </Button>
      </div>

      {expanded && (
        <div className="border-t border-border bg-subtle/40 px-4 py-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <div className="text-caption font-medium text-fg-2">
                {t("agentWorkspace.detailConnection")}
              </div>
              <p className="mb-0 mt-1 text-caption text-fg-2">
                {row.needsRepair
                  ? t("agentWorkspace.repairHint")
                  : row.connected
                    ? row.mode === "stack"
                      ? t("agentWorkspace.stackDescription")
                      : t("agentWorkspace.routeDescription")
                    : t("agentWorkspace.directDescription")}
              </p>
            </div>
            <div>
              <div className="text-caption font-medium text-fg-2">
                {t("agentWorkspace.detailCapabilities")}
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {capabilities
                  .filter(([key]) => appHas(row.app, key))
                  .map(([key, label]) => (
                    <span
                      key={key}
                      className="rounded-full border border-border-strong bg-surface px-2 py-0.5 text-badge text-fg-2"
                    >
                      {t(`agentWorkspace.capabilities.${label}`)}
                    </span>
                  ))}
                {row.providerCount > 0 && (
                  <span className="rounded-full border border-border-strong bg-surface px-2 py-0.5 text-badge text-fg-2">
                    {t("agentWorkspace.providerCount", {
                      count: row.providerCount,
                    })}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
