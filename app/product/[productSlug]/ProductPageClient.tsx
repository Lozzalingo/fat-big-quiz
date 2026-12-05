"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "@/utils/AuthProvider";
import { API_BASE } from "@/utils/api";
import { FaDownload, FaCalendar, FaTicketAlt, FaShoppingCart, FaHeart, FaHeartBroken } from "react-icons/fa";
import { useProductStore } from "@/app/store/store";
import { useWishlistStore } from "@/app/store/wishlistStore";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
// E-commerce tracking via centralised lza.js (window.lza)
declare global {
  interface Window { lza?: { trackEvent: (name: string, data?: Record<string, unknown>) => void; trackConversion: (data: Record<string, unknown>) => void }; }
}

interface Product {
  id: string;
  title: string;
  price: number;
  description?: string;
  productType: string;
  mainImage?: string;
  slug?: string;
  inStock?: number;
}

interface ProductPageClientProps {
  product: Product;
  productSlug: string;
  productType: string;
  features: string[];
  imageUrl?: string;
}

export default function ProductPageClient({
  product,
  productSlug,
  productType,
  features,
  imageUrl,
}: ProductPageClientProps) {
  const { user: session } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInWishlist, setIsInWishlist] = useState(false);
  const router = useRouter();

  const { addToCart, calculateTotals, openSidebar, products: cartProducts } = useProductStore();
  const { addToWishlist, removeFromWishlist, wishlist } = useWishlistStore();

  // Discount code state for single-item Buy Now checkout
  const [discountInput, setDiscountInput] = useState("");
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const [appliedDiscount, setAppliedDiscount] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
    discountAmount: number;
  } | null>(null);

  // Check if product is in cart
  const isInCart = cartProducts.some(item => item.id === product.id);

  const handleApplyProductDiscount = async () => {
    if (!discountInput.trim()) return;
    setIsApplyingDiscount(true);
    setDiscountError(null);

    try {
      const response = await fetch(`${API_BASE}/api/discount-codes/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: discountInput.trim(),
          subtotal: product.price,
          productIds: [product.id],
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setDiscountError(data.error || "Invalid discount code");
        console.log("[Product] Discount code rejected:", discountInput, data.error);
        return;
      }

      setAppliedDiscount({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discountAmount: data.discountAmount,
      });
      setDiscountInput("");
      console.log("[Product] Discount code applied:", data.code, data.discountAmount);
    } catch (err) {
      console.error("[Product] Discount validation error:", err);
      setDiscountError("Failed to validate code");
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleRemoveProductDiscount = () => {
    setAppliedDiscount(null);
    setDiscountInput("");
    setDiscountError(null);
    console.log("[Product] Discount code removed");
  };

  // Track product view
  const hasTracked = useRef(false);
  useEffect(() => {
    if (!hasTracked.current) {
      hasTracked.current = true;
      window.lza?.trackEvent('product_view', { product_id: product.id, product_name: productSlug, price: product.price });
    }
  }, [product.id, productSlug]);

  // Check if product is in wishlist
  useEffect(() => {
    const checkWishlist = async () => {
      if (session?.email) {
        try {
          const userRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/users/email/${session.email}`);
          const userData = await userRes.json();
          if (userData?.id) {
            const wishRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/wishlist/${userData.id}/${product.id}`);
            const wishData = await wishRes.json();
            setIsInWishlist(wishData?.[0]?.id ? true : false);
          }
        } catch (e) {
          console.error("Error checking wishlist:", e);
        }
      }
    };
    checkWishlist();
  }, [session?.email, product.id, wishlist]);

  const handleAddToCart = () => {
    addToCart({
      id: product.id,
      title: product.title,
      price: product.price,
      image: product.mainImage || "",
      amount: 1,
    });
    calculateTotals();
    openSidebar();
    window.lza?.trackEvent('add_to_cart', { product_id: product.id, product_name: product.title });
    console.log("[Cart] Product added to cart:", product.title);
  };

  const handleAddToWishlist = async () => {
    if (!session?.email) {
      toast.error("Please sign in to add to wishlist");
      return;
    }
    try {
      const userRes = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/users/email/${session.email}`);
      const userData = await userRes.json();

      if (isInWishlist) {
        await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/wishlist/${userData.id}/${product.id}`, {
          method: "DELETE",
        });
        removeFromWishlist(product.id);
        setIsInWishlist(false);
        toast.success("Removed from wishlist");
      } else {
        await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/wishlist`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id, userId: userData.id }),
        });
        addToWishlist({
          id: product.id,
          title: product.title,
          price: product.price,
          image: product.mainImage || "",
          slug: productSlug,
          stockAvailability: product.inStock || 1,
        });
        setIsInWishlist(true);
        toast.success("Added to wishlist");
      }
    } catch (e) {
      toast.error("Failed to update wishlist");
    }
  };

  const handleCheckout = async () => {
    setIsLoading(true);
    setError(null);
    window.lza?.trackEvent('checkout_start', { product_id: product.id, cart_value: product.price });

    try {
      const response = await fetch(`${API_BASE}/api/checkout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          productId: product.id,
          productName: product.title,
          price: product.price,
          productType: productType,
          slug: productSlug,
          imageUrl: imageUrl,
          description: product.description,
          // Pass user email if logged in (locks email in Stripe checkout)
          email: session?.email || undefined,
          discountCode: appliedDiscount?.code || undefined,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Checkout failed");
      }

      const { url } = await response.json();

      // Redirect to Stripe Checkout
      if (url) {
        window.location.href = url;
      }
    } catch (err: any) {
      console.error("Checkout error:", err);
      setError(err.message || "An error occurred during checkout");
      setIsLoading(false);
    }
  };

  const ctaText =
    productType === "DIGITAL_DOWNLOAD"
      ? "Buy & Download"
      : productType === "SUBSCRIPTION"
      ? "Subscribe"
      : "Book Now";

  const Icon =
    productType === "DIGITAL_DOWNLOAD"
      ? FaDownload
      : productType === "SUBSCRIPTION"
      ? FaCalendar
      : FaTicketAlt;

  const displayPrice = appliedDiscount
    ? Math.max(product.price - appliedDiscount.discountAmount, 0)
    : product.price;

  return (
    <div className="space-y-3">
      {/* Discount code input */}
      {!appliedDiscount ? (
        <div>
          <div className="flex gap-2">
            <input
              type="text"
              value={discountInput}
              onChange={(e) => {
                setDiscountInput(e.target.value.toUpperCase());
                setDiscountError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleApplyProductDiscount();
              }}
              placeholder="Discount code"
              className="flex-1 border border-gray-300 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-black"
            />
            <button
              onClick={handleApplyProductDiscount}
              disabled={isApplyingDiscount || !discountInput.trim()}
              name="apply_discount_code_product"
              className="bg-black text-white text-[10px] font-medium uppercase tracking-wide px-3 py-2 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isApplyingDiscount ? "..." : "Apply"}
            </button>
          </div>
          {discountError && (
            <p className="text-red-500 text-[10px] mt-1">{discountError}</p>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between border border-green-200 bg-green-50 px-3 py-2">
          <span className="text-xs text-green-700 font-medium">
            {appliedDiscount.code} applied
            {appliedDiscount.discountType === "PERCENTAGE"
              ? ` (-${appliedDiscount.discountValue}%)`
              : ` (-£${appliedDiscount.discountAmount.toFixed(2)})`}
          </span>
          <button
            onClick={handleRemoveProductDiscount}
            className="text-[10px] text-red-500 hover:text-red-700 underline"
          >
            remove
          </button>
        </div>
      )}

      {/* Buy Now Button */}
      <button
        onClick={handleCheckout}
        disabled={isLoading}
        data-track-button="Product:Buy Now"
        className="w-full bg-primary text-white text-xs font-medium uppercase tracking-wide py-3.5 flex items-center justify-center gap-2 transition-all hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <span className="animate-pulse">Processing...</span>
        ) : (
          <>
            <Icon className="text-xs" />
            {ctaText} - £{displayPrice.toFixed(2)}
            {appliedDiscount && (
              <span className="line-through text-white/60 ml-1">£{product.price.toFixed(2)}</span>
            )}
          </>
        )}
      </button>

      {/* Add to Cart & Wishlist Buttons */}
      <div className="flex gap-2">
        <button
          onClick={handleAddToCart}
          data-track-button="Product:Add to Cart"
          className={`flex-1 border text-xs font-medium uppercase tracking-wide py-3 flex items-center justify-center gap-2 transition-all ${
            isInCart
              ? "border-green-500 text-green-600 bg-green-50"
              : "border-gray-300 text-gray-700 hover:border-primary hover:text-primary"
          }`}
        >
          <FaShoppingCart className="text-xs" />
          {isInCart ? "In Cart" : "Add to Cart"}
        </button>
        <button
          onClick={handleAddToWishlist}
          data-track-button="Product:Toggle Wishlist"
          className={`w-12 border text-xs font-medium flex items-center justify-center transition-all ${
            isInWishlist
              ? "border-red-400 text-red-500 bg-red-50"
              : "border-gray-300 text-gray-700 hover:border-red-400 hover:text-red-500"
          }`}
          title={isInWishlist ? "Remove from wishlist" : "Add to wishlist"}
        >
          {isInWishlist ? <FaHeartBroken /> : <FaHeart />}
        </button>
      </div>

      {error && (
        <div className="border border-red-200 bg-red-50 p-3">
          <p className="text-xs text-red-600">{error}</p>
          <button
            onClick={() => setError(null)}
            className="text-[10px] text-red-400 hover:text-red-600 mt-1"
          >
            Dismiss
          </button>
        </div>
      )}

      <p className="text-[10px] text-gray-400 text-center">
        {productType === "DIGITAL_DOWNLOAD"
          ? "Instant download after purchase"
          : "Secure checkout with Stripe"}
      </p>
    </div>
  );
}
