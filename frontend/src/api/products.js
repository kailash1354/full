// frontend/src/api/products.js
// THIS FILE IS ALREADY CORRECT.

import API from "./config";

/**
 * PROD IMPROVEMENTS:
 * - Small retry wrapper for transient network errors.
 * - Normalized error shape so UI layers can show messages easily.
 *
 * NOTE: Exports keep the exact same names as before.
 */

async function withRetry(fn, retries = 2, delayMs = 400) {
  let lastErr;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      // If it's a 4xx, don't retry (client-side error).
      const status = err?.response?.status;
      if (status && status >= 400 && status < 500) {
        throw err;
      }
      // small exponential-ish backoff
      await new Promise((res) => setTimeout(res, delayMs * (i + 1)));
    }
  }
  throw lastErr;
}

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

const productsAPI = {
  getProducts: async (params = {}) => {
    try {
      const response = await withRetry(() => API.get("/products", { params }));
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  getAdminProducts: async (params = {}) => {
    try {
      const response = await withRetry(() =>
        API.get("/admin/products", { params })
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  getProduct: async (id) => {
    try {
      const response = await withRetry(() => API.get(`/products/${id}`));
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  getProductBySlug: async (slug) => {
    try {
      const response = await withRetry(() => API.get(`/products/slug/${slug}`));
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  getRelatedProducts: async (id) => {
    try {
      const response = await withRetry(() =>
        API.get(`/products/${id}/related`)
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  // --- NEW FUNCTION FOR LOOKBACK FEATURE ---
  getProductsByIds: async (ids) => {
    try {
      // 1. Convert the array of IDs into a comma-separated string for the query param
      const idString = ids.join(",");

      // 2. Make the API call to the new batch endpoint
      const response = await withRetry(() =>
        API.get(`/products/batch?ids=${idString}`)
      );
      return response.data;
    } catch (error) {
      // The context handles an empty array return, so we just normalize errors
      throw normalizeError(error);
    }
  },
  // --- END NEW FUNCTION ---

  getFilters: async () => {
    try {
      const response = await withRetry(() => API.get("/products/filters/all"));
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  createProduct: async (productData) => {
    try {
      const response = await API.post("/products", productData);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  updateProduct: async (id, productData) => {
    try {
      const response = await API.put(`/products/${id}`, productData);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  deleteProduct: async (id) => {
    try {
      const response = await API.delete(`/products/${id}`);
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  uploadProductImages: async (id, formData) => {
    try {
      const response = await API.post(`/products/${id}/images`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  deleteProductImage: async (productId, publicId) => {
    try {
      const response = await API.delete(
        `/products/${productId}/images/${publicId}`
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  addReview: async (productId, reviewData) => {
    try {
      const response = await API.post(
        `/products/${productId}/reviews`,
        reviewData
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  updateReview: async (productId, reviewId, reviewData) => {
    try {
      const response = await API.put(
        `/products/${productId}/reviews/${reviewId}`,
        reviewData
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },

  deleteReview: async (productId, reviewId) => {
    try {
      const response = await API.delete(
        `/products/${productId}/reviews/${reviewId}`
      );
      return response.data;
    } catch (error) {
      throw normalizeError(error);
    }
  },
};

export default {
  getProducts: productsAPI.getProducts,
  getAdminProducts: productsAPI.getAdminProducts,
  getProduct: productsAPI.getProduct,
  getProductBySlug: productsAPI.getProductBySlug,
  getRelatedProducts: productsAPI.getRelatedProducts,
  getProductsByIds: productsAPI.getProductsByIds, // <--- NEW EXPORT
  getFilters: productsAPI.getFilters,
  createProduct: productsAPI.createProduct,
  updateProduct: productsAPI.updateProduct,
  deleteProduct: productsAPI.deleteProduct,
  uploadProductImages: productsAPI.uploadProductImages,
  deleteProductImage: productsAPI.deleteProductImage,
  addReview: productsAPI.addReview,
  updateReview: productsAPI.updateReview,
  deleteReview: productsAPI.deleteReview,
};

/* -------------------- ENHANCEMENTS (non-invasive) -------------------- */

/*
  Exposed resilient wrappers — these do not replace your default exports.
  Use them explicitly if you want normalized errors & automatic retries.
*/
export const resilient = {
  getProducts: (params = {}) =>
    withRetry(() => API.get("/products", { params }))
      .then((r) => r.data)
      .catch((e) => {
        throw normalizeError(e);
      }),
  getProductBySlug: (slug) =>
    withRetry(() => API.get(`/products/slug/${slug}`))
      .then((r) => r.data)
      .catch((e) => {
        throw normalizeError(e);
      }),
  getFilters: () =>
    withRetry(() => API.get("/products/filters/all"))
      .then((r) => r.data)
      .catch((e) => {
        throw normalizeError(e);
      }),
};

/* Small helper to format product price (opt-in) */
export const formatPrice = (value) => {
  try {
    return Number(value).toLocaleString("en-IN");
  } catch (e) {
    return value;
  }
};

/* End of products.js enhancements */
