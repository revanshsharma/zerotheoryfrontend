import { describe, expect, it } from "vitest";
import { TRACKS, MINI_PROJECTS } from "./tracks";
import { RESOURCES, getResource, resolveResources } from "./resources";

describe("resources", () => {
  it("has unique ids", () => {
    const ids = RESOURCES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("uses https links only", () => {
    for (const entry of RESOURCES) {
      expect(entry.url.startsWith("https://")).toBe(true);
    }
  });

  it("gives every entry a title, a note and a source", () => {
    for (const entry of RESOURCES) {
      expect(entry.title.trim().length).toBeGreaterThan(0);
      expect(entry.note.trim().length).toBeGreaterThan(0);
      expect(entry.source.trim().length).toBeGreaterThan(0);
    }
  });

  it("looks up entries by id", () => {
    expect(getResource("python-docs")?.url).toBe("https://docs.python.org/3/");
    expect(getResource("does-not-exist")).toBeUndefined();
  });

  it("drops unknown ids when resolving a list", () => {
    const resolved = resolveResources(["vscode", "nope", "git"]);
    expect(resolved.map((r) => r.id)).toEqual(["vscode", "git"]);
  });
});

describe("track content", () => {
  it("only refers to resource ids that exist", () => {
    for (const track of Object.values(TRACKS)) {
      for (const week of track.weeks) {
        for (const id of week.resourceIds) {
          expect(getResource(id), `missing resource ${id}`).toBeDefined();
        }
      }
    }
  });

  it("only refers to mini-projects that exist", () => {
    for (const track of Object.values(TRACKS)) {
      for (const week of track.weeks) {
        if (week.miniProjectId !== null) {
          expect(MINI_PROJECTS[week.miniProjectId], `missing project ${week.miniProjectId}`).toBeDefined();
        }
      }
    }
  });

  it("has four weeks with exercises in every track", () => {
    for (const track of Object.values(TRACKS)) {
      expect(track.weeks).toHaveLength(4);
      for (const week of track.weeks) {
        expect(week.exercises.length).toBeGreaterThan(0);
      }
    }
  });
});
