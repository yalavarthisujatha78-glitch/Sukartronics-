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
  { id: 'all', label: 'All Models' },
  { id: 'MCU', label: 'MCU' },
  { id: 'Digital Logic', label: 'Digital Logic' },
  { id: 'Analog/Mixed', label: 'Analog/Mixed' },
];

function getCapabilityBadgeClass(cap: SimulationCapability): string {
  switch (cap) {
    case 'MCU':
      return 'bg-amber-500/14 text-amber-800 dark:text-amber-300 border-amber-500/35';
    case 'Digital Logic':
      return 'bg-teal-500/14 text-teal-800 dark:text-teal-300 border-teal-500/35';
    default:
      return 'bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-500/30';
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

  // Reset pagination & scroll position whenever filters change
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
      className="flex flex-col h-full bg-[#FAF9F6] dark:bg-[#10141B] border-r border-zinc-200 dark:border-[#222936] select-none"
    >
      {/* Top Section Header & Search Bar */}
      <div className="p-3.5 border-b border-zinc-200 dark:border-[#222936] space-y-2.5 shrink-0">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Components &amp; ICs
          </h2>
          <span className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 tabular-nums">
            {filteredItems.length} / {PARAMETRIC_CATALOG.length}
          </span>
        </div>

        {/* Instant Part-Number & Parametric Search */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-zinc-400 dark:text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Part # or value (NE555, 74HC595, ATmega328P, IRLZ44N...)"
            aria-label="Search electronic components and ICs by part number or value"
            className="w-full pl-9 pr-8 py-2 text-xs rounded-lg bg-white dark:bg-[#0A0D12] border border-zinc-300/90 dark:border-[#283142] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-amber-500/40 focus:border-amber-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter Buttons (Single-line sideways slide) */}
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
                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-zinc-950 font-semibold'
                    : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200/70 dark:hover:bg-[#1B222E] hover:text-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Simulation Capability Filter Strip (Single-line sideways slide) */}
        <div className="flex flex-nowrap items-center gap-1 pt-1.5 pb-0.5 border-t border-zinc-200/80 dark:border-[#1E2534] h-scroll-bar">
          {CAPABILITY_FILTERS.map((cap) => {
            const active = selectedCapability === cap.id;
            return (
              <button
                key={cap.id}
                type="button"
                onClick={() => setSelectedCapability(cap.id)}
                className={`px-2 py-0.5 text-[10px] font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                  active
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-zinc-50 dark:text-zinc-950 border-zinc-900 dark:border-zinc-100 font-semibold'
                    : 'border-zinc-200 dark:border-[#242D3E] text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
                }`}
              >
                {cap.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Parametric Component & IC Catalog */}
      <div
        ref={listRef}
        onScroll={handleListScroll}
        className="flex-1 overflow-y-auto p-3 space-y-2"
      >
        {filteredItems.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-2">
            <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              No parts matched &ldquo;{searchQuery}&rdquo;
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Try NE555, 74HC595, ATmega328P, IRLZ44N, IRLB8721, Resistor, Breadboard, or ESP32.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onCategoryChange('all');
                setSelectedCapability('all');
              }}
              className="mt-2 px-3 py-1.5 text-xs font-medium rounded-md bg-zinc-200 dark:bg-[#1C2330] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-300 dark:hover:bg-[#262F40] transition-colors cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            {visibleItems.map(({ comp, capability, parametricHint }) => {
              const maxW = 72;
              const maxH = 46;
              const scale = Math.min(maxW / comp.width, maxH / comp.height, 1);

              return (
                <div
                  key={comp.type}
                  draggable
                  onDragStart={(e) => handleDragStart(e, comp)}
                  onDoubleClick={() => onQuickAdd(comp.type)}
                  title="Drag onto workspace or click + to place"
                  className="group flex items-center gap-2.5 p-2 rounded-lg border border-zinc-200/90 dark:border-[#202735] bg-white dark:bg-[#141922] hover:border-amber-500/60 dark:hover:border-amber-500/60 hover:bg-amber-50/30 dark:hover:bg-[#19202C] cursor-grab active:cursor-grabbing transition-colors"
                >
                  {/* Live Hardware Preview Bay */}
                  <div className="w-[78px] h-[52px] shrink-0 rounded-md bg-zinc-100 dark:bg-[#0B0E14] border border-zinc-200/70 dark:border-[#1D2432] flex items-center justify-center overflow-hidden">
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

                  {/* Part Identity, Capability Badge & Parametric Hint */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1">
                      <GripVertical className="w-3 h-3 text-zinc-400 shrink-0 opacity-50 group-hover:opacity-100 group-hover:text-amber-500" />
                      <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                        {comp.name}
                      </h3>
                    </div>

                    {parametricHint ? (
                      <p className="inline-flex items-center gap-1 text-[10px] font-medium text-teal-700 dark:text-teal-300 mt-0.5 truncate">
                        <SlidersHorizontal className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">{parametricHint}</span>
                      </p>
                    ) : (
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                        {comp.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-mono text-zinc-500 dark:text-zinc-400">
                      <span
                        className={`px-1.5 py-0.25 rounded border text-[9px] font-semibold leading-tight ${getCapabilityBadgeClass(
                          capability
                        )}`}
                      >
                        {capability}
                      </span>
                      <span className="text-amber-700 dark:text-amber-400/90 truncate max-w-[92px]">
                        {comp.partNumber || comp.shortName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{comp.pins.length}P</span>
                    </div>
                  </div>

                  {/* Quick Add Action */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onQuickAdd(comp.type);
                    }}
                    aria-label={`Add ${comp.name} to workspace`}
                    className="p-1.5 rounded-md text-zinc-500 dark:text-zinc-400 hover:bg-amber-500 hover:text-zinc-950 transition-colors shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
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
                className="w-full py-2 px-3 rounded-lg text-xs font-medium bg-zinc-200/75 dark:bg-[#19202C] hover:bg-zinc-300/80 dark:hover:bg-[#232C3C] text-zinc-800 dark:text-zinc-200 transition-colors cursor-pointer"
              >
                Show {Math.min(PAGE_SIZE, remainingCount)} more ({remainingCount} remaining)
              </button>
            )}
          </>
        )}
      </div>

      {/* Footer Hint */}
      <div className="px-3.5 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] border-t border-zinc-200 dark:border-[#222936] text-[11px] text-zinc-500 dark:text-zinc-400 shrink-0">
        Passives are parametric—drop one and pick E12 values, wattage, or LED color in the inspector.
      </div>
    </aside>
  );
};

