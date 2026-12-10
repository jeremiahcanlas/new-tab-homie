import { describe, expect, it } from "vitest";
import greetings from "../data/greetings.json";
import { personalize, pickGreeting } from "./messages";

describe("greeting", () => {
  it("picks from the period that matches the hour", () => {
    expect(pickGreeting(new Date(2026, 11, 9, 9), () => 0)).toBe(greetings[2].messages[0]);
    expect(pickGreeting(new Date(2026, 11, 9, 23), () => 0)).toBe(greetings[5].messages[0]);
  });

  it("adds the name, or removes the placeholder cleanly", () => {
    expect(personalize("Good evening, {{name}}", "Sam")).toBe("Good evening, Sam");
    expect(personalize("Good evening, {{name}}", "  ")).toBe("Good evening");
    expect(personalize("Can't sleep, {{name}}?", "")).toBe("Can't sleep?");
    expect(personalize("Hello, {{name}}", "$& Co")).toBe("Hello, $& Co");
  });
});
