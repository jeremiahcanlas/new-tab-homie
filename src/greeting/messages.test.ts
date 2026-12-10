import { describe, expect, it } from "vitest";
import { COPY } from "../config/copy";
import { personalize, pickGreeting } from "./messages";

describe("greeting", () => {
  it("picks from the period that matches the hour", () => {
    expect(pickGreeting(new Date(2026, 11, 9, 9), () => 0)).toBe(COPY.greetings.morning[0]);
    expect(pickGreeting(new Date(2026, 11, 9, 23), () => 0)).toBe(COPY.greetings.night[0]);
    expect(pickGreeting(new Date(2026, 11, 9, 0), () => 0)).toBe(COPY.greetings.lateNight[0]);
  });

  it("adds the name, or removes the bracketed part cleanly", () => {
    expect(personalize("Good evening[, {{name}}]", "Sam")).toBe("Good evening, Sam");
    expect(personalize("Good evening[, {{name}}]", "  ")).toBe("Good evening");
    expect(personalize("Still up[, {{name}}]?", "")).toBe("Still up?");
    expect(personalize("こんばんは[、{{name}}さん]", "Sam")).toBe("こんばんは、Samさん");
    expect(personalize("Hello[, {{name}}]", "$& Co")).toBe("Hello, $& Co");
  });
});
