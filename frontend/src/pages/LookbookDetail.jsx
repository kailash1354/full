// frontend/src/pages/LookbookDetail.jsx
import React from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "react-query";
import { Helmet } from "react-helmet-async";

// Import our new API service
import lookbooksAPI from "../api/lookbooks";

// Reuse your existing components!
import LoadingSpinner from "../components/UI/LoadingSpinner";
import ProductCard from "../components/Products/ProductCard";

export default function LookbookDetail() {
  const { slug } = useParams();

  const {
    data: lookbookData,
    isLoading,
    isError,
  } = useQuery(
    ["lookbookDetail", slug], // React Query key
    () => lookbooksAPI.getLookbookBySlug(slug), // The API call
    { enabled: !!slug, staleTime: 1000 * 60 * 5 } // Cache for 5 mins
  );

  const lookbook = lookbookData?.data?.lookbook;

  if (isLoading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <LoadingSpinner size="large" />
      </div>
    );
  }

  if (isError || !lookbook) {
    return (
      <div className="text-center py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-primary mb-4">
          Lookbook Not Found
        </h2>
        <p className="text-muted mb-6">
          We couldn't find the look you're searching for.
        </p>
        <Link to="/shop" className="btn-luxury btn-luxury-primary">
          Continue Shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Helmet>
        <title>{lookbook.title} - Lookbook</title>
      </Helmet>

      {/* This outer container uses bg-surface, which you've defined in theme.css,
        to ensure the page background matches the rest of the site.
      */}
      <div className="bg-surface text-primary pt-16 pb-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* 1. The Header Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-primary mb-4">
              {lookbook.title}
            </h1>
            {lookbook.description && (
              <p className="text-lg text-muted max-w-3xl mx-auto">
                {lookbook.description}
              </p>
            )}
          </div>

          {/* 2. The Cover Image */}
          <div className="mb-16">
            <img
              src={lookbook.coverImage?.url || "/images/placeholder.jpg"}
              alt={lookbook.coverImage?.alt || lookbook.title}
              className="w-full h-auto object-cover rounded-lg shadow-lg"
              style={{ aspectRatio: "16/9" }}
            />
          </div>

          {/* 3. The "Shop the Look" Product Grid */}
          <div>
            <h2 className="text-3xl font-bold text-primary mb-8 text-center">
              Shop the Look
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
              {lookbook.featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
