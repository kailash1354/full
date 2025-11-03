// src/pages/Shop.jsx
/* -------------------- ORIGINAL CODE (unchanged) -------------------- */
import { useState, useEffect, useCallback, useMemo } from "react"; // [--- MODIFIED ---]
import { useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "react-query";
import productsAPI from "../api/products";
import ProductCard from "../components/Products/ProductCard";
import ProductFilters from "../components/Products/ProductFilters";
import LoadingSpinner from "../components/UI/LoadingSpinner";
import Pagination from "../components/UI/Pagination";
import { motion } from "framer-motion";
import { Grid, List } from "lucide-react"; // Import icons for view toggle

const EMPTY_FILTERS = {}; // [--- NEW ---] Stable empty object

const Shop = () => {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    page: parseInt(searchParams.get("page")) || 1,
    limit: 12,
    sort: searchParams.get("sort") || "-createdAt",
    category: category || searchParams.get("category") || "",
    brand: searchParams.get("brand") || "",
    minPrice: parseFloat(searchParams.get("minPrice")) || 0,
    maxPrice: parseFloat(searchParams.get("maxPrice")) || 999999,
    search: searchParams.get("search") || "",
    inStock: searchParams.get("inStock") === "true",
  });

  const [viewMode, setViewMode] = useState("grid");

  const {
    data: productsData,
    isLoading,
    isError,
    isPreviousData,
  } = useQuery(["products", filters], () => productsAPI.getProducts(filters), {
    keepPreviousData: true,
  });

  const { data: filtersData } = useQuery("product-filters", () =>
    productsAPI.getFilters()
  );

  const products = productsData?.data?.products || [];
  const pagination = productsData?.data?.pagination || {};
  const totalPages = pagination.pages || 1;
  const totalProducts = pagination.total || 0;

  useEffect(() => {
    const newParams = new URLSearchParams();
    if (filters.page > 1) newParams.set("page", filters.page.toString());
    if (filters.sort !== "-createdAt") newParams.set("sort", filters.sort);
    if (filters.category) newParams.set("category", filters.category);
    // Add other filters similarly...
    setSearchParams(newParams, { replace: true }); // Use replace to avoid history bloat
  }, [filters, setSearchParams]);

  // [--- MODIFIED ---] Wrapped in useCallback to make it stable
  const handleFilterChange = useCallback((newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters, page: 1 }));
  }, []); // Empty dependency array is correct here

  // [--- MODIFIED ---] Wrapped in useCallback to make it stable
  const handlePageChange = useCallback((page) => {
    setFilters((prev) => ({ ...prev, page }));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []); // Empty dependency array is correct here

  // [--- MODIFIED ---] Wrapped in useCallback to make it stable
  const handleSortChange = useCallback((sort) => {
    setFilters((prev) => ({ ...prev, sort, page: 1 }));
  }, []); // Empty dependency array is correct here

  const pageTitle = category
    ? `${category.charAt(0).toUpperCase() + category.slice(1)} Collection`
    : "All Products";
  const pageDescription = "Explore our curated selection of luxury fashion.";

  // [--- NEW ---] Memoized prop to prevent re-renders
  const stableAvailableFilters = useMemo(
    () => filtersData?.data || EMPTY_FILTERS,
    [filtersData]
  );

  return (
    // Body background is handled by theme.css
    <div className="min-h-screen">
      <style>
        {`
          /* Fix ProductCard hover on /shop page */
          .product-grid-luxury a:hover img {
            opacity: 1 !important;
          }
          
          .product-grid-luxury a .quick-add-overlay,
          .product-grid-luxury a:hover .quick-add-overlay {
            background: transparent !important;
            opacity: 0 !important;
            display: none !important;
          }
          
          .product-grid-luxury a:hover .quick-add-button-wrapper {
            display: flex !important;
            flex-direction: column !important;
            justify-content: center !important;
            align-items: center !important;
            opacity: 1 !important;
            pointer-events: auto !important;
            background: transparent !important;
          }
          
          /* Keep card background white/dark on hover */
          .product-grid-luxury a:hover {
            background: #ffffff !important; 
          }
          .dark .product-grid-luxury a:hover {
             background: #0f1113 !important; /* Or your dark surface color */
          }
        `}
      </style>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-12 border-b border-[rgb(var(--border))] pb-8"
        >
          <h1 className="text-4xl md:text-5xl font-bold text-primary mb-3">
            {pageTitle}
          </h1>
          <p className="text-lg text-muted max-w-3xl leading-relaxed">
            {pageDescription}
          </p>
        </motion.div>

        <div className="flex flex-col lg:flex-row gap-10 lg:gap-16">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:w-1/4 xl:w-1/5"
          >
            {/* [--- MODIFIED ---] Passing stable props */}
            <ProductFilters
              filters={filters}
              onFilterChange={handleFilterChange}
              availableFilters={stableAvailableFilters}
            />
          </motion.div>
          {/* Main Content */}
          <div className="lg:w-3/4 xl:w-4/5">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
              className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 space-y-4 sm:space-y-0"
            >
              <div className="text-base text-muted">
                Showing {products.length} of {totalProducts} products
              </div>

              <div className="flex items-center space-x-4">
                <select
                  value={filters.sort}
                  onChange={(e) => handleSortChange(e.target.value)}
                  className="input-luxury !py-2 !px-4 !pr-10 appearance-select"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='rgba(var(--muted), 0.9)' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                    backgroundPosition: "right 0.75rem center",
                    backgroundRepeat: "no-repeat",
                  }}
                >
                  <option value="-createdAt">Newest</option>
                  <option value="price">Price: Low to High</option>
                  <option value="-price">Price: High to Low</option>
                  <option value="-popularity">Popular</option>
                </select>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setViewMode("grid")}
                    aria-label="Grid view"
                    className={`p-2 rounded ${
                      viewMode === "grid" ? "bg-gray-100" : ""
                    }`}
                  >
                    <Grid />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    aria-label="List view"
                    className={`p-2 rounded ${
                      viewMode === "list" ? "bg-gray-100" : ""
                    }`}
                  >
                    <List />
                  </button>
                </div>
              </div>
            </motion.div>

            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div
                    key={i}
                    className="h-80 bg-gray-100 animate-pulse rounded"
                  />
                ))}
              </div>
            ) : isError ? (
              <div className="text-red-600">
                Failed to load products.{" "}
                <button
                  onClick={() => window.location.reload()}
                  className="underline"
                >
                  Retry
                </button>
              </div>
            ) : (
              <>
                <div
                  className={`product-grid-luxury ${
                    viewMode === "list" ? "list-view" : ""
                  } grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6`}
                >
                  {products.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>

                <div className="mt-8">
                  <Pagination
                    current={filters.page}
                    total={totalPages}
                    onPageChange={handlePageChange}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop;

/* -------------------- ENHANCEMENTS (non-invasive) -------------------- */

/*
  Appended helpers:
  - persistViewMode: persisting grid/list between sessions
  - accessible pagination fallback (if your Pagination component is missing)
  - small GA event helper: sendViewEvent('list_view') etc.

  These do not alter the Shop component above; they are optional helpers.
*/

export const persistViewMode = {
  save(mode) {
    try {
      localStorage.setItem("lh_view_mode", mode);
    } catch {}
  },
  load(defaultMode = "grid") {
    try {
      return localStorage.getItem("lh_view_mode") || defaultMode;
    } catch {
      return defaultMode;
    }
  },
};

export const sendAnalyticsEvent = (name, payload = {}) => {
  if (window && window.gtag) {
    try {
      window.gtag("event", name, payload);
    } catch {}
  } else {
    console.debug("[analytics]", name, payload);
  }
};

/* Small accessible fallback pagination */
export const AccessiblePagination = ({ current, total, onPageChange }) => {
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center space-x-4"
    >
      <button
        onClick={() => onPageChange(Math.max(1, current - 1))}
        aria-label="Previous page"
        disabled={current <= 1}
      >
        Previous
      </button>
      <div>
        Page <strong aria-live="polite">{current}</strong> of {total}
      </div>
      <button
        onClick={() => onPageChange(Math.min(total, current + 1))}
        aria-label="Next page"
        disabled={current >= total}
      >
        Next
      </button>
    </nav>
  );
};

/* End of Shop.jsx enhancements */
