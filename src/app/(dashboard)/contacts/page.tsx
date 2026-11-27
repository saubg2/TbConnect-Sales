'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Users,
  Building2,
  KanbanSquare,
  Upload,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Check,
  X,
  Calendar,
  Trash2,
  Sparkles,
  ArrowRight,
  IndianRupee,
  Search,
  ChevronDown,
  Video,
  Clock,
  ExternalLink,
} from 'lucide-react';
import { AppHeader } from '@/components/app-header';
import { CrmFilterBar } from '@/components/crm-filter-bar';

type CrmTab = 'contacts' | 'organizations' | 'pipeline' | 'meetings';
const canonicalOrganization = (value: unknown) => String(value || '').normalize('NFKD').toLowerCase()
  .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');
const cleanOrganizationName = (value: unknown) => String(value || '').trim()
  .replace(/\s*[-–—]+\s*/g, ' ').replace(/\s+/g, ' ');
const regionNames = typeof Intl !== 'undefined' && 'DisplayNames' in Intl
  ? new Intl.DisplayNames(['en'], { type: 'region' })
  : null;
const countryName = (value: unknown) => {
  const country = String(value || '').trim();
  if (!country) return 'Unknown';
  if (/^[A-Za-z]{2}$/.test(country)) {
    try { return regionNames?.of(country.toUpperCase()) || country.toUpperCase(); } catch { return country; }
  }
  return country;
};

type OrganizationSummary = {
  id: string | null;
  name: string;
  type: string;
  website: string | null;
  address: string | null;
  owner: string | null;
  phone: string | null;
  notes: string | null;
  contacts: number;
  countries: Set<string>;
  active: number;
  stages: Set<string>;
};

const pipelineStages = [
  { key: 'QUALIFICATION', label: 'Qualification', altKeys: ['NEW', 'QUALIFICATION'] },
  { key: 'OUTREACH', label: 'Outreach', altKeys: ['OUTREACH'] },
  { key: 'NEEDS_ANALYSIS', label: 'Call Scheduled (Needs Analysis)', altKeys: ['NEEDS_ANALYSIS', 'ENGAGED'] },
  { key: 'FIRST_CALL', label: 'First Call', altKeys: ['FIRST_CALL', 'DEMO_DONE'] },
  { key: 'OBJECTIONS_HANDLED', label: 'Objections Handled', altKeys: ['OBJECTIONS_HANDLED', 'PROPOSAL_PRICE_QUOTE'] },
  { key: 'PROPOSAL', label: 'Proposal', altKeys: ['PROPOSAL', 'NEGOTIATION_REVIEW', 'NEGOTIATING'] },
  { key: 'CLOSED_WON', label: 'Closed Won', altKeys: ['CLOSED_WON', 'COMPLETED'] },
  { key: 'CLOSED_LOST', label: 'Closed Lost', altKeys: ['CLOSED_LOST', 'STALLED', 'OPTED_OUT'] },
];

const getDealStage = (deal: any): string => {
  const s = String(deal?.stage || '').toUpperCase();
  for (const stage of pipelineStages) {
    if (stage.key === s || stage.altKeys.includes(s)) {
      return stage.key;
    }
  }
  return 'QUALIFICATION';
};

const getContactStage = (contact: any): string => {
  const s = String(contact?.stage || 'NEW').toUpperCase();
  for (const stage of pipelineStages) {
    if (stage.key === s || stage.altKeys.includes(s)) {
      return stage.key;
    }
  }
  return 'QUALIFICATION';
};

function AddField({ label, value, onChange, type = 'text', placeholder = '' }: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="space-y-1 text-xs font-bold text-slate-700">
      {label}
      <input
        type={type}
        value={value || ''}
        placeholder={placeholder}
        onChange={event => onChange(event.target.value)}
        className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
      />
    </label>
  );
}

