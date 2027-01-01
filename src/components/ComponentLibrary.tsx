import React, { useEffect, useMemo, useRef, useState } from 'react';
import { GripVertical, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/componentsCatalog';
import { ComponentCategory, ComponentDefinition } from '../types/circuit';
import {
  PARAMETRIC_CATALOG,
  searchParametricCatalog,
  SimulationCapability,
} from '../utils/parametricCatalog';
import { ComponentSvg } from './ComponentSvg';

interface ComponentLibraryProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: 'all' | ComponentCategory;
  onCategoryChange: (cat: 'all' | ComponentCategory) => void;
  onQuickAdd: (type: string) => void;
}

const PAGE_SIZE = 60;

const CAPABILITY_FILTERS: { id: 'all' | SimulationCapability; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'MCU', label: 'MCU' },
  { id: 'Digital Logic', label: 'Logic' },
  { id: 'Analog/Mixed', label: 'Analog' },
];

function getCapabilityBadgeClass(cap: SimulationCapability): string {
  switch (cap) {
    case 'MCU':
      return 'bg-[#E9AA4B]/12 text-[#B86B11] dark:text-[#E9AA4B] border-[#E9AA4B]/30';
    case 'Digital Logic':
      return 'bg-[#14C99A]/12 text-[#0A8A68] dark:text-[#14C99A] border-[#14C99A]/30';
    default:
      return 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25';
  }
}

