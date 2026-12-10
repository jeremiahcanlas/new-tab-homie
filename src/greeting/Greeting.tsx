import { useState } from "react";
import { username } from "../lib/entries";
import { useStoredValue } from "../lib/storage";
import { personalize, pickGreeting } from "./messages";

export function Greeting({ date }: { date: Date }) {
  const [name] = useStoredValue(username);
  // Picked once per tab; typing a name only fills the placeholder.
  const [template] = useState(() => pickGreeting(date));

  return <h1 className="min-w-0 pt-1 text-left text-2xl break-words">{personalize(template, name)}</h1>;
}