function SearchableContactSelect({
  contacts,
  selectedContactId,
  onSelect,
}: {
  contacts: any[];
  selectedContactId?: string;
  onSelect: (contactId: string) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selectedContact = contacts.find(c => c.id === selectedContactId);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredContacts = contacts.filter(c => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.organisation && c.organisation.toLowerCase().includes(q)) ||
      (c.emailNormalized && c.emailNormalized.toLowerCase().includes(q))
    );
  }).slice(0, 50);

  return (
    <div ref={wrapperRef} className="relative mt-1">
      {selectedContact && !isOpen ? (
        <div className="flex items-center justify-between rounded-md border border-slate-300 bg-white px-3 py-2 text-xs shadow-sm">
          <div className="truncate">
            <span className="font-bold text-slate-900">{selectedContact.name}</span>
            {selectedContact.organisation && (
              <span className="ml-1.5 text-slate-500 font-medium">— {selectedContact.organisation}</span>
            )}
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button
              type="button"
              onClick={() => {
                onSelect('');
                setQuery('');
              }}
              title="Clear contact"
              className="text-slate-400 hover:text-rose-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="text-indigo-600 font-bold text-[11px] hover:underline"
            >
              Change
            </button>
          </div>
        </div>
      ) : (
        <div>
          <div className="relative flex items-center">
            <Search className="absolute left-3 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Type to search contacts by name, company, or email..."
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              className="w-full pl-8 pr-7 py-2 rounded-md border border-slate-300 bg-white font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {isOpen && (
            <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl py-1 text-xs">
              <button
                type="button"
                onClick={() => {
                  onSelect('');
                  setIsOpen(false);
                  setQuery('');
                }}
                className="w-full px-3 py-1.5 text-left text-slate-500 hover:bg-slate-50 font-medium border-b border-slate-100"
              >
                None / Clear selection
              </button>
              {filteredContacts.length === 0 ? (
                <div className="px-3 py-3 text-center text-slate-400 font-medium">
                  No contacts found matching &ldquo;{query}&rdquo;
                </div>
              ) : (
                filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => {
                      onSelect(contact.id);
                      setIsOpen(false);
                      setQuery('');
                    }}
                    className={`w-full px-3 py-2 text-left hover:bg-indigo-50/80 transition-colors flex items-center justify-between ${
                      contact.id === selectedContactId ? 'bg-indigo-50 font-bold' : ''
                    }`}
                  >
                    <div className="truncate">
                      <div className="font-bold text-slate-900">{contact.name}</div>
                      {contact.organisation && (
                        <div className="text-[11px] text-slate-500 truncate">{contact.organisation}</div>
                      )}
                    </div>
                    {contact.emailNormalized && (
                      <span className="font-mono text-[10px] text-slate-400 shrink-0 ml-2">
                        {contact.emailNormalized}
                      </span>
                    )}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SearchableCountryMultiSelect({
  selectedCountries,
  onChange,
}: {
  selectedCountries: string[];
  onChange: (countries: string[]) => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const allAvailableCountries = useMemo(() => {
    const codes = [
      'AU', 'BD', 'BE', 'BJ', 'BR', 'BW', 'BY', 'CA',
      'CD', 'CH', 'CM', 'CN', 'CO', 'DE', 'DK', 'DO',
      'ES', 'ET', 'FR', 'GB', 'GH', 'GM', 'HT', 'ID',
      'IN', 'IT', 'JP', 'KE', 'KG', 'KH', 'KR', 'KW',
      'KZ', 'LK', 'LS', 'MD', 'MG', 'MM', 'MN', 'MW',
      'MX', 'MZ', 'NA', 'NE', 'NG', 'NL', 'NP', 'NZ',
      'PA', 'PE', 'PG', 'PH', 'PK', 'PY', 'RU', 'RW',
      'SB', 'SD', 'SE', 'SG', 'SN', 'SO', 'SZ', 'TH',
      'TJ', 'TW', 'TZ', 'UA', 'UG', 'US', 'VN', 'ZA',
      'ZM', 'ZW'
    ];
    return codes
      .map(code => ({ code, name: countryName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allAvailableCountries;
    return allAvailableCountries.filter(c =>
      c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [allAvailableCountries, query]);

  const toggleCountry = (code: string) => {
    if (selectedCountries.includes(code)) {
      onChange(selectedCountries.filter(c => c !== code));
    } else {
      onChange([...selectedCountries, code]);
    }
  };

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div
        onClick={() => setIsOpen(prev => !prev)}
        className="w-full min-h-[34px] px-2.5 py-1 rounded-md border-2 border-slate-300 bg-white flex flex-wrap items-center gap-1.5 cursor-pointer shadow-xs focus-within:border-indigo-600"
      >
        {selectedCountries.length === 0 ? (
          <span className="text-xs text-slate-400 font-medium">Select country / countries...</span>
        ) : (
          selectedCountries.map(code => (
            <span
              key={code}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-900 font-bold text-xs"
            >
              <span>{countryName(code)}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleCountry(code);
                }}
                className="text-indigo-400 hover:text-indigo-700"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border-2 border-slate-300 bg-white shadow-xl py-1 text-xs">
          <div className="p-1.5 border-b border-slate-200 sticky top-0 bg-white">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2" />
              <input
                type="text"
                autoFocus
                placeholder="Search country..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="w-full pl-7 pr-2 py-1 text-xs border border-slate-200 rounded outline-none focus:border-indigo-600"
              />
            </div>
          </div>
          {filtered.length === 0 ? (
            <div className="px-3 py-3 text-center text-slate-400 font-medium">No country found.</div>
          ) : (
            filtered.map(c => {
              const isChecked = selectedCountries.includes(c.code);
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => toggleCountry(c.code)}
                  className={`w-full px-3 py-1.5 text-left hover:bg-indigo-50/80 transition-colors flex items-center justify-between ${
                    isChecked ? 'bg-indigo-50 font-bold text-indigo-900' : 'text-slate-700 font-medium'
                  }`}
                >
                  <span>{c.name} ({c.code})</span>
                  {isChecked && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

function SearchableCompanySelect({
  organizations,
  value,
  onChange,
  placeholder = 'Search company or enter custom name...',
}: {
  organizations: { name: string; id?: string | null; contacts?: number }[];
  value: string;
  onChange: (value: string, orgId?: string) => void;
  placeholder?: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOrgs = useMemo(() => {
    const q = (isOpen ? query : '').trim().toLowerCase();
    if (!q) return organizations.slice(0, 50);
    return organizations.filter(o => o.name && o.name.toLowerCase().includes(q)).slice(0, 50);
  }, [organizations, query, isOpen]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuery(val);
    onChange(val);
    setIsOpen(true);
  };

  const handleSelectOrg = (orgName: string, orgId?: string | null) => {
    onChange(orgName, orgId || undefined);
    setQuery(orgName);
    setIsOpen(false);
  };

  const handleClear = () => {
    onChange('');
    setQuery('');
    setIsOpen(false);
  };

  const displayVal = isOpen ? query : (value || '');

  return (
    <div ref={wrapperRef} className="relative mt-1">
      <div className="relative flex items-center">
        <Building2 className="absolute left-2.5 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
        <input
          type="text"
          placeholder={placeholder}
          value={displayVal}
          onFocus={() => {
            setQuery(value || '');
            setIsOpen(true);
          }}
          onChange={handleInputChange}
          className="w-full pl-8 pr-7 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-slate-900 text-xs shadow-xs outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5"
            title="Clear company"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl py-1 text-xs">
          {query.trim() && !filteredOrgs.some(o => o.name.toLowerCase() === query.trim().toLowerCase()) && (
            <button
              type="button"
              onClick={() => handleSelectOrg(query.trim())}
              className="w-full px-3 py-1.5 text-left text-indigo-600 hover:bg-indigo-50 font-bold border-b border-slate-100 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Use &ldquo;{query.trim()}&rdquo;
            </button>
          )}
          {filteredOrgs.length === 0 && !query.trim() ? (
            <div className="px-3 py-3 text-center text-slate-400 font-medium">
              Start typing to search companies...
            </div>
          ) : filteredOrgs.length === 0 ? (
            <div className="px-3 py-3 text-center text-slate-400 font-medium">
              No matching company found.
            </div>
          ) : (
            filteredOrgs.map((org) => {
              const isSelected = org.name.toLowerCase() === (value || '').toLowerCase();
              return (
                <button
                  key={org.id || org.name}
                  type="button"
                  onClick={() => handleSelectOrg(org.name, org.id)}
                  className={`w-full px-3 py-1.5 text-left hover:bg-indigo-50/80 transition-colors flex items-center justify-between ${
                    isSelected ? 'bg-indigo-50 font-bold text-indigo-700' : 'text-slate-700 font-medium'
                  }`}
                >
                  <span className="truncate">{org.name}</span>
                  {org.contacts ? (
                    <span className="text-[10px] text-slate-400 shrink-0 ml-2">
                      {org.contacts} {org.contacts === 1 ? 'contact' : 'contacts'}
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [deals, setDeals] = useState<any[]>([]);

  // Real organizations list derived from all contacts in CRM
  const allOrganizations = useMemo(() => {
    const orgMap = new Map<string, { id?: string | null; name: string; contacts: number }>();
    for (const c of contacts) {
      if (!c.organisation || !String(c.organisation).trim()) continue;
      const cleanName = cleanOrganizationName(c.organisation);
      if (!cleanName || cleanName === 'No organization') continue;
      const key = canonicalOrganization(cleanName);
      if (!key) continue;
      const existing = orgMap.get(key);
      if (existing) {
        existing.contacts += 1;
        if (!existing.id && c.organizationId) existing.id = c.organizationId;
      } else {
        orgMap.set(key, {
          id: c.organizationId || null,
          name: cleanName,
          contacts: 1,
        });
      }
    }
    return Array.from(orgMap.values()).sort((a, b) => b.contacts - a.contacts || a.name.localeCompare(b.name));
  }, [contacts]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [contactPage, setContactPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [countryFilters, setCountryFilters] = useState<string[]>([]);
  const [organizationFilters, setOrganizationFilters] = useState<string[]>([]);
  const [typeFilters, setTypeFilters] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<CrmTab>('pipeline');

  // Drag and drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingType, setDraggingType] = useState<'deal' | 'contact' | null>(null);
  const [dragOverStage, setDragOverStage] = useState<string | null>(null);

  // Modal & Drawer State
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [addKind, setAddKind] = useState<'lead' | 'contact' | 'organization'>('lead');
  const [addForm, setAddForm] = useState<Record<string, string>>({ stage: 'QUALIFICATION', probability: '10' });
  const [isCustomDealName, setIsCustomDealName] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Deal Drawer state
  const [selectedDeal, setSelectedDeal] = useState<any | null>(null);
  const [dealEditForm, setDealEditForm] = useState<Record<string, string>>({});
  const [dealSaving, setDealSaving] = useState(false);
  const [dealError, setDealError] = useState<string | null>(null);

  const [csvInput, setCsvInput] = useState('');
  const [importLoading, setImportLoading] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);

  const [selectedContactId, setSelectedContactId] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<any>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [showEventLog, setShowEventLog] = useState(false);
  const [contactDealForm, setContactDealForm] = useState<Record<string, string>>({});
  const [contactDealSaving, setContactDealSaving] = useState(false);
  const [contactDealSuccess, setContactDealSuccess] = useState(false);

  // Relationship Progress state
  const [progressDate, setProgressDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [progressText, setProgressText] = useState('');
  const [progressSaving, setProgressSaving] = useState(false);

  // Next Call scheduling state
  const [nextCallDate, setNextCallDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [nextCallTime, setNextCallTime] = useState('09:30 PM IST');
  const [nextCallZoom, setNextCallZoom] = useState('');
  const [nextCallSaving, setNextCallSaving] = useState(false);

  // User-created meetings state
  const [meetingsList, setMeetingsList] = useState<any[]>([]);
  const [showAddMeetingModal, setShowAddMeetingModal] = useState(false);
  const [newMeetingForm, setNewMeetingForm] = useState({
    title: '',
    contactId: '',
    meetingDate: new Date().toISOString().slice(0, 10),
    meetingTime: '09:30 PM IST',
    zoomLink: '',
    agenda: '',
  });
  const [savingMeeting, setSavingMeeting] = useState(false);

  const fetchMeetings = async () => {
    try {
      const res = await fetch('/api/meetings?workspaceId=ws_default&fromDate=2026-11-27');
      const data = await res.json();
      if (data && data.meetings) {
        setMeetingsList(data.meetings);
      }
    } catch (e) {
      console.error('Failed to load meetings:', e);
    }
  };

  const fetchContacts = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/contacts/crm?workspaceId=ws_default');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to load contacts');
      if (data && data.records) {
        setContacts(data.records);
        setDeals(data.deals || []);
      }
    } catch (e) {
      console.error(e);
      setLoadError(e instanceof Error ? e.message : 'Unable to load contacts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
    fetchMeetings();
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    if (requestedTab === 'contacts' || requestedTab === 'organizations' || requestedTab === 'pipeline' || requestedTab === 'leads' || requestedTab === 'meetings') {
      setActiveTab(requestedTab === 'leads' ? 'pipeline' : (requestedTab as CrmTab));
    } else {
      setActiveTab('pipeline');
    }
    const requestedOrganization = params.get('organization');
    if (requestedOrganization) setOrganizationFilters([requestedOrganization]);
  }, []);

  const selectTab = (tab: CrmTab, organization?: string) => {
    setActiveTab(tab);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', tab);
    if (organization) {
      params.set('organization', organization);
      setOrganizationFilters([organization]);
    } else {
      params.delete('organization');
    }
    window.history.pushState({}, '', `${window.location.pathname}?${params.toString()}`);
  };

  const loadProfile = async (contactId?: string | null, preselectedDeal?: any) => {
    if (!contactId && preselectedDeal) {
      setSelectedContactId(null);
      setProfileLoading(false);
      setShowEventLog(false);
      setContactDealSuccess(false);
      const company = preselectedDeal.organizationName || preselectedDeal.companyName || '';
      const person = preselectedDeal.contactName || '';
      setContactDealForm({
        id: preselectedDeal.id || '',
        name: preselectedDeal.name || computeDealName(person, company),
        companyName: company,
        stage: getDealStage(preselectedDeal),
        amount: preselectedDeal.amount ? String(preselectedDeal.amount) : '',
        closingDate: preselectedDeal.closingDate ? new Date(preselectedDeal.closingDate).toISOString().slice(0, 10) : '',
        description: preselectedDeal.description || '',
      });
      setSelectedProfile({
        contact: {
          id: '',
          name: person || preselectedDeal.name,
          emailNormalized: '',
          organisation: company,
        },
        relationship: {
          stage: getDealStage(preselectedDeal),
          summary: preselectedDeal.description || 'No conversations recorded yet.',
          factsJson: [],
        },
        events: [],
      });
      return;
    }

    if (!contactId) return;

    setSelectedContactId(contactId);
    setProfileLoading(true);
    setShowEventLog(false);
    setContactDealSuccess(false);

    // Synchronously find contact from list and any existing deal
    const contactFromList = contacts.find(c => c.id === contactId);
    const existingDeal = preselectedDeal || deals.find(d => (d.contactId || d.contact_id) === contactId);
    const initialCompany = existingDeal?.organizationName || existingDeal?.companyName || contactFromList?.organisation || '';
    const initialPerson = existingDeal?.contactName || contactFromList?.name || '';
    const initialDealName = existingDeal?.name || computeDealName(initialPerson, initialCompany);
    const initialStage = existingDeal ? getDealStage(existingDeal) : (contactFromList ? getContactStage(contactFromList) : 'FIRST_CALL');

    // Immediately pre-populate form so sidebar opens with company name and deal fields already set
    setContactDealForm({
      id: existingDeal?.id || '',
      name: initialDealName,
      companyName: initialCompany,
      stage: initialStage,
      amount: existingDeal?.amount ? String(existingDeal.amount) : '',
      closingDate: existingDeal?.closingDate ? new Date(existingDeal.closingDate).toISOString().slice(0, 10) : '',
      description: existingDeal?.description || '',
    });

    // Provide optimistic selectedProfile so drawer opens instantly without a blank loading screen
    if (contactFromList) {
      setSelectedProfile((prev: any) => ({
        contact: contactFromList,
        relationship: { stage: initialStage, summary: prev?.relationship?.summary || '', factsJson: prev?.relationship?.factsJson || [] },
        events: prev?.events || [],
      }));
    }

    try {
      const res = await fetch(`/api/contacts/${contactId}?workspaceId=ws_default`);
      const data = await res.json();
      if (data && !data.error) {
        setSelectedProfile(data);
        const resolvedCompany = existingDeal?.organizationName || existingDeal?.companyName || data.contact?.organisation || contactFromList?.organisation || '';
        const resolvedPerson = data.contact?.name || contactFromList?.name || '';
        setContactDealForm(prev => ({
          ...prev,
          id: existingDeal?.id || prev.id || '',
          name: prev.name || existingDeal?.name || computeDealName(resolvedPerson, resolvedCompany),
          companyName: prev.companyName || resolvedCompany,
          stage: prev.stage || (existingDeal ? getDealStage(existingDeal) : (data.relationship?.stage ? getContactStage(data.relationship) : 'FIRST_CALL')),
        }));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setProfileLoading(false);
    }
  };

  const handleToggleSuppression = async (contactId: string, currentSuppressed: boolean) => {
    try {
      await fetch(`/api/contacts/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          isSuppressed: !currentSuppressed,
          reason: !currentSuppressed ? 'Manually suppressed by operator' : undefined,
        }),
      });
      await fetchContacts();
      if (selectedContactId === contactId) {
        await loadProfile(contactId);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImport = async () => {
    if (!csvInput.trim()) return;
    setImportLoading(true);
    try {
      const res = await fetch('/api/contacts/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          csvText: csvInput,
          sourceName: 'web_csv_import',
        }),
      });
      const data = await res.json();
      setImportResult(data);
      await fetchContacts();
    } catch (e) {
      console.error(e);
    } finally {
      setImportLoading(false);
    }
  };

  // Auto-generate Deal name when Contact or Company changes (unless customized by user)
  const computeDealName = (personName: string, companyName: string) => {
    const p = personName.trim();
    const c = companyName.trim();
    if (p && c) return `${p} + ${c}`;
    return p || c || '';
  };

  const handleContactChangeForDeal = (contactId: string) => {
    const contact = contacts.find(c => c.id === contactId);
    const personName = contact ? contact.name : '';
    const compName = addForm.companyName || contact?.organisation || '';
    const nextForm: Record<string, string> = {
      ...addForm,
      contactId,
    };
    if (!addForm.companyName && contact?.organisation) {
      nextForm.companyName = contact.organisation;
    }
    if (contact?.organizationId && !addForm.organizationId) {
      nextForm.organizationId = contact.organizationId;
    }
    if (!isCustomDealName) {
      nextForm.name = computeDealName(personName, compName);
    }
    setAddForm(nextForm);
  };

  const handleCompanyChangeForDeal = (companyName: string, orgId?: string) => {
    const contact = contacts.find(c => c.id === addForm.contactId);
    const personName = contact ? contact.name : '';
    const matchingOrg = allOrganizations.find(o => canonicalOrganization(o.name) === canonicalOrganization(companyName));
    const nextForm: Record<string, string> = {
      ...addForm,
      companyName,
      organizationId: orgId || matchingOrg?.id || addForm.organizationId || '',
    };
    if (!isCustomDealName) {
      nextForm.name = computeDealName(personName, companyName);
    }
    setAddForm(nextForm);
  };

  const openAddModalWithStage = (stageKey?: string) => {
    setAddKind('lead');
    setIsCustomDealName(false);
    setAddError(null);
    setAddForm({
      stage: stageKey || 'QUALIFICATION',
      probability: '10',
      name: '',
      companyName: '',
      contactId: '',
      amount: '',
      closingDate: '',
      description: '',
    });
    setShowAddModal(true);
  };

  const handleAdd = async () => {
    setAddLoading(true);
    setAddError(null);
    try {
      const endpoint = addKind === 'contact' ? '/api/contacts' : addKind === 'organization' ? '/api/organizations' : '/api/deals';
      const selectedContact = contacts.find(contact => contact.id === addForm.contactId);

      let payload: any;
      if (addKind === 'contact') {
        payload = {
          workspaceId: 'ws_default',
          name: addForm.name,
          email: addForm.email,
          organisation: addForm.organisation,
          country: addForm.country,
        };
      } else if (addKind === 'organization') {
        payload = {
          workspaceId: 'ws_default',
          name: addForm.name,
          type: addForm.type,
          website: addForm.website,
          country: addForm.country,
          owner: addForm.owner,
          phone: addForm.phone,
          notes: addForm.notes,
        };
      } else {
        // Lead / Deal
        const matchingOrg = organizations.find(o =>
          canonicalOrganization(o.name) === canonicalOrganization(addForm.companyName)
        );
        payload = {
          workspaceId: 'ws_default',
          name: addForm.name ? addForm.name.trim() : computeDealName(selectedContact?.name || '', addForm.companyName || ''),
          contactId: addForm.contactId || null,
          organizationId: addForm.organizationId || matchingOrg?.id || selectedContact?.organizationId || null,
          stage: addForm.stage || 'QUALIFICATION',
          amount: addForm.amount ? Number(addForm.amount) : null,
          closingDate: addForm.closingDate || null,
          probability: Number(addForm.probability || '10'),
          description: addForm.description || null,
          owner: addForm.owner || 'saubconsulting',
        };
      }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Unable to add ${addKind}`);
      setShowAddModal(false);
      setAddForm({ stage: 'QUALIFICATION', probability: '10' });
      await fetchContacts();
      selectTab(addKind === 'organization' ? 'organizations' : addKind === 'lead' ? 'pipeline' : 'contacts');
    } catch (error) {
      setAddError(error instanceof Error ? error.message : `Unable to add ${addKind}`);
    } finally {
      setAddLoading(false);
    }
  };

  // Drag and drop handler
  const handleDrop = async (e: React.DragEvent, targetStageKey: string) => {
    e.preventDefault();
    setDragOverStage(null);
    setDraggingId(null);
    setDraggingType(null);

    try {
      const raw = e.dataTransfer.getData('text/plain');
      if (!raw) return;
      const { type, id } = JSON.parse(raw);

      if (type === 'deal') {
        const deal = deals.find(d => d.id === id);
        if (!deal) return;
        const currentStage = getDealStage(deal);
        if (currentStage === targetStageKey) return;

        // Optimistic UI update
        const prevDeals = [...deals];
        setDeals(deals.map(d => d.id === id ? { ...d, stage: targetStageKey } : d));

        try {
          const res = await fetch(`/api/deals/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspaceId: 'ws_default', stage: targetStageKey }),
          });
          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to update deal stage');
          }
          const data = await res.json();
          if (data.deal) {
            setDeals(current => current.map(d => d.id === id ? { ...d, ...data.deal } : d));
          }
        } catch (err: any) {
          console.error('Failed to move deal:', err);
          setDeals(prevDeals); // Revert
          alert(`Error moving deal: ${err.message}`);
        }
      } else if (type === 'contact') {
        const contact = contacts.find(c => c.id === id);
        if (!contact) return;
        const currentStage = getContactStage(contact);
        if (currentStage === targetStageKey) return;

        // Optimistic UI update
        const prevContacts = [...contacts];
        setContacts(contacts.map(c => c.id === id ? { ...c, stage: targetStageKey } : c));

        try {
          const res = await fetch(`/api/contacts/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspaceId: 'ws_default', stage: targetStageKey }),
          });
          if (!res.ok) {
            const err = await res.json();
            throw new Error(err.error || 'Failed to update contact stage');
          }
        } catch (err: any) {
          console.error('Failed to move contact:', err);
          setContacts(prevContacts); // Revert
          alert(`Error moving contact: ${err.message}`);
        }
      }
    } catch (err) {
      console.error('Drag and drop error:', err);
    }
  };

  // Open deal detail drawer
  const openDealDrawer = (deal: any) => {
    const contactId = deal.contactId || deal.contact_id;
    if (contactId) {
      loadProfile(contactId, deal);
      return;
    }
    const matchingContact = contacts.find(c =>
      (deal.contactName && c.name.toLowerCase() === deal.contactName.toLowerCase()) ||
      (deal.organizationName && c.organisation && c.organisation.toLowerCase() === deal.organizationName.toLowerCase())
    );
    if (matchingContact) {
      loadProfile(matchingContact.id, deal);
      return;
    }
    loadProfile(null, deal);
  };

  const handleUpdateContactCountries = async (contactId: string, countries: string[]) => {
    const countryString = countries.join(', ');
    try {
      const res = await fetch(`/api/contacts/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          country: countryString,
        }),
      });
      if (!res.ok) throw new Error('Failed to update country');
      setSelectedProfile((prev: any) => ({
        ...prev,
        contact: {
          ...prev.contact,
          country: countryString,
        },
      }));
      setContacts(current => current.map(c => c.id === contactId ? {
        ...c,
        country: countryString,
      } : c));
    } catch (e: any) {
      alert(`Error updating countries: ${e.message}`);
    }
  };

  const handleSaveContactDeal = async () => {
    if (!selectedProfile?.contact) return;
    setContactDealSaving(true);
    setContactDealSuccess(false);

    try {
      const contactId = selectedProfile.contact.id;
      const matchingOrg = allOrganizations.find(o =>
        canonicalOrganization(o.name) === canonicalOrganization(contactDealForm.companyName)
      );
      const targetStage = contactDealForm.stage || 'FIRST_CALL';
      const companyVal = contactDealForm.companyName?.trim() || '';

      if (contactDealForm.id) {
        // Update existing deal
        const res = await fetch(`/api/deals/${contactDealForm.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            name: contactDealForm.name.trim(),
            contactId,
            organizationId: matchingOrg?.id || selectedProfile.contact.organizationId || null,
            stage: targetStage,
            amount: contactDealForm.amount ? Number(contactDealForm.amount) : null,
            closingDate: contactDealForm.closingDate || null,
            description: contactDealForm.description || null,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to update deal');
        if (data.deal) {
          const enriched = {
            ...data.deal,
            organizationName: companyVal || matchingOrg?.name || selectedProfile.contact.organisation,
            contactName: selectedProfile.contact.name,
          };
          setDeals(current => current.map(d => d.id === contactDealForm.id ? { ...d, ...enriched } : d));
        }
      } else {
        // Create new deal
        const res = await fetch('/api/deals', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            name: contactDealForm.name.trim(),
            contactId,
            organizationId: matchingOrg?.id || selectedProfile.contact.organizationId || null,
            stage: targetStage,
            amount: contactDealForm.amount ? Number(contactDealForm.amount) : null,
            closingDate: contactDealForm.closingDate || null,
            description: contactDealForm.description || null,
            probability: 20,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to create deal');
        if (data.deal) {
          const enriched = {
            ...data.deal,
            organizationName: companyVal || matchingOrg?.name || selectedProfile.contact.organisation,
            contactName: selectedProfile.contact.name,
          };
          setDeals(current => [enriched, ...current]);
          setContactDealForm(f => ({ ...f, id: data.deal.id }));
        }
      }

      // Also update contact stage and organisation
      await fetch(`/api/contacts/${contactId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          stage: targetStage,
          organisation: companyVal || undefined,
          organizationId: matchingOrg?.id || undefined,
        }),
      });

      setSelectedProfile((prev: any) => ({
        ...prev,
        contact: {
          ...prev.contact,
          organisation: companyVal || prev.contact.organisation,
          organizationId: matchingOrg?.id || prev.contact.organizationId,
        },
        relationship: { ...prev.relationship, stage: targetStage },
      }));

      setContacts(current => current.map(c => c.id === contactId ? {
        ...c,
        stage: targetStage,
        organisation: companyVal || c.organisation,
        organizationId: matchingOrg?.id || c.organizationId,
      } : c));

      setContactDealSuccess(true);
      setTimeout(() => setContactDealSuccess(false), 3000);
      await fetchContacts();
    } catch (err: any) {
      alert(`Error saving deal: ${err.message}`);
    } finally {
      setContactDealSaving(false);
    }
  };

  const handleAddProgress = async () => {
    const text = progressText.trim();
    if (!text) return;
    const date = progressDate || new Date().toISOString().slice(0, 10);
    const newEntry = `[${date}] ${text}`;
    setProgressSaving(true);
    try {
      if (selectedProfile?.contact?.id) {
        const res = await fetch(`/api/contacts/${selectedProfile.contact.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            addProgress: { date, text },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to add progress note');
        if (data.relationship) {
          setSelectedProfile((prev: any) => ({
            ...prev,
            relationship: data.relationship,
          }));
        }
      } else if (contactDealForm.id) {
        const res = await fetch(`/api/deals/${contactDealForm.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            addNote: { date, text },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to add note');
        setSelectedProfile((prev: any) => ({
          ...prev,
          relationship: {
            ...prev?.relationship,
            factsJson: [...(prev?.relationship?.factsJson || []), newEntry],
          },
        }));
      } else {
        setSelectedProfile((prev: any) => ({
          ...prev,
          relationship: {
            ...prev?.relationship,
            factsJson: [...(prev?.relationship?.factsJson || []), newEntry],
          },
        }));
      }
      setProgressText('');
    } catch (err: any) {
      alert(`Error adding note: ${err.message}`);
    } finally {
      setProgressSaving(false);
    }
  };

  const handleDeleteProgress = async (idx: number) => {
    if (!selectedProfile?.contact?.id) return;
    try {
      const res = await fetch(`/api/contacts/${selectedProfile.contact.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          deleteProgressIndex: idx,
        }),
      });
      const data = await res.json();
      if (data.relationship) {
        setSelectedProfile((prev: any) => ({
          ...prev,
          relationship: data.relationship,
        }));
      }
    } catch (err: any) {
      console.error('Failed to delete progress:', err);
    }
  };

  const handleAddNextCall = async () => {
    const date = nextCallDate || new Date().toISOString().slice(0, 10);
    const time = nextCallTime.trim() || 'TBD';
    const zoom = nextCallZoom.trim();
    let text = `Next call scheduled: ${date} at ${time} IST`;
    if (zoom) text += ` | Zoom: ${zoom}`;

    setNextCallSaving(true);
    try {
      if (selectedProfile?.contact?.id) {
        const res = await fetch(`/api/contacts/${selectedProfile.contact.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            addProgress: { date, text },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to schedule next call');
        if (data.relationship) {
          setSelectedProfile((prev: any) => ({
            ...prev,
            relationship: data.relationship,
          }));
        }
      } else if (contactDealForm.id) {
        const res = await fetch(`/api/deals/${contactDealForm.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            addNote: { date, text },
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to schedule next call');
        setSelectedProfile((prev: any) => ({
          ...prev,
          relationship: {
            ...prev?.relationship,
            factsJson: [...(prev?.relationship?.factsJson || []), `[${date}] ${text}`],
          },
        }));
      }
      // Also insert into meetings table
      await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          contactId: selectedProfile?.contact?.id || null,
          dealId: contactDealForm.id || null,
          title: `Call with ${selectedProfile?.contact?.name || contactDealForm.name || 'Contact'}`,
          meetingDate: date,
          meetingTime: time,
          zoomLink: zoom || null,
          agenda: text,
        }),
      });
      await fetchMeetings();
      setNextCallZoom('');
    } catch (err: any) {
      alert(`Error scheduling next call: ${err.message}`);
    } finally {
      setNextCallSaving(false);
    }
  };

  const handleCreateMeeting = async () => {
    if (!newMeetingForm.meetingDate) {
      alert('Please select a meeting date.');
      return;
    }
    setSavingMeeting(true);
    try {
      const selectedC = contacts.find(c => c.id === newMeetingForm.contactId);
      const res = await fetch('/api/meetings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          contactId: newMeetingForm.contactId || null,
          title: newMeetingForm.title.trim() || (selectedC ? `Meeting with ${selectedC.name}` : 'Scheduled Meeting'),
          meetingDate: newMeetingForm.meetingDate,
          meetingTime: newMeetingForm.meetingTime || '09:30 PM IST',
          zoomLink: newMeetingForm.zoomLink || null,
          agenda: newMeetingForm.agenda || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create meeting');

      // Also record into relationship progress notes if contact selected
      if (newMeetingForm.contactId) {
        const noteText = `Meeting scheduled: ${newMeetingForm.meetingDate} at ${newMeetingForm.meetingTime}${newMeetingForm.zoomLink ? ` | Zoom: ${newMeetingForm.zoomLink}` : ''}${newMeetingForm.agenda ? ` | Agenda: ${newMeetingForm.agenda}` : ''}`;
        await fetch(`/api/contacts/${newMeetingForm.contactId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workspaceId: 'ws_default',
            addProgress: { date: newMeetingForm.meetingDate, text: noteText },
          }),
        });
      }

      setShowAddMeetingModal(false);
      setNewMeetingForm({
        title: '',
        contactId: '',
        meetingDate: new Date().toISOString().slice(0, 10),
        meetingTime: '09:30 PM IST',
        zoomLink: '',
        agenda: '',
      });
      await fetchMeetings();
      await fetchContacts();
    } catch (e: any) {
      alert(`Error saving meeting: ${e.message}`);
    } finally {
      setSavingMeeting(false);
    }
  };

  const handleDeleteMeeting = async (meetingId: string) => {
    if (!confirm('Are you sure you want to remove this meeting?')) return;
    try {
      const res = await fetch(`/api/meetings/${meetingId}?workspaceId=ws_default`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete meeting');
      setMeetingsList(current => current.filter(m => m.id !== meetingId));
    } catch (e: any) {
      alert(`Error deleting meeting: ${e.message}`);
    }
  };

  const handleSaveDealEdit = async () => {
    if (!selectedDeal) return;
    setDealSaving(true);
    setDealError(null);
    try {
      const matchingOrg = organizations.find(o =>
        canonicalOrganization(o.name) === canonicalOrganization(dealEditForm.companyName)
      );
      const res = await fetch(`/api/deals/${selectedDeal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspaceId: 'ws_default',
          name: dealEditForm.name.trim(),
          stage: dealEditForm.stage || 'QUALIFICATION',
          contactId: dealEditForm.contactId || null,
          organizationId: matchingOrg?.id || selectedDeal.organizationId || null,
          amount: dealEditForm.amount ? Number(dealEditForm.amount) : null,
          closingDate: dealEditForm.closingDate || null,
          description: dealEditForm.description || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update deal');
      if (data.deal) {
        setDeals(current => current.map(d => d.id === selectedDeal.id ? { ...d, ...data.deal } : d));
        setSelectedDeal(data.deal);
      }
      setSelectedDeal(null);
      await fetchContacts();
    } catch (e: any) {
      setDealError(e.message);
    } finally {
      setDealSaving(false);
    }
  };

  const handleDeleteDeal = async (dealId: string) => {
    if (!confirm('Are you sure you want to delete this deal?')) return;
    setDealSaving(true);
    try {
      const res = await fetch(`/api/deals/${dealId}?workspaceId=ws_default`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to delete deal');
      }
      setDeals(current => current.filter(d => d.id !== dealId));
      setSelectedDeal(null);
      setContactDealForm(f => ({ ...f, id: '' }));
      if (!selectedContactId) {
        setSelectedProfile(null);
      }
      await fetchContacts();
    } catch (e: any) {
      alert(`Error deleting deal: ${e.message}`);
    } finally {
      setDealSaving(false);
    }
  };

  const loadSampleCSV = (count: 2 | 5 | 100) => {
    if (count === 2) {
      setCsvInput(`Name,Email,Company,Country,Tags,Suppressed,Reason
Saurabh Sharma,saurabhjaipur@gmail.com,Jaipur Tech,India,vip;test-lead,false,
Saub Consulting,saubconsulting@gmail.com,Saub Consulting,India,vip;client,false,`);
    } else if (count === 5) {
      setCsvInput(`Name,Email,Company,Country,Tags,Suppressed,Reason
Alice Walker,alice@enterprise.com,Enterprise Tech,United States,vip;partner,false,
Bob Smith,bob@samplecorp.io,SampleCorp,United Kingdom,tier-1,true,Requested do not contact
Carlos Ray,carlos@innovate.co,Innovate Co,Canada,inbound,false,
Diana Prince,diana@themyscira.gov,Gov Services,Greece,lead,false,
Alice Walker,alice@enterprise.com,Enterprise Tech,United States,duplicate,false,`);
    } else {
      let rows = 'Name,Email,Company,Country,Tags,Suppressed,Reason\n';
      for (let i = 1; i <= 100; i++) {
        const isSupp = i % 15 === 0;
        rows += `Partner User ${i},partner${i}@cloudscale${i % 10}.com,CloudScale ${i % 5},United States,imported-100;tier-${(i % 3) + 1},${isSupp},${isSupp ? 'Compliance suppression' : ''}\n`;
      }
      rows += `Partner User 1,partner1@cloudscale1.com,CloudScale 1,United States,duplicate-entry,false,\n`;
      rows += `Partner User 2,partner2@cloudscale2.com,CloudScale 2,United States,duplicate-entry,false,\n`;
      setCsvInput(rows);
    }
  };

  const visibleContacts = contacts.filter((contact) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [contact.name, contact.emailNormalized, contact.organisation, contact.country]
      .some(value => String(value || '').toLowerCase().includes(query));
    const matchesStatus = statusFilters.length === 0 || statusFilters.includes(contact.isSuppressed ? 'suppressed' : 'active');
    const effectiveCountry = contact.country || '';
    const matchesCountry = countryFilters.length === 0 || countryFilters.includes(effectiveCountry || '__unknown__');
    const organizationKey = contact.organisation ? canonicalOrganization(contact.organisation) : '__unknown__';
    const matchesOrganization = organizationFilters.length === 0 || organizationFilters.includes(organizationKey);
    const matchesType = typeFilters.length === 0 || typeFilters.includes(contact.organizationType || 'Other');
    return matchesSearch && matchesStatus && matchesCountry && matchesOrganization && matchesType;
  });

  const visibleDeals = deals.filter((deal) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    const contact = contacts.find(c => c.id === deal.contactId);
    const company = deal.organizationName || deal.companyName || contact?.organisation || '';
    const contactName = deal.contactName || contact?.name || '';
    return [deal.name, contactName, company, deal.description, deal.stage]
      .some(value => String(value || '').toLowerCase().includes(query));
  });

  const CONTACTS_PER_PAGE = 100;
  const contactPageCount = Math.max(1, Math.ceil(visibleContacts.length / CONTACTS_PER_PAGE));
  const pagedContacts = visibleContacts.slice(
    (contactPage - 1) * CONTACTS_PER_PAGE,
    contactPage * CONTACTS_PER_PAGE,
  );

  useEffect(() => {
    setContactPage(1);
  }, [search, statusFilters, countryFilters, organizationFilters, typeFilters]);

  useEffect(() => {
    if (contactPage > contactPageCount) setContactPage(contactPageCount);
  }, [contactPage, contactPageCount]);

  const countryOptions = ['__unknown__', ...Array.from(new Set(contacts
    .map(contact => contact.country)
    .filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b))]
    .map(value => ({ value, label: value === '__unknown__' ? 'Unknown country' : countryName(value) }));

  const organizationLabels = contacts.reduce<Map<string, string>>((map, contact) => {
    if (contact.organisation) {
      const key = canonicalOrganization(contact.organisation);
      if (!map.has(key)) map.set(key, cleanOrganizationName(contact.organisation));
    }
    return map;
  }, new Map());

  const organizationOptions = [{ value: '__unknown__', label: 'No organization' }, ...Array.from(organizationLabels)
    .map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label))];

  const typeOptions = Array.from(new Set(contacts
    .map(contact => contact.organizationType || 'Other')
    .filter(Boolean) as string[])).sort((a, b) => a.localeCompare(b)).map(value => ({ value, label: value }));

  const organizationMap = visibleContacts.reduce<Map<string, OrganizationSummary>>((grouped, contact) => {
    const name = contact.organisation
      ? (organizationLabels.get(canonicalOrganization(contact.organisation)) || cleanOrganizationName(contact.organisation))
      : 'No organization';
    const groupKey = canonicalOrganization(name) || '__unknown__';
    const current = grouped.get(groupKey) || {
      id: contact.organizationId || null,
      name,
      type: contact.organizationType || 'Other',
      website: contact.organizationWebsite || null,
      address: contact.organizationAddress || null,
      owner: contact.organizationOwner || null,
      phone: contact.organizationPhone || null,
      notes: contact.organizationNotes || null,
      contacts: 0,
      countries: new Set<string>(),
      active: 0,
      stages: new Set<string>(),
    };
    current.contacts += 1;
    if (contact.country) current.countries.add(contact.country);
    if (!contact.isSuppressed) current.active += 1;
    current.stages.add(contact.stage || 'NEW');
    grouped.set(groupKey, current);
    return grouped;
  }, new Map<string, OrganizationSummary>());

  const organizations = Array.from(organizationMap.values())
    .sort((a, b) => b.contacts - a.contacts || a.name.localeCompare(b.name));

  // Active meetings explicitly created/scheduled by user
  const visibleMeetings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const sorted = [...meetingsList].sort((a, b) => {
      const dComp = String(a.meetingDate).localeCompare(String(b.meetingDate));
      if (dComp !== 0) return dComp;
      return String(a.meetingTime || '').localeCompare(String(b.meetingTime || ''));
    });
    if (!q) return sorted;
    return sorted.filter(m =>
      (m.title && m.title.toLowerCase().includes(q)) ||
      (m.contactName && m.contactName.toLowerCase().includes(q)) ||
      (m.contactOrganisation && m.contactOrganisation.toLowerCase().includes(q)) ||
      (m.contactEmail && m.contactEmail.toLowerCase().includes(q)) ||
      (m.agenda && m.agenda.toLowerCase().includes(q)) ||
      (m.meetingDate && m.meetingDate.includes(q))
    );
  }, [meetingsList, search]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col">
      <AppHeader actions={
        <div className="flex items-center gap-2">
          <button
            onClick={() => openAddModalWithStage('QUALIFICATION')}
            className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-100 hover:text-slate-900"
          >
            <Plus className="h-4 w-4" /> Add
          </button>
          <button
            onClick={() => {
              setShowImportModal(true);
              setImportResult(null);
            }}
            className="flex items-center gap-1.5 rounded-md border border-slate-900 bg-slate-900 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
          >
            <Upload className="w-4 h-4" />
            Import CSV
          </button>
        </div>
      } />

      <main className="w-full px-5 py-4 space-y-3 flex-1 flex flex-col">
        <div className="flex items-end justify-between border-b border-slate-200">
          <div className="flex items-end gap-1">
            {([
              ['pipeline', 'Leads', KanbanSquare],
              ['contacts', 'Contacts', Users],
              ['organizations', 'Organizations', Building2],
              ['meetings', 'Meetings', Calendar],
            ] as const).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => selectTab(key)}
                className={`flex items-center gap-2 rounded-t-lg border-x border-t px-5 py-2.5 text-xs font-bold transition ${
                  activeTab === key
                    ? 'border-slate-200 bg-white text-slate-900 shadow-sm -mb-[1px]'
                    : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100/60'
                }`}
              >
                <Icon className={`h-4 w-4 ${activeTab === key ? 'text-indigo-600' : 'text-slate-400'}`} />
                {label}
              </button>
            ))}
          </div>
          <div className="pb-2 text-xs font-semibold text-slate-500">
            {activeTab === 'pipeline' && (
              <span>
                {deals.length} {deals.length === 1 ? 'deal' : 'deals'}
                {deals.length > 0 && ` · ₹${deals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0).toLocaleString('en-IN')}`}
              </span>
            )}
            {activeTab === 'contacts' && `${visibleContacts.length} contacts`}
            {activeTab === 'organizations' && `${organizations.length} organizations`}
            {activeTab === 'meetings' && `${visibleMeetings.length} upcoming ${visibleMeetings.length === 1 ? 'meeting' : 'meetings'}`}
          </div>
        </div>

        <CrmFilterBar
          search={search}
          onSearchChange={setSearch}
          countries={countryOptions}
          selectedCountries={countryFilters}
          onCountriesChange={setCountryFilters}
          organizations={organizationOptions}
          selectedOrganizations={organizationFilters}
          onOrganizationsChange={setOrganizationFilters}
          types={typeOptions}
          selectedTypes={typeFilters}
          onTypesChange={setTypeFilters}
          statuses={[{ value: 'active', label: 'Eligible' }, { value: 'suppressed', label: 'Suppressed' }]}
          selectedStatuses={statusFilters}
          onStatusesChange={setStatusFilters}
          resultCount={visibleContacts.length}
        />

        {loading && (
          <div className="py-12 text-center text-xs font-bold text-slate-500">
            Loading CRM data...
          </div>
        )}

        {loadError && (
          <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-xs font-bold text-red-700">
            {loadError}
          </div>
        )}

        {/* Contacts Tab */}
        {!loading && activeTab === 'contacts' && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Country</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {pagedContacts.map(contact => (
                  <tr key={contact.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-900">
                      <button
                        onClick={() => loadProfile(contact.id)}
                        className="text-left hover:text-indigo-600 hover:underline"
                      >
                        {contact.name}
                      </button>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-600">{contact.emailNormalized}</td>
                    <td className="px-4 py-3 text-slate-700">{contact.organisation || '—'}</td>
                    <td className="px-4 py-3 text-slate-700">{countryName(contact.country)}</td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {contact.stage || 'NEW'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => handleToggleSuppression(contact.id, contact.isSuppressed)}
                        className={`text-[11px] font-bold ${
                          contact.isSuppressed ? 'text-emerald-700 hover:underline' : 'text-slate-400 hover:text-rose-600'
                        }`}
                      >
                        {contact.isSuppressed ? 'Unsuppress' : 'Suppress'}
                      </button>
                    </td>
                  </tr>
                ))}
                {pagedContacts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-xs text-slate-400">
                      No contacts found matching the filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Organizations Tab */}
        {!loading && activeTab === 'organizations' && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Contacts</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3">Countries</th>
                  <th className="px-4 py-3">Website</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {organizations.map(org => (
                  <tr key={org.name} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 font-bold text-slate-900">{org.name}</td>
                    <td className="px-4 py-3 text-slate-600">{org.type}</td>
                    <td className="px-4 py-3 font-bold">{org.contacts}</td>
                    <td className="px-4 py-3 text-emerald-700 font-bold">{org.active}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {Array.from(org.countries).map(countryName).join(', ') || '—'}
                    </td>
                    <td className="px-4 py-3 text-indigo-600">
                      {org.website ? (
                        <a href={org.website.startsWith('http') ? org.website : `https://${org.website}`} target="_blank" rel="noreferrer" className="hover:underline">
                          {org.website}
                        </a>
                      ) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Meetings Tab */}
        {!loading && activeTab === 'meetings' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-white px-4 py-3 rounded-xl border border-slate-200 shadow-xs">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold text-slate-900">
                  Scheduled Meetings (From Today Onwards)
                </span>
                <span className="text-[11px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded">
                  {visibleMeetings.length} {visibleMeetings.length === 1 ? 'meeting' : 'meetings'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMeetingModal(true)}
                  className="flex items-center gap-1.5 rounded-md bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Schedule Meeting
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 font-bold uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Contact</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Title / Agenda</th>
                    <th className="px-4 py-3">Meeting Link</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {visibleMeetings.map(m => {
                    const isToday = m.meetingDate === '2026-11-27';
                    return (
                      <tr key={m.id} className={`hover:bg-slate-50/80 transition-colors ${isToday ? 'bg-amber-50/40' : ''}`}>
                        {/* Date */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded border ${
                              isToday
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-indigo-50 text-indigo-900 border-indigo-200'
                            }`}>
                              {m.meetingDate}
                            </span>
                            {isToday && (
                              <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-200 text-amber-900">
                                Today
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Time */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-1 font-semibold text-slate-700">
                            <Clock className="w-3.5 h-3.5 text-slate-400" />
                            {m.meetingTime}
                          </div>
                        </td>

                        {/* Contact */}
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-slate-900">{m.contactName || 'Unassigned'}</div>
                          {m.contactEmail && <div className="font-mono text-[11px] text-slate-500">{m.contactEmail}</div>}
                        </td>

                        {/* Organization */}
                        <td className="px-4 py-3.5 font-semibold text-slate-800">
                          {m.contactOrganisation || '—'}
                        </td>

                        {/* Country */}
                        <td className="px-4 py-3.5 text-slate-600">
                          {countryName(m.contactCountry)}
                        </td>

                        {/* Title & Agenda */}
                        <td className="px-4 py-3.5 text-slate-700 max-w-md">
                          <div className="font-bold text-slate-900">{m.title || 'Meeting'}</div>
                          {m.agenda && <div className="line-clamp-2 text-xs font-normal text-slate-600 mt-0.5">{m.agenda}</div>}
                        </td>

                        {/* Link */}
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {m.zoomLink ? (
                            <a
                              href={m.zoomLink}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-bold bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded border border-indigo-200 transition"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Join
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400 font-mono text-[11px]">—</span>
                          )}
                        </td>

                        {/* Action */}
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {m.contactId && (
                              <button
                                type="button"
                                onClick={() => loadProfile(m.contactId)}
                                className="rounded-md border border-slate-300 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 shadow-2xs transition"
                              >
                                Profile
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteMeeting(m.id)}
                              className="text-slate-400 hover:text-rose-600 p-1 transition"
                              title="Delete meeting"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {visibleMeetings.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-xs text-slate-400">
                        No scheduled meetings found. Click &ldquo;Schedule Meeting&rdquo; to add one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Pipeline Tab with Drag and Drop */}
        {!loading && activeTab === 'pipeline' && (
          <div className="flex-1 pb-4">
            {/* Option A: contacts with active deals graduate into their Deal card, hiding duplicate contact cards */}
            <div className="grid min-w-[1500px] grid-cols-8 gap-3 overflow-x-auto">
              {pipelineStages.map(stage => {
                const dealContactIds = new Set(deals.map(d => d.contactId || d.contact_id).filter(Boolean));
                const stageDeals = visibleDeals.filter(deal => getDealStage(deal) === stage.key);
                const stageContacts = visibleContacts.filter(contact =>
                  getContactStage(contact) === stage.key && !dealContactIds.has(contact.id)
                );
                const stageTotalAmount = stageDeals.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
                const isOver = dragOverStage === stage.key;

                return (
                  <section
                    key={stage.key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverStage !== stage.key) setDragOverStage(stage.key);
                    }}
                    onDragLeave={(e) => {
                      if (e.currentTarget.contains(e.relatedTarget as Node)) return;
                      setDragOverStage(null);
                    }}
                    onDrop={(e) => handleDrop(e, stage.key)}
                    className={`flex flex-col rounded-xl border bg-slate-200/60 p-2.5 transition-all min-h-[calc(100vh-220px)] shadow-xs ${
                      isOver
                        ? 'border-indigo-600 bg-indigo-50/90 ring-2 ring-indigo-500 shadow-md'
                        : 'border-slate-300'
                    }`}
                  >
                    {/* Stage Header */}
                    <header className="flex items-start justify-between pb-2 mb-2 border-b border-slate-300">
                      <div>
                        <div className="text-xs font-black text-slate-900">{stage.label}</div>
                        <div className="mt-0.5 text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                          <span>{stageDeals.length} {stageDeals.length === 1 ? 'deal' : 'deals'}</span>
                          {stageTotalAmount > 0 && (
                            <span className="text-emerald-900 font-black bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 rounded text-[10px]">
                              · ₹{stageTotalAmount.toLocaleString('en-IN')}
                            </span>
                          )}
                          {stageContacts.length > 0 && (
                            <span className="text-slate-600 font-bold">
                              ({stageContacts.length} contacts)
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => openAddModalWithStage(stage.key)}
                        title={`Add deal to ${stage.label}`}
                        className="rounded-md p-1 text-slate-600 hover:bg-white hover:text-slate-950 hover:shadow-xs transition"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </header>

                    {/* Cards Container */}
                    <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
                      {/* Deals List */}
                      {stageDeals.map(deal => {
                        const contact = contacts.find(c => c.id === deal.contactId);
                        const companyName = deal.organizationName || deal.companyName || contact?.organisation || '';
                        const contactName = deal.contactName || contact?.name || '';
                        const isDragging = draggingId === deal.id;

                        return (
                          <div
                            key={deal.id}
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'deal', id: deal.id }));
                              e.dataTransfer.effectAllowed = 'move';
                              setDraggingId(deal.id);
                              setDraggingType('deal');
                            }}
                            onDragEnd={() => {
                              setDraggingId(null);
                              setDraggingType(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => openDealDrawer(deal)}
                            className={`group relative cursor-grab active:cursor-grabbing rounded-lg border-2 border-slate-300 bg-white p-2.5 shadow-xs hover:shadow-md hover:border-indigo-600 transition-all ${
                              isDragging ? 'opacity-30 scale-95 border-dashed border-indigo-600 ring-2 ring-indigo-400' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="font-black text-xs text-slate-950 group-hover:text-indigo-600 transition-colors line-clamp-2">
                                {deal.name}
                              </div>
                              {deal.amount ? (
                                <span className="shrink-0 rounded bg-emerald-100 border border-emerald-300 px-1.5 py-0.5 text-[10px] font-black text-emerald-900">
                                  ₹{Number(deal.amount).toLocaleString('en-IN')}
                                </span>
                              ) : null}
                            </div>

                            {(companyName || contactName) && (
                              <div className="mt-2 space-y-1 border-t border-slate-200 pt-1.5 text-[11px]">
                                {companyName && (
                                  <div className="flex items-center gap-1.5 font-bold text-slate-900 truncate">
                                    <Building2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span className="truncate">{companyName}</span>
                                  </div>
                                )}
                                {contactName && (
                                  <div className="flex items-center gap-1.5 font-semibold text-slate-800 truncate">
                                    <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span className="truncate">{contactName}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {deal.closingDate && (
                              <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-slate-700">
                                <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                <span>{new Date(deal.closingDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                              </div>
                            )}

                            {deal.description && (
                              <div className="mt-1.5 line-clamp-2 text-[10px] text-slate-800 font-medium bg-slate-100 p-1.5 rounded border border-slate-300">
                                {deal.description}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* Contacts List in this stage */}
                      {stageContacts.length > 0 && (
                        <div className="pt-2">
                          {stageDeals.length > 0 && (
                            <div className="text-[10px] font-black uppercase tracking-wider text-slate-700 mb-1.5 px-0.5">
                              Contacts ({stageContacts.length})
                            </div>
                          )}
                          <div className="space-y-1.5">
                            {stageContacts.slice(0, 50).map(contact => {
                              const isDragging = draggingId === contact.id;
                              return (
                                <div
                                  key={contact.id}
                                  draggable
                                  onDragStart={(e) => {
                                    e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'contact', id: contact.id }));
                                    e.dataTransfer.effectAllowed = 'move';
                                    setDraggingId(contact.id);
                                    setDraggingType('contact');
                                  }}
                                  onDragEnd={() => {
                                    setDraggingId(null);
                                    setDraggingType(null);
                                    setDragOverStage(null);
                                  }}
                                  onClick={() => loadProfile(contact.id)}
                                  className={`cursor-grab active:cursor-grabbing rounded-lg border-2 border-slate-300 bg-white p-2.5 text-left hover:border-indigo-500 hover:shadow-xs shadow-2xs transition ${
                                    isDragging ? 'opacity-30 border-dashed border-indigo-500' : ''
                                  }`}
                                >
                                  <div className="truncate text-xs font-black text-slate-950">
                                    {contact.name}
                                  </div>
                                  {contact.organisation && (
                                    <div className="truncate text-[11px] font-bold text-slate-800 mt-0.5">
                                      {contact.organisation}
                                    </div>
                                  )}
                                  <div className="truncate font-mono text-[10px] text-slate-600 font-medium mt-0.5">
                                    {contact.emailNormalized}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Empty Stage State */}
                      {stageDeals.length === 0 && stageContacts.length === 0 && (
                        <div className="rounded-lg border-2 border-dashed border-slate-300 bg-white/40 py-12 text-center text-xs font-black text-slate-600">
                          Drop deal or lead here
                        </div>
                      )}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddMeetingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 font-sans">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-300 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Schedule Meeting</h3>
              </div>
              <button onClick={() => setShowAddMeetingModal(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              {/* Contact Selection */}
              <div>
                <label className="font-bold text-slate-700">Contact</label>
                <SearchableContactSelect
                  contacts={contacts}
                  selectedContactId={newMeetingForm.contactId}
                  onSelect={(id) => {
                    const c = contacts.find(item => item.id === id);
                    setNewMeetingForm(f => ({
                      ...f,
                      contactId: id,
                      title: f.title || (c ? `Meeting with ${c.name}` : ''),
                    }));
                  }}
                />
              </div>

              {/* Title */}
              <div>
                <label className="font-bold text-slate-700">Meeting Title</label>
                <input
                  type="text"
                  placeholder="e.g. SmartPatch Discussion with Dr. Smith"
                  value={newMeetingForm.title}
                  onChange={e => setNewMeetingForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 text-xs"
                />
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Meeting Date *</label>
                  <input
                    type="date"
                    value={newMeetingForm.meetingDate}
                    onChange={e => setNewMeetingForm(f => ({ ...f, meetingDate: e.target.value }))}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-bold text-slate-900 shadow-sm outline-none focus:border-indigo-600 text-xs"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700">Meeting Time</label>
                  <input
                    type="text"
                    placeholder="09:30 PM IST"
                    value={newMeetingForm.meetingTime}
                    onChange={e => setNewMeetingForm(f => ({ ...f, meetingTime: e.target.value }))}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 text-xs"
                  />
                </div>
              </div>

              {/* Zoom Link */}
              <div>
                <label className="font-bold text-slate-700">Meeting Link (Zoom / Google Meet)</label>
                <input
                  type="url"
                  placeholder="https://zoom.us/j/..."
                  value={newMeetingForm.zoomLink}
                  onChange={e => setNewMeetingForm(f => ({ ...f, zoomLink: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 text-xs"
                />
              </div>

              {/* Agenda / Details */}
              <div>
                <label className="font-bold text-slate-700">Agenda / Details</label>
                <textarea
                  rows={3}
                  placeholder="Discuss TB clinical trial deployment, TST integration..."
                  value={newMeetingForm.agenda}
                  onChange={e => setNewMeetingForm(f => ({ ...f, agenda: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setShowAddMeetingModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateMeeting}
                disabled={savingMeeting || !newMeetingForm.meetingDate}
                className="rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-40"
              >
                {savingMeeting ? 'Scheduling…' : 'Schedule Meeting'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-300 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-black text-slate-900">Add to CRM</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="my-4 grid grid-cols-4 gap-2">
              {(['lead', 'contact', 'organization', 'meeting'] as const).map(kind => (
                <button
                  key={kind}
                  onClick={() => {
                    if (kind === 'meeting') {
                      setShowAddModal(false);
                      setShowAddMeetingModal(true);
                      return;
                    }
                    setAddKind(kind);
                    setAddError(null);
                    setIsCustomDealName(false);
                    setAddForm({ stage: 'QUALIFICATION', probability: '10' });
                  }}
                  className={`rounded-lg border px-3 py-2 text-xs font-bold capitalize transition ${
                    addKind === kind
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {kind === 'lead' ? 'Deal / Lead' : kind === 'meeting' ? 'Meeting' : kind}
                </button>
              ))}
            </div>

            {/* Deal Form with user-specified fields */}
            {addKind === 'lead' && (
              <div className="space-y-3.5">
                {/* 1. Deal Name */}
                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700">Deal Name *</label>
                    {isCustomDealName && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomDealName(false);
                          const contact = contacts.find(c => c.id === addForm.contactId);
                          const p = contact ? contact.name : '';
                          const c = addForm.companyName || contact?.organisation || '';
                          setAddForm(f => ({ ...f, name: computeDealName(p, c) }));
                        }}
                        className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        <Sparkles className="w-3 h-3" /> Auto-generate (Person + Org)
                      </button>
                    )}
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. John Doe + HealthCorp or Project Alpha"
                    value={addForm.name || ''}
                    onChange={(e) => {
                      setIsCustomDealName(true);
                      setAddForm(f => ({ ...f, name: e.target.value }));
                    }}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                  />
                  <p className="mt-1 text-[10px] text-slate-400">
                    Defaults to Person Name + Org, or customize with any name.
                  </p>
                </div>

                {/* 2. Company Name */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Company Name</label>
                  <SearchableCompanySelect
                    organizations={allOrganizations}
                    value={addForm.companyName || ''}
                    onChange={(val, orgId) => handleCompanyChangeForDeal(val, orgId)}
                  />
                </div>

                {/* 3. Contact Name */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Contact Name</label>
                  <SearchableContactSelect
                    contacts={contacts}
                    selectedContactId={addForm.contactId}
                    onSelect={(id) => handleContactChangeForDeal(id)}
                  />
                </div>

                {/* 4. Stage */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Stage</label>
                  <select
                    value={addForm.stage || 'QUALIFICATION'}
                    onChange={(e) => setAddForm(f => ({ ...f, stage: e.target.value }))}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                  >
                    <option value="">Choose a stage</option>
                    <option value="QUALIFICATION">Qualification</option>
                    <option value="OUTREACH">Outreach</option>
                    <option value="NEEDS_ANALYSIS">Call Scheduled (Needs Analysis)</option>
                    <option value="FIRST_CALL">First Call</option>
                    <option value="OBJECTIONS_HANDLED">Objections Handled</option>
                    <option value="PROPOSAL">Proposal</option>
                    <option value="CLOSED_WON">Closed Won</option>
                    <option value="CLOSED_LOST">Closed Lost</option>
                  </select>
                </div>

                {/* 5. Amount & Closing Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-bold text-slate-700">Amount</label>
                    <div className="relative mt-1 flex items-center">
                      <span className="absolute left-3 font-bold text-slate-500 text-xs">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        placeholder="0"
                        value={addForm.amount || ''}
                        onChange={(e) => setAddForm(f => ({ ...f, amount: e.target.value }))}
                        className="w-full pl-7 pr-3 py-2 rounded-md border border-slate-300 bg-white font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-700">Closing Date</label>
                    <input
                      type="date"
                      value={addForm.closingDate || ''}
                      onChange={(e) => setAddForm(f => ({ ...f, closingDate: e.target.value }))}
                      className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                    />
                  </div>
                </div>

                {/* 6. Description */}
                <div>
                  <label className="text-xs font-bold text-slate-700">Description</label>
                  <textarea
                    rows={3}
                    placeholder="Enter notes, requirements, or deal background..."
                    value={addForm.description || ''}
                    onChange={(e) => setAddForm(f => ({ ...f, description: e.target.value }))}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                  />
                </div>
              </div>
            )}

            {/* Contact Form */}
            {addKind === 'contact' && (
              <div className="grid grid-cols-2 gap-3">
                <AddField label="Contact name *" value={addForm.name} onChange={value => setAddForm(form => ({ ...form, name: value }))} />
                <AddField label="Email *" type="email" value={addForm.email} onChange={value => setAddForm(form => ({ ...form, email: value }))} />
                <AddField label="Organization" value={addForm.organisation} onChange={value => setAddForm(form => ({ ...form, organisation: value }))} />
                <AddField label="Country" value={addForm.country} onChange={value => setAddForm(form => ({ ...form, country: value }))} />
              </div>
            )}

            {/* Organization Form */}
            {addKind === 'organization' && (
              <div className="grid grid-cols-2 gap-3">
                <AddField label="Organization name *" value={addForm.name} onChange={value => setAddForm(form => ({ ...form, name: value }))} />
                <AddField label="Type" value={addForm.type} onChange={value => setAddForm(form => ({ ...form, type: value }))} />
                <AddField label="Website" value={addForm.website} onChange={value => setAddForm(form => ({ ...form, website: value }))} />
                <AddField label="Country" value={addForm.country} onChange={value => setAddForm(form => ({ ...form, country: value }))} />
                <AddField label="Owner" value={addForm.owner} onChange={value => setAddForm(form => ({ ...form, owner: value }))} />
                <AddField label="Phone" value={addForm.phone} onChange={value => setAddForm(form => ({ ...form, phone: value }))} />
                <div className="col-span-2">
                  <AddField label="Notes" value={addForm.notes} onChange={value => setAddForm(form => ({ ...form, notes: value }))} />
                </div>
              </div>
            )}

            {addError && (
              <div className="mt-3 rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs font-bold text-red-700">
                {addError}
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={addLoading || (addKind === 'contact' && (!addForm.name?.trim() || !addForm.email?.trim()))}
                className="rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-40"
              >
                {addLoading ? 'Saving…' : `Add ${addKind === 'lead' ? 'Deal' : addKind}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Deal Detail / Edit Drawer */}
      {selectedDeal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end">
          <div className="w-full max-w-lg bg-white border-l border-slate-200 p-6 space-y-5 overflow-y-auto shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <KanbanSquare className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900">Deal Details</h3>
              </div>
              <button
                onClick={() => setSelectedDeal(null)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 flex-1 text-xs">
              {/* Deal Name */}
              <div>
                <label className="font-bold text-slate-700">Deal Name *</label>
                <input
                  type="text"
                  value={dealEditForm.name || ''}
                  onChange={(e) => setDealEditForm(f => ({ ...f, name: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                />
              </div>

              {/* Company Name */}
              <div>
                <label className="font-bold text-slate-700">Company Name</label>
                <SearchableCompanySelect
                  organizations={allOrganizations}
                  value={dealEditForm.companyName || ''}
                  onChange={(val, orgId) => {
                    setDealEditForm(f => ({
                      ...f,
                      companyName: val,
                      organizationId: orgId || f.organizationId,
                    }));
                  }}
                />
              </div>

              {/* Contact Name */}
              <div>
                <label className="font-bold text-slate-700">Contact Name</label>
                <SearchableContactSelect
                  contacts={contacts}
                  selectedContactId={dealEditForm.contactId}
                  onSelect={(id) => {
                    const c = contacts.find(item => item.id === id);
                    setDealEditForm(f => ({
                      ...f,
                      contactId: id,
                      companyName: f.companyName || c?.organisation || '',
                    }));
                  }}
                />
              </div>

              {/* Stage */}
              <div>
                <label className="font-bold text-slate-700">Stage</label>
                <select
                  value={dealEditForm.stage || 'QUALIFICATION'}
                  onChange={(e) => setDealEditForm(f => ({ ...f, stage: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                >
                  <option value="QUALIFICATION">Qualification</option>
                  <option value="OUTREACH">Outreach</option>
                  <option value="NEEDS_ANALYSIS">Call Scheduled (Needs Analysis)</option>
                  <option value="FIRST_CALL">First Call</option>
                  <option value="OBJECTIONS_HANDLED">Objections Handled</option>
                  <option value="PROPOSAL">Proposal</option>
                  <option value="CLOSED_WON">Closed Won</option>
                  <option value="CLOSED_LOST">Closed Lost</option>
                </select>
              </div>

              {/* Amount & Closing Date */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700">Amount</label>
                  <div className="relative mt-1 flex items-center">
                    <span className="absolute left-3 font-bold text-slate-500 text-xs">₹</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="0"
                      value={dealEditForm.amount || ''}
                      onChange={(e) => setDealEditForm(f => ({ ...f, amount: e.target.value }))}
                      className="w-full pl-7 pr-3 py-2 rounded-md border border-slate-300 bg-white font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-bold text-slate-700">Closing Date</label>
                  <input
                    type="date"
                    value={dealEditForm.closingDate || ''}
                    onChange={(e) => setDealEditForm(f => ({ ...f, closingDate: e.target.value }))}
                    className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="font-bold text-slate-700">Description</label>
                <textarea
                  rows={4}
                  value={dealEditForm.description || ''}
                  onChange={(e) => setDealEditForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full mt-1 rounded-md border border-slate-300 bg-white px-3 py-2 font-medium text-slate-900 shadow-sm outline-none focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 text-xs"
                />
              </div>

              {dealError && (
                <div className="rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs font-bold text-red-700">
                  {dealError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={() => handleDeleteDeal(selectedDeal.id)}
                disabled={dealSaving}
                className="flex items-center gap-1.5 text-rose-600 hover:text-rose-800 text-xs font-bold transition disabled:opacity-40"
              >
                <Trash2 className="w-4 h-4" /> Delete Deal
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDeal(null)}
                  className="rounded-md border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveDealEdit}
                  disabled={dealSaving || !dealEditForm.name?.trim()}
                  className="rounded-md bg-indigo-600 hover:bg-indigo-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition disabled:opacity-40"
                >
                  {dealSaving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-300 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-6 h-6 text-indigo-600" />
                <h3 className="text-lg font-black text-slate-900">CSV Contact Importer</h3>
              </div>
              <button
                onClick={() => setShowImportModal(false)}
                className="text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600 font-medium">
              Paste raw CSV text or pick one of the quick fixtures below.
            </p>

            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 font-bold uppercase">Presets:</span>
              <button
                onClick={() => loadSampleCSV(2)}
                className="px-3 py-1.5 text-xs rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 transition font-black"
              >
                2 Monitored Contacts (Saurabh & Saub)
              </button>
              <button
                onClick={() => loadSampleCSV(5)}
                className="px-3 py-1.5 text-xs rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition font-bold"
              >
                5 Sample
              </button>
              <button
                onClick={() => loadSampleCSV(100)}
                className="px-3 py-1.5 text-xs rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300 font-bold transition"
              >
                100 Contacts Bulk
              </button>
            </div>

            <textarea
              rows={8}
              value={csvInput}
              onChange={(e) => setCsvInput(e.target.value)}
              placeholder="Name,Email,Company,Country,Tags..."
              className="w-full p-3 font-mono text-xs rounded-xl bg-slate-50 border border-slate-300 text-slate-900 focus:outline-none focus:border-indigo-600"
            />

            {importResult && (
              <div className="p-4 rounded-xl border border-slate-300 bg-slate-50 space-y-2 text-xs">
                <div className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Import Complete (Batch: {importResult.batchId})
                </div>
                <div className="grid grid-cols-4 gap-2 text-center pt-1 font-bold">
                  <div className="bg-white border border-slate-300 p-2 rounded-lg shadow-sm">
                    <div className="text-slate-500 text-[10px]">Total Parsed</div>
                    <div className="text-base text-slate-900 font-black">{importResult.totalRows}</div>
                  </div>
                  <div className="bg-emerald-50 border border-emerald-300 p-2 rounded-lg shadow-sm">
                    <div className="text-emerald-800 text-[10px]">Imported</div>
                    <div className="text-base text-emerald-800 font-black">{importResult.importedCount}</div>
                  </div>
                  <div className="bg-amber-50 border border-amber-300 p-2 rounded-lg shadow-sm">
                    <div className="text-amber-800 text-[10px]">Duplicates</div>
                    <div className="text-base text-amber-800 font-black">{importResult.duplicateCount}</div>
                  </div>
                  <div className="bg-rose-50 border border-rose-300 p-2 rounded-lg shadow-sm">
                    <div className="text-rose-800 text-[10px]">Suppressed</div>
                    <div className="text-base text-rose-800 font-black">{importResult.suppressedCount}</div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowImportModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-700 hover:text-slate-900"
              >
                Close
              </button>
              <button
                onClick={handleImport}
                disabled={importLoading || !csvInput.trim()}
                className="px-5 py-2.5 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white transition disabled:opacity-50 shadow-md"
              >
                {importLoading ? 'Processing...' : 'Start Import'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contact & Relationship Detail Drawer */}
      {selectedContactId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex justify-end font-sans" style={{ fontFamily: 'Verdana, Geneva, Tahoma, sans-serif' }}>
          <div className="w-full max-w-xl bg-white border-l border-slate-300 p-6 space-y-4 overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-black text-slate-900 tracking-tight">Relationship & Deal Workspace</h3>
              </div>
              <button
                onClick={() => {
                  setSelectedContactId(null);
                  setSelectedProfile(null);
                }}
                className="text-slate-400 hover:text-slate-900 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {profileLoading || !selectedProfile ? (
              <div className="py-16 text-center text-xs text-slate-700 font-bold">Loading profile...</div>
            ) : (
              <div className="space-y-4 text-xs">
                {/* 1. Compact Deal Box */}
                <div className="border border-slate-300 bg-white p-4 space-y-3 shadow-xs">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">Commercial Deal & Lead</div>
                      <div className="text-base font-bold text-slate-900 mt-0.5">{selectedProfile.contact.name}</div>
                      <div className="text-slate-600 font-mono text-[11px]">{selectedProfile.contact.emailNormalized}</div>
                    </div>
                    <div>
                      <span className="px-2.5 py-1 text-[11px] font-bold bg-indigo-50 text-indigo-900 border border-indigo-200">
                        Stage: {pipelineStages.find(s => s.key === (contactDealForm.stage || selectedProfile.relationship?.stage) || s.altKeys?.includes(contactDealForm.stage || selectedProfile.relationship?.stage))?.label || contactDealForm.stage || selectedProfile.relationship?.stage || 'Call Scheduled (Needs Analysis)'}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 text-xs">
                    {/* Deal Name */}
                    <div className="col-span-2">
                      <label className="font-bold text-slate-700 text-[11px]">Deal Name *</label>
                      <input
                        type="text"
                        value={contactDealForm.name || ''}
                        onChange={(e) => setContactDealForm(f => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. Ani Herna Sari + Rekat Peduli Indonesia Foundation"
                        className="w-full mt-0.5 border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                      />
                    </div>

                    {/* Company Name */}
                    <div>
                      <label className="font-bold text-slate-700 text-[11px]">Company Name</label>
                      <SearchableCompanySelect
                        organizations={allOrganizations}
                        value={contactDealForm.companyName || ''}
                        onChange={(val, orgId) => {
                          setContactDealForm(f => {
                            const pName = selectedProfile?.contact?.name || '';
                            const prevComputed = computeDealName(pName, f.companyName || '');
                            const shouldUpdateName = !f.name || f.name === prevComputed;
                            return {
                              ...f,
                              companyName: val,
                              name: shouldUpdateName ? computeDealName(pName, val) : f.name,
                              organizationId: orgId || f.organizationId,
                            };
                          });
                        }}
                      />
                    </div>

                    {/* Stage */}
                    <div>
                      <label className="font-bold text-slate-700 text-[11px]">Stage</label>
                      <select
                        value={contactDealForm.stage || 'NEEDS_ANALYSIS'}
                        onChange={(e) => setContactDealForm(f => ({ ...f, stage: e.target.value }))}
                        className="w-full mt-0.5 border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                      >
                        <option value="QUALIFICATION">Qualification</option>
                        <option value="OUTREACH">Outreach</option>
                        <option value="NEEDS_ANALYSIS">Call Scheduled (Needs Analysis)</option>
                        <option value="FIRST_CALL">First Call</option>
                        <option value="OBJECTIONS_HANDLED">Objections Handled</option>
                        <option value="PROPOSAL">Proposal</option>
                        <option value="CLOSED_WON">Closed Won</option>
                        <option value="CLOSED_LOST">Closed Lost</option>
                      </select>
                    </div>

                    {/* Amount */}
                    <div>
                      <label className="font-bold text-slate-700 text-[11px]">Amount</label>
                      <div className="relative mt-0.5 flex items-center">
                        <span className="absolute left-2 font-bold text-slate-500 text-xs">₹</span>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          placeholder="0"
                          value={contactDealForm.amount || ''}
                          onChange={(e) => setContactDealForm(f => ({ ...f, amount: e.target.value }))}
                          className="w-full pl-5 pr-2.5 py-1.5 border border-slate-300 bg-white font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>

                    {/* Closing Date */}
                    <div>
                      <label className="font-bold text-slate-700 text-[11px]">Closing Date</label>
                      <input
                        type="date"
                        value={contactDealForm.closingDate || ''}
                        onChange={(e) => setContactDealForm(f => ({ ...f, closingDate: e.target.value }))}
                        className="w-full mt-0.5 border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                      />
                    </div>

                    {/* Description */}
                    <div className="col-span-2">
                      <label className="font-bold text-slate-700 text-[11px]">Description</label>
                      <textarea
                        rows={2}
                        placeholder="Deal notes or requirements..."
                        value={contactDealForm.description || ''}
                        onChange={(e) => setContactDealForm(f => ({ ...f, description: e.target.value }))}
                        className="w-full mt-0.5 border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                      />
                    </div>

                    {/* Searchable Multi-Country Select */}
                    <div className="col-span-2">
                      <div className="flex items-center justify-between mb-0.5">
                        <label className="font-bold text-slate-700 text-[11px]">Country</label>
                        {selectedProfile.contact.country && (
                          <span className="text-[10px] text-slate-500">
                            {selectedProfile.contact.country.split(',').map((c: string) => countryName(c.trim())).join(', ')}
                          </span>
                        )}
                      </div>
                      <SearchableCountryMultiSelect
                        selectedCountries={
                          selectedProfile.contact.country
                            ? selectedProfile.contact.country.split(',').map((c: string) => c.trim()).filter(Boolean)
                            : []
                        }
                        onChange={(countries) => {
                          if (selectedProfile.contact?.id) {
                            handleUpdateContactCountries(selectedProfile.contact.id, countries);
                          }
                        }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end pt-2 border-t border-slate-200">
                    <div className="flex items-center gap-2">
                      {contactDealSuccess && (
                        <span className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Saved!
                        </span>
                      )}
                      {contactDealForm.id && (
                        <button
                          type="button"
                          onClick={() => handleDeleteDeal(contactDealForm.id)}
                          disabled={contactDealSaving || dealSaving}
                          className="flex items-center gap-1 text-rose-600 hover:text-rose-800 text-xs font-bold px-2 py-1 transition disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete Deal
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSaveContactDeal}
                        disabled={contactDealSaving || !contactDealForm.name?.trim()}
                        className="bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition disabled:opacity-40"
                      >
                        {contactDealSaving ? 'Saving…' : contactDealForm.id ? 'Save Deal' : 'Create Deal'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Relationship State */}
                <div className="border border-slate-300 bg-white p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                    <span className="font-bold text-slate-900 text-xs uppercase tracking-wide">Relationship Context</span>
                    <span className="text-[10px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-2 py-0.5">
                      {(Array.isArray(selectedProfile.relationship?.factsJson) ? selectedProfile.relationship.factsJson.length : 0)} entries
                    </span>
                  </div>

                  {/* 1. Add Progress Note Form & Progress Log (comes FIRST above memory summary) */}
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      Log Progress with Dates
                    </div>

                    {/* Add Progress Note Form */}
                    <div className="border border-slate-200 bg-slate-50/70 p-2.5 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <div className="col-span-1">
                          <input
                            type="date"
                            value={progressDate}
                            onChange={(e) => setProgressDate(e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 bg-white text-slate-900 font-bold text-xs outline-none focus:border-indigo-600"
                          />
                        </div>
                        <div className="col-span-2">
                          <input
                            type="text"
                            placeholder="Type note (e.g. requested for X y Z)..."
                            value={progressText}
                            onChange={(e) => setProgressText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddProgress();
                              }
                            }}
                            className="w-full px-2.5 py-1 border border-slate-300 bg-white text-slate-900 font-medium text-xs outline-none focus:border-indigo-600"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleAddProgress}
                          disabled={progressSaving || !progressText.trim()}
                          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3 py-1 text-xs font-bold shadow-xs flex items-center gap-1 transition"
                        >
                          <Plus className="w-3 h-3" />
                          {progressSaving ? 'Saving…' : 'Add Note'}
                        </button>
                      </div>
                    </div>

                    {/* Progress Notes List (inline date and note text) */}
                    {Array.isArray(selectedProfile.relationship?.factsJson) && selectedProfile.relationship.factsJson.length > 0 ? (
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {selectedProfile.relationship.factsJson.map((f: string, idx: number) => {
                          const match = f.match(/^\[(.*?)\]\s*(.*)$/) || f.match(/^(\d{4}-\d{2}-\d{2})\s*[-—:]\s*(.*)$/);
                          const datePart = match ? match[1] : null;
                          const textPart = match ? match[2] : f;

                          return (
                            <div
                              key={idx}
                              className="group p-2 border border-slate-200 bg-white text-xs flex items-center justify-between gap-2 hover:border-indigo-300 transition"
                            >
                              <div className="flex-1 leading-normal flex items-baseline gap-2">
                                {datePart ? (
                                  <span className="font-mono text-[10px] font-bold text-indigo-900 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 shrink-0">
                                    {datePart}
                                  </span>
                                ) : (
                                  <span className="inline-block w-1 h-1 rounded-full bg-indigo-500 shrink-0"></span>
                                )}
                                <span className="text-slate-900 font-medium">{textPart}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteProgress(idx)}
                                title="Remove entry"
                                className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 transition-opacity p-0.5 shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 italic bg-slate-50 border border-slate-200 p-2 text-center">
                        No progress notes recorded yet.
                      </div>
                    )}
                  </div>

                  {/* 2. Memory Summary & Verified Facts (comes BELOW progress log in single clean box) */}
                  <div className="border border-slate-200 bg-slate-50 p-3 text-xs space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                      Memory Summary
                    </div>
                    <div className="text-slate-800 font-normal leading-relaxed">
                      {selectedProfile.relationship?.summary || 'No conversations recorded yet.'}
                    </div>

                    {/* Single unified section for context bullets if present */}
                    {Array.isArray(selectedProfile.relationship?.factsJson) && selectedProfile.relationship.factsJson.some((f: string) => !f.match(/^\[(.*?)\]/) && !f.match(/^(\d{4}-\d{2}-\d{2})/)) && (
                      <div className="pt-2 border-t border-slate-200 mt-2 space-y-1">
                        <div className="text-[10px] text-slate-600 font-bold uppercase tracking-wider">
                          Context Details:
                        </div>
                        <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                          {selectedProfile.relationship.factsJson
                            .filter((f: string) => !f.match(/^\[(.*?)\]/) && !f.match(/^(\d{4}-\d{2}-\d{2})/))
                            .map((bullet: string, bIdx: number) => (
                              <li key={bIdx} className="font-normal text-xs leading-normal">
                                {bullet}
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Next Call Scheduling Box */}
                <div className="border border-slate-300 bg-white p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-200">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-indigo-600" />
                      Next Call
                    </div>
                    <span className="text-[10px] font-bold text-slate-500">Date, Time (IST), Zoom Link</span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="font-bold text-slate-700 text-[11px]">Date</label>
                        <input
                          type="date"
                          value={nextCallDate}
                          onChange={(e) => setNextCallDate(e.target.value)}
                          className="w-full mt-0.5 border border-slate-300 bg-white px-2 py-1 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-700 text-[11px]">Time (IST)</label>
                        <input
                          type="text"
                          placeholder="e.g. 09:30 PM IST"
                          value={nextCallTime}
                          onChange={(e) => setNextCallTime(e.target.value)}
                          className="w-full mt-0.5 border border-slate-300 bg-white px-2 py-1 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-700 text-[11px]">Zoom Link</label>
                      <input
                        type="url"
                        placeholder="https://zoom.us/j/..."
                        value={nextCallZoom}
                        onChange={(e) => setNextCallZoom(e.target.value)}
                        className="w-full mt-0.5 border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-900 text-xs outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleAddNextCall}
                        disabled={nextCallSaving}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold shadow-xs flex items-center gap-1 transition"
                      >
                        <Plus className="w-3 h-3" />
                        {nextCallSaving ? 'Scheduling…' : 'Schedule Next Call'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Event Log & Audit Trail (Collapsible, collapsed by default) */}
                <div className="border border-slate-300 bg-white overflow-hidden shadow-xs">
                  <button
                    type="button"
                    onClick={() => setShowEventLog(!showEventLog)}
                    className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">Event Log & Audit Trail</span>
                      <span className="text-[10px] font-bold text-slate-600 bg-slate-100 border border-slate-200 px-1.5 py-0.5">
                        {selectedProfile.events?.length || 0} events
                      </span>
                    </div>
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-600 transition-transform ${showEventLog ? 'rotate-180' : ''}`} />
                  </button>
                  {showEventLog && (
                    <div className="p-3 border-t border-slate-200 space-y-1.5 max-h-48 overflow-y-auto bg-slate-50">
                      {selectedProfile.events?.length === 0 ? (
                        <div className="text-slate-500 text-center py-2 font-medium">No logged events yet.</div>
                      ) : (
                        selectedProfile.events.map((evt: any) => (
                          <div
                            key={evt.id}
                            className="p-2 border border-slate-200 bg-white text-xs flex items-center justify-between shadow-xs font-medium"
                          >
                            <div className="truncate pr-2">
                              <span className="font-bold text-indigo-700">{evt.eventType}</span>
                              <span className="text-slate-600 ml-2">
                                {JSON.stringify(evt.payloadJson)}
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-400 shrink-0 font-mono">
                              {evt.createdAt ? new Date(evt.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
