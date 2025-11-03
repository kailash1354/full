// frontend/src/api/lookbooks.js
import API from "./config";

// Re-using the error normalization pattern
const normalizeError = (err) => {
  const network = !err?.response;
  return {
    message:
      err?.response?.data?.message ||
      err?.message ||
      (network ? "Network error" : "Unknown error"),
    status: err?.response?.status || (network ? 0 : 500),
    raw: err,
  };
};

const lookbooksAPI = {
  /**
   * Get all published lookbooks
   */
  getLookbooks: async () => {
    try {
      const response = await API.get("/lookbooks");
      return response.data; // { success: true, data: { lookbooks: [...] } }
    } catch (error) {
      throw normalizeError(error);
    }
  },

  /**
   * Get a single lookbook by its slug
   */
  getLookbookBySlug: async (slug) => {
    try {
      const response = await API.get(`/lookbooks/slug/${slug}`);
      return response.data; // { success: true, data: { lookbook: {...} } }
    } catch (error) {
      throw normalizeError(error);
    }
  },

  // --- Admin functions ---
  // (You would build these out for your admin panel)

  createLookbook: async (lookbookData) => {
    try {
      const response = await API.post("/lookbooks", lookbookData);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  updateLookbook: async (id, lookbookData) => {
    try {
      const response = await API.put(`/lookbooks/${id}`, lookbookData);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  deleteLookbook: async (id) => {
    try {
      const response = await API.delete(`/lookbooks/${id}`);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },
};

// Export functions for use in components
export default lookbooksAPI;
