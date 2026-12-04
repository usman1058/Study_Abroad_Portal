"use client";

import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import { useState, type ReactNode } from "react";
import styles from "./catalog.module.css";

export function FilterPanel({ count, children }: { count: number; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <aside className={styles.sidebar} aria-label="Advanced filters">
      <div className={styles.filterTitle}><SlidersHorizontal aria-hidden="true" /> <h2>Advanced filters</h2></div>
      <button className={styles.filterToggle} type="button" aria-expanded={expanded} aria-controls="catalog-filters" onClick={() => setExpanded(!expanded)}>
        <SlidersHorizontal aria-hidden="true" />
        <span>Advanced filters{count ? ` (${count})` : ""}</span>
        <ChevronDown aria-hidden="true" />
      </button>
      <div id="catalog-filters" data-expanded={expanded} className={styles.filterBody}>{children}</div>
    </aside>
  );
}

export function FilterOptions({ name, label, options, selected, searchLabel }: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  selected: string[];
  searchLabel?: string;
}) {
  const [search, setSearch] = useState("");
  const [checked, setChecked] = useState(selected);
  const query = search.trim().toLowerCase();
  const matches = (option: { value: string; label: string }) => option.label.toLowerCase().includes(query) || checked.includes(option.value);
  const hasVisibleOptions = options.some(matches);

  return (
    <fieldset className={styles.filterGroup}>
      <legend>{label}</legend>
      {searchLabel && (
        <div className={styles.optionSearch}>
          <Search aria-hidden="true" />
          <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={search} onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => { if (event.key === "Enter") event.preventDefault(); }} />
        </div>
      )}
      <div className={styles.optionList}>
        {options.map((option) => (
          <label key={option.value} className={styles.option} hidden={!matches(option)}>
            <input type="checkbox" name={name} value={option.value} checked={checked.includes(option.value)} onChange={(event) => {
              const isChecked = event.target.checked;
              setChecked((previous) => isChecked ? [...previous, option.value] : previous.filter((value) => value !== option.value));
            }} />
            <span>{option.label}</span>
          </label>
        ))}
        {!hasVisibleOptions && <p className={styles.optionEmpty} role="status">{query ? "No matching options" : "No options available"}</p>}
      </div>
    </fieldset>
  );
}
