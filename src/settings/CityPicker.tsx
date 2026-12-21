import { useEffect, useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { COPY } from "../config/copy";
import { nextHighlight, NOTHING_HIGHLIGHTED } from "../lib/highlight";
import { searchCities } from "../weather/openMeteo";
import type { City } from "../weather/types";

const SEARCH_DELAY_MS = 300;
const MIN_QUERY_LENGTH = 2;

type SearchResult = { query: string; cities: City[]; hasFailed: boolean };

const formatCity = ({ name, region, country }: City) => [name, region, country].filter(Boolean).join(COPY.listSeparator);

/** Searches once typing pauses. Returns nothing while the answer for `query` is pending. */
const useCitySearch = (query: string): SearchResult | undefined => {
  const [result, setResult] = useState<SearchResult>();

  useEffect(() => {
    if (query.length < MIN_QUERY_LENGTH) return;
    const controller = new AbortController();

    const timer = setTimeout(() => {
      searchCities(query, controller.signal).then(
        (cities) => {
          if (!controller.signal.aborted) setResult({ query, cities, hasFailed: false });
        },
        () => {
          if (!controller.signal.aborted) setResult({ query, cities: [], hasFailed: true });
        }
      );
    }, SEARCH_DELAY_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return result?.query === query ? result : undefined;
};

type CityPickerProps = {
  selected: City | null;
  onSelect: (city: City) => void;
  autoFocus: boolean;
};

export function CityPicker({ selected, onSelect, autoFocus }: CityPickerProps) {
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(NOTHING_HIGHLIGHTED);
  const listId = useId();
  const result = useCitySearch(query.trim());
  const cities = result?.cities ?? [];
  const highlightedCity = cities[highlighted];
  const optionId = (index: number) => `${listId}-${index}`;

  const select = (city: City) => {
    onSelect(city);
    setQuery("");
    setHighlighted(NOTHING_HIGHLIGHTED);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || cities.length === 0) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlighted((current) => nextHighlight(current, step, cities.length));
    } else if (event.key === "Enter" && highlightedCity) {
      event.preventDefault();
      select(highlightedCity);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <input
        type="text"
        role="combobox"
        aria-label={COPY.settings.location}
        aria-expanded={cities.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={highlightedCity ? optionId(highlighted) : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        className="panel-field"
        placeholder={selected ? formatCity(selected) : COPY.settings.citySearch}
        value={query}
        onKeyDown={handleKeyDown}
        onChange={(event) => {
          setQuery(event.target.value);
          setHighlighted(NOTHING_HIGHLIGHTED);
        }}
      />

      <ul id={listId} role="listbox" aria-label={COPY.settings.location} className="option-list" hidden={cities.length === 0}>
        {cities.map((city, index) => (
          <li
            key={`${city.lat},${city.lon},${city.name}`}
            id={optionId(index)}
            role="option"
            aria-selected={index === highlighted}
            className="option"
            onClick={() => select(city)}
          >
            {formatCity(city)}
          </li>
        ))}
      </ul>

      <p aria-live="polite" className="text-sm">
        {result?.hasFailed && COPY.settings.searchFailed}
        {result && !result.hasFailed && cities.length === 0 && COPY.settings.noPlaces}
      </p>
    </div>
  );
}
