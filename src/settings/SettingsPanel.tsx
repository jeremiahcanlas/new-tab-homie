import { Dialog } from "radix-ui";
import { useId } from "react";
import type { RefObject } from "react";
import { COPY, CREDITS } from "../config/copy";
import {
  chosenCity,
  enableQuote,
  enableSearch,
  searchHistory,
  twelveHourMode,
  useCelsius,
  useDeviceLocation,
  username,
} from "../lib/entries";
import { useStoredValue } from "../lib/storage";
import { CityPicker } from "./CityPicker";
import { chooseCity, setDeviceLocation } from "./locationChoice";
import { SegmentedRow } from "./SegmentedRow";
import { SwitchRow } from "./SwitchRow";

type SettingsPanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  focusCity: boolean;
  returnFocusRef: RefObject<HTMLElement | null>;
};

const CreditLink = ({ name, url }: { name: string; url: string }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
    {name}
  </a>
);

export default function SettingsPanel({ open, onOpenChange, focusCity, returnFocusRef }: SettingsPanelProps) {
  const [name, setName] = useStoredValue(username);
  const [city] = useStoredValue(chosenCity);
  const [isDeviceOn] = useStoredValue(useDeviceLocation);
  const [isCelsius, setCelsius] = useStoredValue(useCelsius);
  const [isTwelveHour, setTwelveHour] = useStoredValue(twelveHourMode);
  const [isSearchOn, setSearchOn] = useStoredValue(enableSearch);
  const [isQuoteOn, setQuoteOn] = useStoredValue(enableQuote);
  const [history, setHistory] = useStoredValue(searchHistory);
  const nameId = useId();
  const { settings } = COPY;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="panel-overlay" />
        <Dialog.Content
          className="panel"
          aria-describedby={undefined}
          // The control that opened the panel may be gone, so focus goes to the gear.
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocusRef.current?.focus();
          }}
        >
          <div className="panel-row">
            <Dialog.Title className="text-xl font-semibold">{settings.title}</Dialog.Title>
            <Dialog.Close className="chip-button">{settings.close}</Dialog.Close>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={nameId}>{settings.name}</label>
            <input
              id={nameId}
              type="text"
              className="panel-field"
              placeholder={settings.namePlaceholder}
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <span aria-hidden="true">{settings.location}</span>
            <CityPicker selected={city} onSelect={chooseCity} autoFocus={focusCity} />
          </div>

          <SwitchRow label={settings.deviceLocation} checked={isDeviceOn} onChange={setDeviceLocation} />
          <SegmentedRow
            label={settings.temperature}
            options={[settings.celsius, settings.fahrenheit]}
            onOption={settings.celsius}
            isOn={isCelsius}
            onChange={setCelsius}
          />
          <SegmentedRow
            label={settings.clock}
            options={[settings.twelveHour, settings.twentyFourHour]}
            onOption={settings.twelveHour}
            isOn={isTwelveHour}
            onChange={setTwelveHour}
          />
          <SwitchRow label={settings.searchBar} checked={isSearchOn} onChange={setSearchOn} />
          <SwitchRow label={settings.quote} checked={isQuoteOn} onChange={setQuoteOn} />

          <button
            type="button"
            className="chip-button self-start"
            disabled={history.length === 0}
            onClick={() => setHistory([])}
          >
            {settings.clearHistory}
          </button>

          <p className="mt-auto text-sm">
            {settings.creditWeather} <CreditLink {...CREDITS.openMeteo} />
            {COPY.listSeparator}
            {settings.creditPlaces}{" "}
            <CreditLink {...CREDITS.geoNames} />
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
