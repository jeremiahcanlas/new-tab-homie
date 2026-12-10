import { useState } from "react";
import quotes from "../data/quotes.json";

export function Quote() {
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);

  return (
    <figure className="mt-auto max-w-xl">
      <blockquote className="font-light">"{quote.text}"</blockquote>
      <figcaption className="text-sm">{quote.author}</figcaption>
    </figure>
  );
}
