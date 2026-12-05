"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FaXmark, FaTrash } from "react-icons/fa6";
import { FaShoppingCart } from "react-icons/fa";
import { useProductStore } from "@/app/store/store";
import { getProductImageUrl } from "@/utils/cdn";

const API = process.env.NEXT_PUBLIC_API_BASE_URL;

const CartSidebar = () => {
  const {
    products,
    total,
    allQuantity,
    sidebarOpen,
    closeSidebar,
    removeFromCart,
    calculateTotals,
    discount,
    discountedTotal,
    applyDiscount,
    removeDiscount,
  } = useProductStore();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

  const handleApplyDiscount = async () => {
    if (!discountInput.trim()) return;
    setIsApplyingDiscount(true);
    setDiscountError(null);

    try {
      const response = await fetch(`${API}/api/discount-codes/validate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: discountInput.trim(),
          subtotal: total,
          productIds: products.map((p) => p.id),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setDiscountError(data.error || "Invalid discount code");
        console.log("[CartSidebar] Discount code rejected:", discountInput, data.error);
        return;
      }

      applyDiscount({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discountAmount: data.discountAmount,
      });
      setDiscountInput("");
      console.log("[CartSidebar] Discount code applied:", data.code, data.discountAmount);
    } catch (err) {
      console.error("[CartSidebar] Discount validation error:", err);
      setDiscountError("Failed to validate code");
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    removeDiscount();
    setDiscountInput("");
    setDiscountError(null);
    console.log("[CartSidebar] Discount code removed");
  };

  // Lock body scroll when sidebar is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  // Close on escape key
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeSidebar();
    };
    if (sidebarOpen) {
      window.addEventListener("keydown", handleEsc);
    }
    return () => window.removeEventListener("keydown", handleEsc);
  }, [sidebarOpen, closeSidebar]);

  const handleRemove = (id: string) => {
    console.log("[CartSidebar] Removing item:", id);
    removeFromCart(id);
    calculateTotals();
  };

  const handleCheckout = async () => {
    if (products.length === 0 || isCheckingOut) return;

    setIsCheckingOut(true);
    console.log("[CartSidebar] Starting Stripe checkout for", products.length, "item(s)");

    try {
      const items = products.map((p) => ({
        id: p.id,
        title: p.title,
        price: p.price,
        image: p.image,
        amount: p.amount,
        productType: "DIGITAL_DOWNLOAD",
      }));

      const response = await fetch(`${API}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, discountCode: discount?.code || undefined }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Checkout failed");
      }

      const { url } = await response.json();
      if (url) {
        console.log("[CartSidebar] Redirecting to Stripe Checkout");
        window.location.href = url;
      }
    } catch (err: any) {
      console.error("[CartSidebar] Checkout error:", err);
      // Fallback to cart page if Stripe checkout fails
      closeSidebar();
      window.location.href = "/cart";
    } finally {
      setIsCheckingOut(false);
    }
  };

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 bg-black/50 z-[9998] transition-opacity duration-300 ${
          sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={closeSidebar}
        aria-hidden="true"
      />

      {/* Sidebar panel */}
      <div
        className={`fixed top-0 right-0 h-full w-full max-w-md bg-white z-[9999] shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
          sidebarOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-label="Shopping cart"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FaShoppingCart className="text-gray-700" />
            <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-900">
              Your Cart ({allQuantity})
            </h2>
          </div>
          <button
            onClick={closeSidebar}
            className="p-1 text-gray-400 hover:text-gray-700 transition-colours"
            aria-label="Close cart"
          >
            <FaXmark className="w-5 h-5" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <FaShoppingCart className="text-4xl text-gray-300 mb-4" />
              <p className="text-sm text-gray-500 mb-2">Your cart is empty</p>
              <button
                onClick={closeSidebar}
                className="text-xs text-primary underline underline-offset-2 hover:text-primary-dark"
              >
                Continue shopping
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {products.map((product) => (
                <li
                  key={product.id}
                  className="flex gap-4 pb-4 border-b border-gray-100 last:border-0"
                >
                  {/* Product image */}
                  <div className="flex-shrink-0">
                    <img
                      src={getProductImageUrl(product.image)}
                      alt={product.title}
                      className="w-20 h-20 object-cover rounded"
                    />
                  </div>

                  {/* Product details */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-medium text-gray-900 truncate">
                      {product.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">
                      Qty: {product.amount}
                    </p>
                    <p className="text-sm font-semibold text-gray-900 mt-1">
                      £{(product.price * product.amount).toFixed(2)}
                    </p>
                  </div>

                  {/* Remove button */}
                  <button
                    onClick={() => handleRemove(product.id)}
                    className="flex-shrink-0 p-1.5 text-gray-300 hover:text-red-500 transition-colours self-start"
                    aria-label={`Remove ${product.title}`}
                  >
                    <FaTrash className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Footer with totals and CTA */}
        {products.length > 0 && (
          <div className="border-t border-gray-200 px-6 py-4 space-y-3">
            {/* Subtotal */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600">Subtotal</span>
              <span className={`text-sm font-semibold text-gray-900 ${discount ? "line-through text-gray-400" : "text-lg"}`}>
                £{total.toFixed(2)}
              </span>
            </div>

            {/* Discount applied */}
            {discount && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-green-600 flex items-center gap-1">
                  {discount.code}
                  <button
                    onClick={handleRemoveDiscount}
                    className="text-[10px] text-red-500 hover:text-red-700 underline ml-1"
                  >
                    remove
                  </button>
                </span>
                <span className="text-lg font-semibold text-gray-900">
                  £{discountedTotal.toFixed(2)}
                </span>
              </div>
            )}

            {/* Discount code input */}
            {!discount && (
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
                      if (e.key === "Enter") handleApplyDiscount();
                    }}
                    placeholder="Discount code"
                    className="flex-1 border border-gray-300 px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-black"
                  />
                  <button
                    onClick={handleApplyDiscount}
                    disabled={isApplyingDiscount || !discountInput.trim()}
                    name="apply_discount_code_sidebar"
                    className="bg-black text-white text-[10px] font-medium uppercase tracking-wide px-3 py-2 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isApplyingDiscount ? "..." : "Apply"}
                  </button>
                </div>
                {discountError && (
                  <p className="text-red-500 text-[10px] mt-1">{discountError}</p>
                )}
              </div>
            )}

            {/* Checkout button - goes to Stripe */}
            <button
              onClick={handleCheckout}
              disabled={isCheckingOut}
              data-track-button="CartSidebar:Checkout"
              className="block w-full bg-primary text-white text-center text-xs font-medium uppercase tracking-wide py-3.5 hover:bg-primary/90 transition-colours disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCheckingOut ? (
                <span className="animate-pulse">Processing...</span>
              ) : (
                "Checkout"
              )}
            </button>

            {/* View cart link */}
            <Link
              href="/cart"
              onClick={closeSidebar}
              data-track-button="CartSidebar:View Cart"
              className="block w-full text-center text-xs uppercase tracking-wide py-2 text-gray-600 hover:text-gray-900 hover:underline transition-colours"
            >
              View Cart
            </Link>
          </div>
        )}
      </div>
    </>
  );
};

export default CartSidebar;
