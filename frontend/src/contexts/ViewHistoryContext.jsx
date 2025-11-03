import React, { createContext, useContext, useState, useEffect } from "react";

const ViewHistoryContext = createContext();

// Constants
const MAX_HISTORY_ITEMS = 10;
const STORAGE_KEY = "recentlyViewed";

export function ViewHistoryProvider({ children }) {
  // 1. Initialize state from Local Storage
  const [viewHistory, setViewHistory] = useState(() => {
    // Only run this logic if we are in a browser environment
    if (typeof window !== "undefined" && window.localStorage) {
      const storedHistory = localStorage.getItem(STORAGE_KEY);
      // Local storage only stores strings, so we parse it back to an array.
      try {
        return storedHistory ? JSON.parse(storedHistory) : [];
      } catch (e) {
        console.error("Could not parse stored view history", e);
        return [];
      }
    }
    return [];
  });

  // 2. Sync state to Local Storage whenever it changes
  useEffect(() => {
    if (typeof window !== "undefined" && window.localStorage) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(viewHistory));
    }
  }, [viewHistory]);

  // 3. Function to add a product ID to history
  const addViewedProduct = (productId) => {
    if (!productId) return;

    setViewHistory((prevHistory) => {
      // 1. Remove the product if it already exists to move it to the front
      const newHistory = prevHistory.filter((id) => id !== productId);

      // 2. Add the new product ID to the front of the array
      newHistory.unshift(productId);

      // 3. Trim the array to the maximum number of items
      return newHistory.slice(0, MAX_HISTORY_ITEMS);
    });
  };

  // 4. Expose the history array and the setter function
  const value = {
    viewHistory,
    addViewedProduct,
  };

  return (
    <ViewHistoryContext.Provider value={value}>
      {children}
    </ViewHistoryContext.Provider>
  );
}

// Custom hook for easy consumption
export function useViewHistory() {
  const context = useContext(ViewHistoryContext);
  // CRITICAL CHECK: If context is undefined, it means the component
  // is not wrapped by the Provider.
  if (context === undefined) {
    throw new Error("useViewHistory must be used within a ViewHistoryProvider");
  }
  return context;
}