export const ComponentLibrary: React.FC<ComponentLibraryProps> = ({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  onQuickAdd,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedCapability, setSelectedCapability] = useState<'all' | SimulationCapability>('all');

  const filteredItems = useMemo(
    () =>
      searchParametricCatalog({
        query: searchQuery,
        category: selectedCategory,
        capability: selectedCapability,
      }),
    [searchQuery, selectedCategory, selectedCapability]
  );

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [searchQuery, selectedCategory, selectedCapability]);

  const visibleItems = useMemo(
    () => filteredItems.slice(0, visibleCount),
    [filteredItems, visibleCount]
  );
  const remainingCount = Math.max(0, filteredItems.length - visibleItems.length);

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (remainingCount <= 0) return;
    const el = e.currentTarget;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 280) {
      setVisibleCount((prev) => Math.min(filteredItems.length, prev + PAGE_SIZE));
    }
  };

  const handleDragStart = (e: React.DragEvent, comp: ComponentDefinition) => {
    e.dataTransfer.setData('application/sukartronics-component', comp.type);
    e.dataTransfer.effectAllowed = 'copy';
  };

  return (
    <aside
      aria-label="Electronic Components and ICs Library"
      className="flex flex-col h-full bg-[var(--sk-surface)] border-r border-[var(--sk-border)] select-none"
    >
      {/* Header & Search */}
      <div className="p-3.5 border-b border-[var(--sk-border)] space-y-2.5 shrink-0">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-[13.5px] font-bold tracking-[-0.01em] text-[var(--sk-ink)]">
            Components &amp; ICs
          </h2>
          <span className="text-[10.5px] font-mono text-[var(--sk-ink-subtle)] tabular-nums">
            {filteredItems.length} / {PARAMETRIC_CATALOG.length}
          </span>
        </div>

        <div className="relative">
          <Search
            className="w-3.5 h-3.5 text-[var(--sk-ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="NE555, 74HC595, IRLZ44N..."
            aria-label="Search electronic components and ICs by part number or value"
            className="w-full pl-8.5 pr-8 py-2 text-xs rounded-xl bg-[var(--sk-surface-inset)] border border-[var(--sk-border)] text-[var(--sk-ink)] placeholder:text-[var(--sk-ink-subtle)] focus:outline-none focus:border-[#E9AA4B]/65 focus:bg-[var(--sk-surface)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--sk-ink-subtle)] hover:text-[var(--sk-ink)] transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Pills */}
        <div
          className="flex flex-nowrap items-center gap-1 pt-0.5 pb-1 h-scroll-bar"
          role="tablist"
          aria-label="Component categories"
        >
          {CATEGORY_LABELS.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onCategoryChange(cat.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E9AA4B] text-[#0B0D12] font-semibold'
                    : 'text-[var(--sk-ink-muted)] hover:bg-[var(--sk-surface-inset)] hover:text-[var(--sk-ink)]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Capability Filter */}
        <div className="flex flex-nowrap items-center gap-1 pt-1.5 border-t border-[var(--sk-border)] h-scroll-bar">
          {CAPABILITY_FILTERS.map((cap) => {
            const active = selectedCapability === cap.id;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setSelectedCapability(cap.id)}
                className={`px-2 py-0.5 text-[10px] font-mono rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-[var(--sk-ink)] text-[var(--sk-bg)] border-[var(--sk-ink)] font-semibold'
                    : 'border-[var(--sk-border)] text-[var(--sk-ink-subtle)] hover:text-[var(--sk-ink)]'
                }`}
              >
                {cap.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Catalog */}
      <div
        ref={listRef}
        onScroll={handleListScroll}
        className="flex-1 overflow-y-auto p-2.5 space-y-1.5"
      >
        {filteredItems.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <p className="text-xs font-semibold text-[var(--sk-ink)]">
              No parts matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-[11px] text-[var(--sk-ink-subtle)]">
              Try NE555, 74HC595, ATmega328P, IRLZ44N, Resistor, or ESP32.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
                setSelectedCapability('all');
              }}
              className="sk-btn-ghost mt-2 px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {visibleItems.map(({ comp, capability, parametricHint }) => {
              const maxW = 70;
              const maxH = 44;
              const scale = Math.min(maxW / comp.width, maxH / comp.height, 1);

              return (
                <div
                  key={comp.type}
                  draggable
                  onDragStart={(e) => handleDragStart(e, comp)}
                  onDoubleClick={() => onQuickAdd(comp.type)}
                  title="Drag onto workspace or click + to place"
                  className="group flex items-center gap-2.5 p-2 rounded-xl border border-[var(--sk-border)] bg-[var(--sk-surface-muted)]/55 hover:bg-[var(--sk-surface-muted)] hover:border-[#E9AA4B]/50 cursor-grab active:cursor-grabbing transition-all"
                >
                  {/* Preview Bay */}
                  <div className="w-[74px] h-[50px] shrink-0 rounded-lg bg-[var(--sk-surface-inset)] border border-[var(--sk-border)] flex items-center justify-center overflow-hidden">
                    <div
                      style={{
                        width: comp.width,
                        height: comp.height,
                        transform: `scale(${scale})`,
                        transformOrigin: 'center center',
                      }}
                      className="pointer-events-none flex items-center justify-center shrink-0"
                    >
                      <ComponentSvg type={comp.type} props={comp.defaultProps} />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <GripVertical className="w-3 h-3 text-[var(--sk-ink-subtle)] shrink-0 opacity-45 group-hover:opacity-100 group-hover:text-[#E9AA4B] transition-opacity" />
                      <h3 className="text-xs font-semibold text-[var(--sk-ink)] truncate">
                        {comp.name}
                      </h3>
                    </div>

                    {parametricHint ? (
                      <p className="inline-flex items-center gap-1 text-[10px] font-medium text-[#0A8A68] dark:text-[#14C99A] mt-0.5 truncate">
                        <SlidersHorizontal className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{parametricHint}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-[var(--sk-ink-subtle)] line-clamp-1 mt-0.5">
                        {comp.description}
                      </p>
                    )}

                    <div className="flex flex-nowrap items-center gap-1.5 mt-1 text-[9.5px] font-mono text-[var(--sk-ink-subtle)] overflow-hidden">
                      <span
                        className={`px-1.5 py-0.5 rounded border font-semibold leading-none shrink-0 ${getCapabilityBadgeClass(
                          capability
                        )}`}
                      >
                        {capability === 'Digital Logic' ? 'Logic' : capability === 'Analog/Mixed' ? 'Analog' : capability}
                      </span>
                      <span className="text-[#B86B11] dark:text-[#E9AA4B] truncate min-w-0">
                        {comp.partNumber || comp.shortName}
                      </span>
                      <span aria-hidden="true" className="shrink-0 opacity-50">·</span>
                      <span className="shrink-0 tabular-nums">{comp.pins.length}P</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAdd(comp.type);
                    }}
                    aria-label={`Add ${comp.name} to workspace`}
                    className="p-1.5 rounded-lg text-[var(--sk-ink-subtle)] hover:bg-[#E9AA4B] hover:text-[#0B0D12] transition-colors shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}

            {remainingCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(filteredItems.length, prev + PAGE_SIZE))
                }
                className="sk-btn-ghost w-full py-2 px-3 rounded-xl text-xs font-medium cursor-pointer"
              >
                Show {Math.min(PAGE_SIZE, remainingCount)} more ({remainingCount} left)
              </button>
            )}
          </>
        )}
      </div>

      <div className="px-3.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-[var(--sk-border)] text-[10.5px] text-[var(--sk-ink-subtle)] shrink-0">
        Drag onto canvas or click <span className="font-mono text-[var(--sk-ink-muted)]">+</span> to place. Edit values in inspector.
      </div>
    </aside>
  );
};
