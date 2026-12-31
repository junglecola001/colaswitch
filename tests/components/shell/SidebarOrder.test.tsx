import { QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sidebar } from "@/components/shell/Sidebar";
import { DEFAULT_VISIBLE_APPS, orderAppIds } from "@/config/appConfig";
import { APP_IDS } from "@/config/appSpecs";
import { writeInstalledAppsCache } from "@/hooks/useAppDisplayOrder";
import type { View } from "@/lib/navigation";
import type { Settings, VisibleApps } from "@/types";
import { createTestQueryClient } from "../../utils/testQueryClient";

vi.mock("@/lib/platform", () => ({
  isMac: () => false,
  DRAG_REGION_ATTR: {},
  DRAG_REGION_STYLE: {},
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

vi.mock("@/contexts/UpdateContext", () => ({
  useUpdate: () => ({ hasUpdate: false, updateInfo: null }),
}));

const auth = vi.hoisted(() => ({ needsAttention: false }));

vi.mock("@/hooks/useSidebarStatus", () => ({
  useSidebarStatus: () => ({
    appStatus: () => ({ mode: "direct", alert: false }),
    todayCost: 0,
    todayTokens: 0,
    todayRequests: 0,
    todayHitRate: 0,
    authNeedsAttention: auth.needsAttention,
  }),
}));

const renderSidebar = (
  settings: Partial<Settings>,
  visibleApps: VisibleApps = DEFAULT_VISIBLE_APPS,
  previewDisabledFeatures?: string[],
  view: View = "providers",
  pinnedAgents = APP_IDS,
  onSelectPage = vi.fn(),
) => {
  const client = createTestQueryClient();
  client.setQueryDefaults(["settings"], { staleTime: Infinity });
  client.setQueryData(["settings"], settings);
  return render(
    <QueryClientProvider client={client}>
      <Sidebar
        activeApp="claude"
        view={view}
        visibleApps={visibleApps}
        pinnedAgents={pinnedAgents}
        previewDisabledFeatures={previewDisabledFeatures}
        settingsSection="general"
        onSelectApp={vi.fn()}
        onSelectPage={onSelectPage}
        onOpenGateway={vi.fn()}
        onSelectSettingsSection={vi.fn()}
        onExitSettings={vi.fn()}
      />
    </QueryClientProvider>,
  );
};

describe("Sidebar app ordering", () => {
  beforeEach(() => {
    localStorage.setItem("cc-switch-sidebar-collapsed", "false");
    localStorage.setItem("colaswitch-pinned-agents", JSON.stringify(APP_IDS));
  });

  afterEach(() => {
    localStorage.removeItem("cc-switch-sidebar-collapsed");
    localStorage.removeItem("colaswitch-pinned-agents");
    auth.needsAttention = false;
  });

  it("matches AppsPage order: installed visible apps first in appOrder, then uninstalled visible apps", () => {
    const installedMap = Object.fromEntries(
      APP_IDS.map((id) => [id, id === "pi" || id === "codex"]),
    ) as Record<(typeof APP_IDS)[number], boolean>;
    writeInstalledAppsCache(installedMap);

    const visibleApps: VisibleApps = {
      ...DEFAULT_VISIBLE_APPS,
      "claude-desktop": false,
    };
    const appOrder = ["pi", "codex", "claude"];

    renderSidebar(
      { appOrder },
      visibleApps,
      undefined,
      "providers",
      APP_IDS.filter((app) => app !== "claude-desktop"),
    );

    const appsGroup = screen.getByRole("group", { name: "nav.appsGroup" });
    const renderedIds = within(appsGroup)
      .getAllByRole("button")
      .map((button) =>
        button
          .querySelector("[data-app-glyph]")
          ?.getAttribute("data-app-glyph"),
      );

    const baseOrder = orderAppIds(appOrder).filter((id) => visibleApps[id]);
    const expectedOrder = [
      ...baseOrder.filter((id) => installedMap[id]),
      ...baseOrder.filter((id) => !installedMap[id]),
    ];
    expect(renderedIds).toEqual([
      "claude",
      ...expectedOrder.filter((app) => app !== "claude"),
    ]);
  });

  it("drops the local routing page from the settings list while routing is off", () => {
    const labels = () =>
      screen.getAllByRole("button").map((button) => button.textContent);
    const first = renderSidebar({}, undefined, undefined, "settings");
    expect(labels()).toContain("settings.sections.routing");
    first.unmount();
    renderSidebar(
      { disabledFeatures: ["routing"] },
      undefined,
      undefined,
      "settings",
    );
    expect(labels()).not.toContain("settings.sections.routing");
    expect(labels()).toContain("settings.sections.general");
  });

  it("falls back to appOrder when installation status has not been cached yet", () => {
    const appOrder = ["gemini", "codex", "claude"];
    renderSidebar({ appOrder });

    const appsGroup = screen.getByRole("group", { name: "nav.appsGroup" });
    const renderedIds = within(appsGroup)
      .getAllByRole("button")
      .map((button) =>
        button
          .querySelector("[data-app-glyph]")
          ?.getAttribute("data-app-glyph"),
      );

    expect(renderedIds).toEqual([
      "claude",
      ...orderAppIds(appOrder).filter((app) => app !== "claude"),
    ]);
  });

  it("reactively re-orders an already mounted Sidebar when writeInstalledAppsCache updates", () => {
    const appOrder = ["pi", "codex", "claude"];
    renderSidebar({ appOrder });

    const appsGroup = screen.getByRole("group", { name: "nav.appsGroup" });
    const getIds = () =>
      within(appsGroup)
        .getAllByRole("button")
        .map((button) =>
          button
            .querySelector("[data-app-glyph]")
            ?.getAttribute("data-app-glyph"),
        );

    const baseOrder = orderAppIds(appOrder);
    expect(getIds()).toEqual([
      "claude",
      ...baseOrder.filter((app) => app !== "claude"),
    ]);

    const installedMap = Object.fromEntries(
      APP_IDS.map((id) => [id, id === "codex"]),
    ) as Record<(typeof APP_IDS)[number], boolean>;

    act(() => {
      writeInstalledAppsCache(installedMap);
    });

    expect(getIds()).toEqual([
      "claude",
      "codex",
      ...baseOrder.filter((id) => id !== "claude" && id !== "codex"),
    ]);
  });

  it("shows only the current Agent and visible pins, and opens the central provider catalog", () => {
    const select = vi.fn();
    renderSidebar(
      {},
      { ...DEFAULT_VISIBLE_APPS, gemini: false },
      undefined,
      "apps",
      ["codex", "gemini"],
      select,
    );
    const apps = within(screen.getByRole("group", { name: "nav.appsGroup" }));
    expect(apps.getAllByRole("button")).toHaveLength(3);
    expect(apps.getByRole("button", { name: "Claude Code" })).toBeVisible();
    expect(apps.getByRole("button", { name: "Gemini CLI" })).toBeVisible();
    expect(
      apps.queryByRole("button", { name: "Claude Desktop" }),
    ).not.toBeInTheDocument();
    expect(apps.getByRole("button", { name: "Codex" })).toBeVisible();
    expect(screen.getByRole("button", { name: "nav.agents" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const models = within(screen.getByRole("group", { name: "nav.myModels" }));
    fireEvent.click(
      models.getByRole("button", { name: "nav.sharedProviders" }),
    );
    expect(select).toHaveBeenCalledWith("sharedProviders");
  });

  it("follows the unsaved feature choices of the first-run tour", () => {
    renderSidebar({}, DEFAULT_VISIBLE_APPS, ["mcp"]);
    expect(screen.queryByRole("button", { name: "MCP" })).toBeNull();
    expect(
      screen.getByRole("button", { name: "nav.skills" }),
    ).toBeInTheDocument();
  });

  it("hides the auth center when it is turned off", () => {
    renderSidebar({ disabledFeatures: ["auth"] });
    expect(screen.queryByRole("button", { name: /nav\.auth/ })).toBeNull();
  });

  it("brings the auth center back while an account needs to sign in again", () => {
    auth.needsAttention = true;
    renderSidebar({ disabledFeatures: ["auth"] });
    expect(
      screen.getByRole("button", { name: /nav\.auth/ }),
    ).toBeInTheDocument();
  });

  it("lists the auth center while a link has opened it", () => {
    renderSidebar(
      { disabledFeatures: ["auth"] },
      DEFAULT_VISIBLE_APPS,
      undefined,
      "auth",
    );
    expect(
      screen.getByRole("button", { name: /nav\.auth/ }),
    ).toBeInTheDocument();
  });
});
