'use client';

import { Check, ChevronDown, Filter, Search, X } from 'lucide-react';

type Option = { value: string; label: string };
type Props = {
  search: string;
  onSearchChange: (value: string) => void;
  countries: Option[];
  selectedCountries: string[];
  onCountriesChange: (value: string[]) => void;
  organizations: Option[];
  selectedOrganizations: string[];
  onOrganizationsChange: (value: string[]) => void;
  types: Option[];
  selectedTypes: string[];
  onTypesChange: (value: string[]) => void;
  statuses: Option[];
  selectedStatuses: string[];
  onStatusesChange: (value: string[]) => void;
  resultCount: number;
};

function MultiSelect({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (values: string[]) => void;
}) {
  const toggle = (value: string) =>
    onChange(
      selected.includes(value)
        ? selected.filter((item) => item !== value)
        : [...selected, value]
    );

  return (
    <details className="group relative">
      <summary className="flex min-w-36 cursor-pointer list-none items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
        <span>{selected.length ? `${label} (${selected.length})` : `All ${label.toLowerCase()}`}</span>
        <ChevronDown className="h-3.5 w-3.5 text-slate-400 transition group-open:rotate-180" />
      </summary>
      <div className="absolute left-0 top-[calc(100%+4px)] z-40 max-h-64 min-w-56 overflow-auto rounded-md border border-slate-200 bg-white p-1.5 shadow-xl">
        {options.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <button
              type="button"
              key={option.value}
              onClick={() => toggle(option.value)}
              className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 transition"
            >
              <span
                className={`flex h-4 w-4 items-center justify-center rounded border ${
                  checked
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-300 bg-white'
                }`}
              >
                {checked && <Check className="h-3 w-3 stroke-[3]" />}
              </span>
              <span className="whitespace-nowrap">{option.label}</span>
            </button>
          );
        })}
      </div>
    </details>
  );
}

export function CrmFilterBar(props: Props) {
  const hasFilters =
    !!props.search ||
    props.selectedCountries.length > 0 ||
    props.selectedOrganizations.length > 0 ||
    props.selectedTypes.length > 0 ||
    props.selectedStatuses.length > 0;

  const clear = () => {
    props.onSearchChange('');
    props.onCountriesChange([]);
    props.onOrganizationsChange([]);
    props.onTypesChange([]);
    props.onStatusesChange([]);
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/80 p-2.5 shadow-sm">
      <div className="flex items-center gap-1.5 px-1 text-[11px] font-black uppercase tracking-wider text-slate-500">
        <Filter className="h-3.5 w-3.5" /> Filters
      </div>
      <label className="relative min-w-[240px] flex-1">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
        <input
          value={props.search}
          onChange={(event) => props.onSearchChange(event.target.value)}
          placeholder="Search name, email or organization..."
          className="w-full rounded-md border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-1 focus:ring-slate-400"
        />
      </label>
      <MultiSelect
        label="Countries"
        options={props.countries}
        selected={props.selectedCountries}
        onChange={props.onCountriesChange}
      />
      <MultiSelect
        label="Organizations"
        options={props.organizations}
        selected={props.selectedOrganizations}
        onChange={props.onOrganizationsChange}
      />
      <MultiSelect
        label="Types"
        options={props.types}
        selected={props.selectedTypes}
        onChange={props.onTypesChange}
      />
      <MultiSelect
        label="Statuses"
        options={props.statuses}
        selected={props.selectedStatuses}
        onChange={props.onStatusesChange}
      />
      <span className="px-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {props.resultCount} results
      </span>
      {hasFilters && (
        <button
          onClick={clear}
          className="flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-700 transition hover:bg-rose-100"
        >
          <X className="h-3.5 w-3.5" /> Clear
        </button>
      )}
    </div>
  );
}
