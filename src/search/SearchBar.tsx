import { X } from "lucide-react";
import { useId, useState } from "react";
import type { FocusEvent, FormEvent, KeyboardEvent } from "react";
import { COPY } from "../config/copy";
import { searchHistory } from "../lib/entries";
import { useStoredValue } from "../lib/storage";
import { addSearch, filterSearches, removeSearch } from "./history";
import { runSearch } from "./runSearch";

const NOTHING_HIGHLIGHTED = -1;

export function SearchBar() {
  const [history, setHistory] = useStoredValue(searchHistory);
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(NOTHING_HIGHLIGHTED);
  const listId = useId();

  const matches = filterSearches(history, query);
  const isListShown = isOpen && matches.length > 0;
  const highlightedSearch = isListShown ? matches[highlighted] : undefined;
  const optionId = (index: number) => `${listId}-${index}`;

  const close = () => {
    setIsOpen(false);
    setHighlighted(NOTHING_HIGHLIGHTED);
  };

  const search = (text: string) => {
    if (!text.trim()) return;
    // Saved first: the search navigates away from this page.
    setHistory(addSearch(history, text));
    setQuery(text);
    close();
    void runSearch(text.trim());
  };

  const remove = (text: string) => {
    setHistory(removeSearch(history, text));
    setHighlighted(NOTHING_HIGHLIGHTED);
  };

  const moveHighlight = (step: 1 | -1) => {
    if (!isListShown) {
      setIsOpen(true);
      setHighlighted(step === 1 ? 0 : matches.length - 1);
      return;
    }
    setHighlighted((current) => {
      // Up from the text box goes to the last entry, not the one before it.
      if (current === NOTHING_HIGHLIGHTED && step === -1) return matches.length - 1;
      return (current + step + matches.length) % matches.length;
    });
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Enter confirms a Japanese or Chinese composition; it must not search yet.
    if (event.nativeEvent.isComposing) {
      if (event.key === "Enter") event.preventDefault();
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      moveHighlight(event.key === "ArrowDown" ? 1 : -1);
    } else if (event.key === "Escape") {
      close();
    } else if (highlightedSearch !== undefined && event.key === "Enter") {
      event.preventDefault();
      search(highlightedSearch);
    } else if (highlightedSearch !== undefined && (event.key === "Delete" || event.key === "Backspace")) {
      event.preventDefault();
      remove(highlightedSearch);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    search(query);
  };

  const handleBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close();
  };

  return (
    <form role="search" className="search-bar" onSubmit={handleSubmit} onBlur={handleBlur}>
      <div className="search-field">
        <input
          type="text"
          role="combobox"
          aria-label={COPY.search.label}
          aria-expanded={isListShown}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={highlightedSearch === undefined ? undefined : optionId(highlighted)}
          autoComplete="off"
          autoFocus
          placeholder={COPY.search.label}
          value={query}
          onClick={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
            setHighlighted(NOTHING_HIGHLIGHTED);
          }}
        />
        <button type="submit" className="chip-button">
          {COPY.search.submit}
        </button>
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label={COPY.search.recent}
        className="option-list"
        hidden={!isListShown}
        // Keeps focus in the input, so a click is not lost to the blur above.
        onMouseDown={(event) => event.preventDefault()}
      >
        {isListShown &&
          matches.map((match, index) => (
            <li key={match} role="presentation" className="option-row">
              <div
                id={optionId(index)}
                role="option"
                aria-selected={index === highlighted}
                className="option"
                onClick={() => search(match)}
              >
                {match}
              </div>
              <button
                type="button"
                tabIndex={-1}
                className="icon-button"
                aria-label={COPY.search.remove(match)}
                onClick={() => remove(match)}
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
      </ul>
    </form>
  );
}
