import { useState } from "react";
import { username } from "../lib/entries";
import { useStoredValue } from "../lib/storage";
import { personalize, pickGreeting } from "./messages";

export function Greeting() {
  const [name] = useStoredValue(username);
  // Picked once per tab; typing a name only fills the placeholder.
  const [template] = useState(() => pickGreeting(new Date()));

  return <h1 className="text-2xl">{personalize(template, name)}</h1>;
}
