// src/components/Products/ProductFilters.jsx

import React, { useState, useCallback, memo, useEffect, useMemo } from "react";
import { ChevronDown, ChevronUp, Filter, X, Star, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
// FIX: Import ReactSlider from a CDN to resolve the build error
import ReactSlider from "https://cdn.skypack.dev/react-slider";

/**
 * ProductFilters - Monochromatic / Ralph Lauren Style (Sidebar Overlay)
 * - Uses site's established monochrome variables for light/dark mode.
 * - **FORCES monochromatic (Black/White/Grey) styling for the entire component.**
 * - Filters are hidden by default (desktop) and toggleable via a button.
 * - Mobile uses a slide-over overlay from the right.
 */

const VISUAL_MAX_PRICE = 50000;
const PRICE_STEP = 100;

// --- CRITICAL: MONOCHROME THEME TO OVERRIDE GOLD ACCENT ---
const CSS = `
.lh-filters-root, .lh-filters-root * { 
  box-sizing: border-box !important; 
  font-family: Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif !important; 
  /* Inject base monochrome variables, directly referencing global ones */
  --lh-bg: var(--bg);
  --lh-surface: var(--surface);
  --lh-card: var(--card);
  --lh-border: var(--border);
  --lh-text: var(--text);
  --lh-muted: var(--muted);
  
  /* Force ACTION colors to be monochromatic */
  --lh-action: 0,0,0; /* Black */
  --lh-action-text: 255,255,255; /* White */
}

.dark .lh-filters-root {
  --lh-action: 255,255,255; /* White */
  --lh-action-text: 0,0,0; /* Black */
}

/* --- Base Card/Container --- */
.lh-filters-root .lh-card, .lh-filters-root .lh-mobile-panel {
  background: rgb(var(--lh-card)) !important;
  color: rgb(var(--lh-text)) !important;
  border-radius: 0px !important;
  padding: 24px !important; 
  border: none !important;
  box-shadow: none !important;
}

/* --- Section Toggles (Minimalist Underline) --- */
.lh-filters-root .lh-section { 
  border-bottom: 1px solid rgb(var(--lh-border)) !important; 
  padding-bottom: 16px !important; 
  margin-bottom: 16px !important; 
}
.lh-filters-root .lh-toggle { 
  width: 100% !important; 
  display:flex !important; 
  justify-content:space-between !important; 
  align-items:center !important; 
  background:transparent !important; 
  border: none !important; 
  padding: 8px 0 !important; 
  cursor:pointer !important; 
  font-family: Inter, sans-serif !important;
  font-size: 14px !important; 
  font-weight: 600 !important; 
  color: rgb(var(--lh-text)) !important; 
  text-transform: uppercase !important; 
  letter-spacing: 0.05em;
}

/* Muted text */
.lh-filters-root .lh-muted { 
  color: rgb(var(--lh-muted)) !important; 
  font-size: 12px !important; 
  text-transform: uppercase;
  font-weight: 500;
  letter-spacing: 0.05em;
  margin-top: 10px;
}

/* --- Chips & Buttons (Border-Only Style) --- */
.lh-filters-root .lh-list { 
  display:flex !important; 
  flex-wrap:wrap !important; 
  gap:8px !important; 
  margin-top:8px !important; 
}

.lh-filters-root .lh-chip {
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  padding: 8px 12px !important;
  border-radius: 4px !important; 
  border: 1px solid rgb(var(--lh-border)) !important;
  background: rgb(var(--lh-surface)) !important;
  cursor: pointer !important;
  transition: all .15s ease !important;
  font-size: 13px !important;
  color: rgb(var(--lh-text)) !important;
  font-weight: 500;
  min-width: 40px;
}
.lh-filters-root .lh-chip:hover { 
  border-color: rgb(var(--lh-action)) !important;
}
.lh-filters-root .lh-chip.active { 
  background: rgb(var(--lh-action)) !important; 
  color: rgb(var(--lh-action-text)) !important; 
  border-color: rgb(var(--lh-action)) !important; 
  box-shadow: none !important; 
  font-weight: 600;
}

/* --- Radio/Checkbox Checkmark Style (Monochromatic) --- */
.lh-filters-root input[type="radio"],
.lh-filters-root input[type="checkbox"] {
  -webkit-appearance: none;
  -moz-appearance: none;
  appearance: none;
  width: 16px;
  height: 16px;
  border: 1px solid rgb(var(--lh-muted));
  border-radius: 50%; /* For radio */
  transition: all 0.15s ease;
  flex-shrink: 0;
  position: relative;
  cursor: pointer;
  background: rgb(var(--lh-surface));
}
.lh-filters-root input[type="checkbox"] {
  border-radius: 4px; /* For checkbox */
}
.lh-filters-root input[type="radio"]:checked,
.lh-filters-root input[type="checkbox"]:checked {
  background-color: rgb(var(--lh-action)) !important;
  border-color: rgb(var(--lh-action)) !important;
}
.lh-filters-root input[type="radio"]:checked::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 4px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: rgb(var(--lh-action-text)) !important;
}
.lh-filters-root input[type="checkbox"]:checked::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 2px;
  width: 4px;
  height: 8px;
  border: solid rgb(var(--lh-action-text));
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

/* --- Color Swatches --- */
.lh-filters-root .lh-swatch { 
  width: 30px !important; 
  height: 30px !important; 
  border-radius: 50% !important; 
  border: 1px solid rgb(var(--lh-border)) !important; 
  cursor:pointer !important; 
  display:inline-block !important;
  box-shadow: 0 0 0 2px transparent;
  transition: all .15s ease;
}
.lh-filters-root .lh-swatch:hover {
  transform: scale(1.05);
  box-shadow: 0 0 0 2px rgba(var(--lh-action), 0.2);
}
.lh-filters-root .lh-swatch.selected { 
  box-shadow: 0 0 0 2px rgb(var(--lh-action)) !important; 
  transform: scale(1.05);
  border-color: rgb(var(--lh-action)) !important;
}

/* --- Price Inputs and Slider --- */
.lh-filters-root .lh-price-row { 
  display:flex !important; 
  gap:10px !important; 
  margin-top:10px !important; 
}
.lh-filters-root .lh-price-input { flex:1 !important; }
.lh-filters-root input.lh-input { 
  width:100% !important; 
  padding: 8px 10px !important; 
  border-radius: 4px !important; 
  border: 1px solid rgb(var(--lh-border)) !important; 
  background: rgb(var(--lh-surface)) !important; 
  color: rgb(var(--lh-text)) !important; 
  font-size:14px !important; 
  box-shadow: none !important;
  margin-top: 4px;
}
.lh-filters-root input.lh-input:focus {
  border-color: rgb(var(--lh-action)) !important;
  box-shadow: 0 0 0 1px rgb(var(--lh-action)) !important;
}

.lh-filters-root .lh-price-slider { 
  width:100% !important; 
  height:4px !important; 
  margin-top:16px !important; 
  margin-bottom:8px !important; 
  background: rgb(var(--lh-border)) !important; 
  border-radius:3px !important; 
}
.lh-filters-root .lh-price-slider .track { 
  background: rgb(var(--lh-action)) !important; 
  height:4px !important; 
  border-radius:3px !important; 
}
.lh-filters-root .lh-price-slider .thumb { 
  width:16px !important; 
  height:16px !important; 
  border-radius:50% !important; 
  background: rgb(var(--lh-action)) !important; 
  border:2px solid rgb(var(--lh-card)) !important;
  top:-6px !important; 
  box-shadow: 0 1px 3px rgba(0,0,0,0.3);
}

/* Clear Button */
.lh-filters-root .lh-clear { 
  display: flex !important;
  gap:4px !important; 
  align-items:center !important; 
  cursor:pointer !important; 
  background:transparent !important; 
  border:none !important; 
  color: rgb(var(--lh-muted)) !important; 
  font-size: 13px !important;
}
.lh-filters-root .lh-clear:hover {
  color: rgb(var(--lh-text)) !important;
}

/* --- Layout: Desktop Sidebar & Mobile Overlay --- */
.lh-filters-root .lh-filter-button {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 4px;
  border: 1px solid rgb(var(--lh-border));
  background: rgb(var(--lh-surface));
  color: rgb(var(--lh-text));
  cursor: pointer;
  margin-bottom: 16px;
  font-weight: 500;
  font-size: 14px;
}

.lh-filters-root .lh-desktop-sidebar {
  display: none;
  position: sticky;
  top: 20px;
  height: calc(100vh - 120px);
  overflow-y: auto;
  background: rgb(var(--lh-card));
  padding-right: 10px; 
}

.lh-filters-root .lh-desktop-sidebar::-webkit-scrollbar {
  width: 6px;
}
.lh-filters-root .lh-desktop-sidebar::-webkit-scrollbar-thumb {
  background-color: rgba(var(--lh-muted), 0.3);
  border-radius: 3px;
}
.lh-filters-root .lh-desktop-sidebar::-webkit-scrollbar-track {
  background: transparent;
}


.lh-filters-root .lh-mobile-overlay {
  position: fixed !important; 
  inset: 0 !important; 
  z-index: 50 !important; 
  display:flex !important; 
  align-items:stretch !important; 
  justify-content:flex-end !important; 
  pointer-events: auto !important;
}
.lh-filters-root .lh-mobile-backdrop { 
  position:absolute !important; 
  inset:0 !important; 
  background: rgba(0,0,0,0.6) !important; 
}
.lh-filters-root .lh-mobile-panel {
  width: 90% !important; 
  max-width:350px !important; 
  /* Use the new lh-card class which handles padding */
  box-shadow: -10px 0 30px rgba(0,0,0,0.3) !important;
  overflow-y:auto !important; 
}

@media (min-width: 1024px) {
  .lh-filters-root .lh-filter-button {
    display: none !important; 
  }
  .lh-filters-root .lh-desktop-sidebar {
    display: block !important;
  }
}

/* CRITICAL RESET BLOCK: Prevents global classes from interfering */
.lh-filters-root .lh-chip,
.lh-filters-root .lh-toggle,
.lh-filters-root input.lh-input,
.lh-filters-root .lh-filter-button { all: initial; font-family: inherit; } 

.lh-filters-root .lh-card { all: unset; display:block; box-sizing:border-box !important; }
.lh-filters-root .lh-mobile-panel { all: unset; display:block; box-sizing:border-box !important; }
/* Apply all the desired styles back to the reset elements */
.lh-filters-root .lh-card, .lh-filters-root .lh-mobile-panel {
  background: rgb(var(--lh-card)) !important;
  color: rgb(var(--lh-text)) !important;
  padding: 24px !important;
  border-radius: 0 !important;
}
`;

// --- Reusable Filter Section Wrapper ---
const FilterSection = memo(({ title, isOpen, onToggle, children }) => {
  return (
    <div className="lh-section">
      <button className="lh-toggle" onClick={onToggle} aria-expanded={isOpen}>
        <span>{title}</span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <ChevronDown className="w-4 h-4" />
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            style={{ overflow: "hidden" }}
          >
            <div style={{ marginTop: 10 }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});
FilterSection.displayName = "FilterSection";

// --- Extracted Section: Product ---
const ProductSectionContent = memo(
  ({
    filters,
    priceInput,
    AF,
    commit,
    handlePriceChange,
    handlePriceCommit,
    handleRange,
  }) => (
    <div>
      <div className="lh-muted">Category</div>
      <div className="lh-list" style={{ marginTop: 8 }}>
        {(AF("categories").length
          ? AF("categories")
          : [{ slug: "all", name: "All" }]
        ).map((cat) => {
          const val = cat.slug || cat;
          const name = cat.name || cat;
          const isActive =
            filters.category === val ||
            AF("subcategories").some(
              (s) => s.slug === filters.category && cat.slug === val
            );

          return (
            <button
              key={val}
              onClick={() =>
                commit({ category: filters.category === val ? "" : val })
              }
              className={`lh-chip ${isActive ? "active" : ""}`}
              style={{ flex: "1 1 auto" }}
            >
              {name}
            </button>
          );
        })}
      </div>

      {AF("subcategories").length > 0 && (
        <>
          <div className="lh-muted" style={{ marginTop: 12 }}>
            Type
          </div>
          <div className="lh-list" style={{ marginTop: 8 }}>
            {AF("subcategories").map((s) => {
              const val = s.slug || s;
              return (
                <button
                  key={val}
                  onClick={() =>
                    commit({
                      subcategory: filters.subcategory === val ? "" : val,
                    })
                  }
                  className={`lh-chip ${
                    filters.subcategory === val ? "active" : ""
                  }`}
                  style={{ flex: "1 1 auto" }}
                >
                  {s.name || s}
                </button>
              );
            })}
          </div>
        </>
      )}

      {AF("collections").length > 0 && (
        <>
          <div className="lh-muted" style={{ marginTop: 12 }}>
            Collection
          </div>
          <div className="lh-list" style={{ marginTop: 8 }}>
            {AF("collections").map((c) => (
              <button
                key={c}
                onClick={() =>
                  commit({
                    collection: filters.collection === c ? "" : c,
                  })
                }
                className={`lh-chip ${
                  filters.collection === c ? "active" : ""
                }`}
                style={{ flex: "1 1 auto" }}
              >
                {c}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Price */}
      <div style={{ marginTop: 14 }}>
        <div className="lh-muted">Price</div>
        <div className="lh-price-row" style={{ marginTop: 8 }}>
          <div className="lh-price-input">
            <label
              className="lh-muted"
              style={{ fontSize: 11, fontWeight: 400 }}
            >
              Min
            </label>
            <input
              className="lh-input"
              value={priceInput.min}
              onChange={(e) => handlePriceChange("min", e.target.value)}
              onBlur={() => handlePriceCommit("min")}
              inputMode="numeric"
              placeholder="0"
              aria-label="Minimum price"
            />
          </div>
          <div className="lh-price-input">
            <label
              className="lh-muted"
              style={{ fontSize: 11, fontWeight: 400 }}
            >
              Max
            </label>
            <input
              className="lh-input"
              value={priceInput.max}
              onChange={(e) => handlePriceChange("max", e.target.value)}
              onBlur={() => handlePriceCommit("max")}
              inputMode="numeric"
              placeholder="Any"
              aria-label="Maximum price"
            />
          </div>
        </div>

        <ReactSlider
          className="lh-price-slider"
          thumbClassName="thumb"
          trackClassName="track"
          value={[
            Math.min(filters.minPrice || 0, VISUAL_MAX_PRICE),
            filters.maxPrice >= 999999
              ? VISUAL_MAX_PRICE
              : Math.min(
                  filters.maxPrice || VISUAL_MAX_PRICE,
                  VISUAL_MAX_PRICE
                ),
          ]}
          onChange={handleRange}
          min={0}
          max={VISUAL_MAX_PRICE}
          step={PRICE_STEP}
          minDistance={PRICE_STEP}
        />
      </div>
    </div>
  ),
  (prevProps, nextProps) => {
    return (
      prevProps.filters === nextProps.filters &&
      prevProps.priceInput.min === nextProps.priceInput.min &&
      prevProps.priceInput.max === nextProps.priceInput.max &&
      prevProps.AF === nextProps.AF
    );
  }
);

// --- Extracted Section: Style & Attributes ---
const StyleAndAttributesSection = memo(
  ({
    AF,
    toggleArray,
    isSelected,
    title,
    filterKey,
    isColor = false,
    isRadio = false,
  }) => {
    const items = AF(filterKey);
    if (!items || items.length === 0) return null;

    return (
      <div style={{ marginTop: 14 }}>
        <div className="lh-muted">{title}</div>
        <div
          className={isColor ? "lh-list" : "lh-list"}
          style={isColor ? { marginTop: 8, gap: 10 } : { marginTop: 8 }}
        >
          {items.map((item) => {
            const val = item.value || item.hex || item;
            const label = item.label || item.name || item;
            const active = isSelected(filterKey, val);

            if (isColor) {
              return (
                <div
                  key={val + label}
                  title={label}
                  onClick={() => toggleArray(filterKey, val)}
                  className={`lh-swatch ${active ? "selected" : ""}`}
                  style={{ backgroundColor: val }}
                  role="button"
                  aria-pressed={active}
                />
              );
            }

            if (isRadio) {
              return (
                <label
                  key={val}
                  className={`lh-chip ${active ? "active" : ""}`}
                  onClick={() => toggleArray(filterKey, val)}
                  style={{ flex: "1 1 auto" }}
                >
                  <input
                    type="radio"
                    name={filterKey}
                    checked={active}
                    onChange={() => {}}
                    className="mr-2"
                  />
                  <span style={{ marginLeft: 6 }}>{label}</span>
                </label>
              );
            }

            // Default: Checkbox/Toggle Chip
            return (
              <button
                key={val}
                onClick={() => toggleArray(filterKey, val)}
                className={`lh-chip ${active ? "active" : ""}`}
                style={{ flex: "1 1 auto" }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>
    );
  },
  (prevProps, nextProps) =>
    prevProps.filters === nextProps.filters && prevProps.AF === nextProps.AF
);

// --- Extracted Assembly Component for All Filter Sections ---
const FilterSections = React.forwardRef(
  (
    {
      openSections,
      toggleSection,
      filters,
      priceInput,
      AF,
      commit,
      handlePriceChange,
      handlePriceCommit,
      handleRange,
      toggleArray,
      isSelected,
    },
    ref
  ) => {
    const sectionProps = useMemo(
      () => ({
        filters,
        priceInput,
        AF,
        commit,
        handlePriceChange,
        handlePriceCommit,
        handleRange,
        toggleArray,
        isSelected,
      }),
      [
        filters,
        priceInput,
        AF,
        commit,
        handlePriceChange,
        handlePriceCommit,
        handleRange,
        toggleArray,
        isSelected,
      ]
    );

    return (
      <div ref={ref}>
        {/* Product section */}
        <FilterSection
          title="Product"
          isOpen={openSections.product}
          onToggle={() => toggleSection("product")}
        >
          <ProductSectionContent {...sectionProps} />
        </FilterSection>

        {/* Style & Fit */}
        <FilterSection
          title="Style & Fit"
          isOpen={openSections.style}
          onToggle={() => toggleSection("style")}
        >
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={toggleArray}
            isSelected={isSelected}
            title="Fit"
            filterKey="fits"
          />
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={toggleArray}
            isSelected={isSelected}
            title="Occasion"
            filterKey="occasions"
          />
        </FilterSection>

        {/* Attributes */}
        <FilterSection
          title="Details"
          isOpen={openSections.attributes}
          onToggle={() => toggleSection("attributes")}
        >
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={toggleArray}
            isSelected={isSelected}
            title="Color"
            filterKey="colors"
            isColor={true}
          />
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={toggleArray}
            isSelected={isSelected}
            title="Size"
            filterKey="sizes"
          />
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={toggleArray}
            isSelected={isSelected}
            title="Material"
            filterKey="materials"
          />
        </FilterSection>

        {/* Extras */}
        <FilterSection
          title="More"
          isOpen={openSections.extras}
          onToggle={() => toggleSection("extras")}
        >
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={commit}
            isSelected={(key, val) => filters[key] === val}
            title="Gender"
            filterKey="gender"
            isRadio={true}
          />
          <StyleAndAttributesSection
            filters={filters}
            AF={AF}
            toggleArray={commit}
            isSelected={(key, val) => filters[key] === val}
            title="Customer Rating"
            filterKey="ratings"
            isRadio={true}
          />

          {AF("discounts").length > 0 && (
            <StyleAndAttributesSection
              filters={filters}
              AF={AF}
              toggleArray={commit}
              isSelected={(key, val) => filters[key] === val}
              title="Discounts"
              filterKey="discounts"
              isRadio={true}
            />
          )}

          {/* Checkbox toggles (New Arrivals, In Stock) */}
          <div style={{ marginTop: 12 }}>
            <label
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              <input
                type="checkbox"
                checked={!!filters.newArrivals}
                onChange={(e) => commit({ newArrivals: e.target.checked })}
              />{" "}
              <span>New Arrivals</span>
            </label>
          </div>

          <div style={{ marginTop: 8 }}>
            <label
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                cursor: "pointer",
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              <input
                type="checkbox"
                checked={!!filters.inStock}
                onChange={(e) => commit({ inStock: e.target.checked })}
              />{" "}
              <span>In Stock Only</span>
            </label>
          </div>
        </FilterSection>
      </div>
    );
  }
);

// --- Main ProductFilters "Controller" Component ---
const ProductFilters = ({ filters, onFilterChange, availableFilters = {} }) => {
  const [openSections, setOpenSections] = useState({
    product: true,
    style: true,
    attributes: true,
    extras: false,
  });

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const scrollRef = React.useRef(null);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);
      if (!mobile && sidebarOpen) {
        setSidebarOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [sidebarOpen]);

  const [priceInput, setPriceInput] = useState(() => ({
    min: filters.minPrice === 0 ? "" : String(filters.minPrice || ""),
    max: filters.maxPrice >= 999999 ? "" : String(filters.maxPrice || ""),
  }));

  useEffect(() => {
    setPriceInput({
      min: filters.minPrice === 0 ? "" : String(filters.minPrice || ""),
      max: filters.maxPrice >= 999999 ? "" : String(filters.maxPrice || ""),
    });
  }, [filters.minPrice, filters.maxPrice]);

  const toggleSection = useCallback(
    (k) => setOpenSections((s) => ({ ...s, [k]: !s[k] })),
    []
  );

  const commit = useCallback(
    (patch) => {
      let nextPatch = patch;

      // Handle array toggle (for chip filters like size/color)
      const handleArrayToggle = (key, value) => {
        const curr = Array.isArray(filters[key]) ? filters[key] : [];
        return curr.includes(value)
          ? curr.filter((v) => v !== value)
          : [...curr, value];
      };

      // Apply specific logic for single-value/radio-like filters
      for (const key of [
        "category",
        "subcategory",
        "collection",
        "gender",
        "ratings",
        "discounts",
      ]) {
        if (patch[key] !== undefined) {
          const value = patch[key];
          // If the value being set is the current active value, un-select it (toggle off).
          nextPatch[key] = filters[key] === value ? "" : value;
        }
      }

      // Apply array logic for multi-select filters
      for (const key of [
        "colors",
        "sizes",
        "materials",
        "fits",
        "occasions",
        "tags",
      ]) {
        if (patch[key] !== undefined && !Array.isArray(patch[key])) {
          // This patch is actually a single item toggle request, not a full array replacement
          nextPatch[key] = handleArrayToggle(key, patch[key]);
        }
      }

      onFilterChange({ ...filters, ...nextPatch, page: 1 });
    },
    [filters, onFilterChange]
  );

  const toggleArray = useCallback(
    (key, value) => {
      const curr = Array.isArray(filters[key]) ? filters[key] : [];
      const next = curr.includes(value)
        ? curr.filter((v) => v !== value)
        : [...curr, value];
      commit({ [key]: next });
    },
    [filters, commit]
  );

  const handlePriceChange = useCallback((type, value) => {
    if (/^\d*$/.test(value)) setPriceInput((p) => ({ ...p, [type]: value }));
  }, []);

  const handlePriceCommit = useCallback(
    (type) => {
      setPriceInput((prev) => {
        const str = prev[type];
        let n = parseInt(str, 10);
        let nextMin = filters.minPrice,
          nextMax = filters.maxPrice;

        if (type === "min") {
          if (isNaN(n) || n < 0) n = 0;
          if (filters.maxPrice < 999999 && n > filters.maxPrice)
            n = filters.maxPrice;
          nextMin = n;
        } else {
          if (isNaN(n) || str === "") {
            n = 999999;
          } else {
            if (n < filters.minPrice) n = filters.minPrice;
          }
          nextMax = n;
        }

        if (nextMin > nextMax) {
          [nextMin, nextMax] = [nextMax, nextMin];
          // toast.error("Price range corrected."); // Commented out to avoid excessive toasts
        }

        if (nextMin !== filters.minPrice || nextMax !== filters.maxPrice) {
          commit({ minPrice: nextMin, maxPrice: nextMax });
        }

        return {
          min: nextMin === 0 ? "" : String(nextMin),
          max: nextMax >= 999999 ? "" : String(nextMax),
        };
      });
    },
    [filters, commit]
  );

  const handleRange = useCallback(
    (vals) => {
      const min = vals[0];
      const max = vals[1] === VISUAL_MAX_PRICE ? 999999 : vals[1];

      setPriceInput({
        min: min === 0 ? "" : String(min),
        max: max >= 999999 ? "" : String(max),
      });
      commit({ minPrice: min, maxPrice: max });
    },
    [commit]
  );

  const isSelected = useCallback(
    (key, v) => {
      const filterValue = filters[key];
      if (Array.isArray(filterValue)) {
        return filterValue.includes(v);
      }
      return filterValue === v;
    },
    [filters]
  );

  const AF = useCallback(
    (k) => (availableFilters && availableFilters[k]) || [],
    [availableFilters]
  );

  const clearAll = useCallback(() => {
    const reset = {
      page: 1,
      sort: filters.sort,
      limit: filters.limit,
      category: "",
      subcategory: "",
      minPrice: 0,
      maxPrice: 999999,
      colors: [],
      sizes: [],
      materials: [],
      fits: [],
      occasions: [],
      collection: "",
      gender: "",
      discounts: "",
      ratings: "",
      newArrivals: false,
      inStock: false,
      tags: [],
    };
    onFilterChange(reset);
    setPriceInput({ min: "", max: "" });
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [onFilterChange, filters.sort, filters.limit]);

  const handleApply = useCallback(() => {
    onFilterChange({ ...filters, page: 1 });
    setSidebarOpen(false);
  }, [filters, onFilterChange]);

  const SharedFilterComponent = (
    <FilterSections
      ref={scrollRef}
      openSections={openSections}
      toggleSection={toggleSection}
      filters={filters}
      priceInput={priceInput}
      AF={AF}
      commit={commit}
      handlePriceChange={handlePriceChange}
      handlePriceCommit={handlePriceCommit}
      handleRange={handleRange}
      toggleArray={toggleArray}
      isSelected={isSelected}
    />
  );

  // --- Render ---
  return (
    <div className="lh-filters-root">
      <style>{CSS}</style>

      {/* 1. Filter Button (Always available on left sidebar area) */}
      <button
        className="lh-filter-button"
        onClick={() => setSidebarOpen(true)}
        aria-label="Open product filters"
        style={!isMobile && sidebarOpen ? { display: "none" } : {}}
      >
        <Filter className="w-4 h-4" />{" "}
        <span>{sidebarOpen ? "Close Filters" : "Filter"}</span>
      </button>

      {/* 2. Desktop Sidebar (Sticky/Scrollable) */}
      <div
        className="lh-desktop-sidebar"
        // Visibility controlled by CSS classes and media query
        style={isMobile ? { display: "none" } : {}}
      >
        <div className="lh-card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <h3
              style={{
                margin: 0,
                fontFamily: "Inter, sans-serif",
                fontSize: 18,
                fontWeight: 600,
              }}
            >
              Filter
            </h3>
            <button
              className="lh-clear"
              onClick={clearAll}
              aria-label="Clear all filters"
            >
              <X className="w-4 h-4" /> <span>Clear All</span>
            </button>
          </div>
          {SharedFilterComponent}
        </div>
      </div>

      {/* 3. Mobile Overlay Panel */}
      <AnimatePresence>
        {sidebarOpen && isMobile && (
          <motion.div
            className="lh-mobile-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div
              className="lh-mobile-backdrop"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              className="lh-mobile-panel lh-card"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.28 }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 12,
                  paddingBottom: 12,
                  borderBottom: `1px solid rgb(var(--lh-border))`,
                }}
              >
                <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600 }}>
                  Filter
                </h3>
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="lh-clear !text-primary"
                  aria-label="Close filters"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {SharedFilterComponent}

              {/* Sticky Footer for Apply/Clear (Mobile) */}
              <div
                style={{
                  position: "sticky",
                  bottom: -24,
                  background: `rgb(var(--lh-card))`,
                  padding: "16px 0",
                  marginTop: "16px",
                  borderTop: `1px solid rgb(var(--lh-border))`,
                  display: "flex",
                  gap: 8,
                  justifyContent: "space-between",
                  width: "100%",
                }}
              >
                <button
                  onClick={clearAll}
                  className="lh-chip"
                  style={{ flex: 1 }}
                >
                  Clear All
                </button>
                <button
                  onClick={handleApply}
                  className="lh-chip active"
                  style={{ fontWeight: 600, flex: 2 }}
                >
                  <Check size={16} style={{ marginRight: 6 }} /> Show Results
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProductFilters;
