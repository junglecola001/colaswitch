import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");
const README_PATH = path.join(ROOT, "README.md");
const readme = readFileSync(README_PATH, "utf8");

describe("ColaSwitch README", () => {
  it("documents the project sections in Chinese", () => {
    for (const heading of [
      "# ColaSwitch",
      "## 功能",
      "## 界面预览",
      "## 支持的 Agent",
      "## 获取与构建",
      "## 数据兼容",
      "## 开发计划",
      "## 上游与许可证",
    ]) {
      expect(readme).toContain(heading);
    }
  });

  it("keeps only the main Chinese README", () => {
    const readmes = readdirSync(ROOT)
      .filter((name) => /^README.*\.md$/i.test(name))
      .sort();

    expect(readmes).toEqual(["README.md"]);
  });

  it("includes local screenshots that exist in the repository", () => {
    const imagePaths = [...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)]
      .map((match) => match[1])
      .filter((imagePath) => !/^[a-z][a-z0-9+.-]*:/i.test(imagePath));

    expect(imagePaths.length).toBeGreaterThan(0);
    for (const imagePath of imagePaths) {
      expect(existsSync(path.join(ROOT, imagePath)), imagePath).toBe(true);
    }
  });

  it("links to the build workflow, plan, and handoff", () => {
    expect(readme).toContain(
      "https://github.com/junglecola001/colaswitch/actions/workflows/colaswitch-build.yml",
    );
    expect(readme).toContain("(plan.md)");
    expect(readme).toContain("(HANDOFF.md)");
  });
});
