import React from "react";
import { useQuery } from "react-query";
import { useViewHistory } from "../../contexts/ViewHistoryContext";
import productsAPI from "../../api/products";
import ProductCard from "./ProductCard";
import LoadingSpinner from "../UI/LoadingSpinner";

/* ---------------------------
   HELPER: Fetches product data for a list of IDs
   NOTE: Assumes productsAPI has a function to fetch multiple products by ID.
   --------------------------- */
const fetchProductsByIds = async (ids) => {
  // Prevent API call if the list is empty
  if (!ids || ids.length === 0) {
    return [];
  }

  // We assume your API has a dedicated endpoint for fetching multiple products by ID
  // If not, you may need to implement this in your backend and update productsAPI.js
  const response = await productsAPI.getProductsByIds(ids);
  return response.data.products;
};

/* ---------------------------
   MAIN Component: Displays the recently viewed products
   --------------------------- */
export default function RecentlyViewedProducts({ tokens, currentProductId }) {
  // Get the list of IDs from the context
  const { viewHistory } = useViewHistory();

  // 1. Filter out the current product from the history so it doesn't show up twice
  const filteredHistory = viewHistory.filter((id) => id !== currentProductId);
  const hasViewedProducts = filteredHistory.length > 0;

  // 2. Query React Query to fetch the full product objects based on the IDs
  const { data: viewedProducts, isLoading } = useQuery(
    ["recentlyViewedProducts", filteredHistory],
    () => fetchProductsByIds(filteredHistory),
    {
      // Only run the query if we have product IDs to look up
      enabled: hasViewedProducts,
      staleTime: 1000 * 60 * 5, // 5 minutes stale time
    }
  );

  // Don't render if the user hasn't viewed any other products yet
  if (isLoading && !hasViewedProducts) return null;
  if (!isLoading && (!viewedProducts || viewedProducts.length === 0))
    return null;

  return (
    <div style={{ marginTop: 100 }}>
      <h2
        style={{
          textAlign: "center",
          fontSize: 22,
          fontWeight: 600,
          color: tokens.text,
          marginBottom: 30,
          textTransform: "uppercase",
          letterSpacing: "0.1em",
        }}
      >
        Your Lookback History
      </h2>

      {isLoading ? (
        <div style={{ padding: "40px 0", textAlign: "center" }}>
          <LoadingSpinner size="medium" />
        </div>
      ) : (
        <div
          className="related-grid" // Re-using the related-grid styling
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 24,
          }}
        >
          {viewedProducts.map((p) => (
            <div key={p._id}>
              {/* Re-using your existing ProductCard component */}
              <ProductCard product={p} tokens={tokens} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
