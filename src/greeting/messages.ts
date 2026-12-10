import greetings from "../data/greetings.json";

const NAME_PLACEHOLDER = "{{name}}";

export function pickGreeting(date: Date, random: () => number = Math.random): string {
  const hour = date.getHours();
  const period = greetings.find(({ range }) => hour >= range.start && hour < range.end);
  if (!period) return "";
  return period.messages[Math.floor(random() * period.messages.length)];
}

export function personalize(template: string, name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return template.replace(`, ${NAME_PLACEHOLDER}`, "");
  // A function replacement keeps "$&" and friends in a name from being expanded.
  return template.replace(NAME_PLACEHOLDER, () => trimmed);
}
