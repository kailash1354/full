// src/api/categories.js
/* -------------------- ORIGINAL CODE (unchanged) -------------------- */
import API from "./config";

// Categories API service
const categoriesAPI = {
  // Get all categories (used by both Admin and Shop pages)
  getAll: async () => {
    const response = await API.get("/admin/categories");
    return response.data;
  },

  // Create new category (Admin)
  create: async (categoryData) => {
    const response = await API.post("/admin/categories", categoryData);
    return response.data;
  },

  // Update category (Admin)
  update: async (id, categoryData) => {
    const response = await API.put(`/admin/categories/${id}`, categoryData);
    return response.data;
  },

  // Delete category (Admin)
  remove: async (id) => {
    const response = await API.delete(`/admin/categories/${id}`);
    return response.data;
  },
};

export default categoriesAPI;

/* -------------------- ENHANCEMENTS (non-invasive) -------------------- */

/* Optional caching helper (in-memory) — call categoriesCache.getAll() to use. */
const _cache = { categories: null, expiresAt: 0 };
export const categoriesCache = {
  async getAll(force = false) {
    const now = Date.now();
    if (!force && _cache.categories && _cache.expiresAt > now) {
      return _cache.categories;
    }
    const res = await categoriesAPI.getAll();
    _cache.categories = res;
    _cache.expiresAt = now + 1000 * 60 * 5; // cache 5 minutes
    return res;
  },
};

/* End of categories.js enhancements */
