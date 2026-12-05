"use client";

import {
  Breadcrumb,
  QuantityInputCart,
} from "@/components";
import React, { useState } from "react";
import { FaXmark } from "react-icons/fa6";
import { useProductStore } from "../store/store";
import Link from "next/link";
import toast from "react-hot-toast";
import { getProductImageUrl } from "@/utils/cdn";

const API = process.env.NEXT_PUBLIC_API_BASE_URL;

const CartPage = () => {
  const {
    products,
    removeFromCart,
    calculateTotals,
    total,
    discount,
    discountedTotal,
    applyDiscount,
    removeDiscount,
  } = useProductStore();
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [discountInput, setDiscountInput] = useState("");
  const [discountError, setDiscountError] = useState<string | null>(null);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);

  const handleRemoveItem = (id: string) => {
    removeFromCart(id);
    calculateTotals();
    toast.success("Product removed from the cart");
  };

  const getImageSrc = (imageName: string | undefined) => {
    return getProductImageUrl(imageName);
  };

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
        console.log("[Cart] Discount code rejected:", discountInput, data.error);
        return;
      }

      applyDiscount({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue,
        discountAmount: data.discountAmount,
      });
      setDiscountInput("");
      toast.success("Discount code applied!");
      console.log("[Cart] Discount code applied:", data.code, data.discountAmount);
    } catch (err) {
      console.error("[Cart] Discount validation error:", err);
      setDiscountError("Failed to validate code. Please try again.");
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleRemoveDiscount = () => {
    removeDiscount();
    setDiscountInput("");
    setDiscountError(null);
    toast.success("Discount code removed");
    console.log("[Cart] Discount code removed");
  };

  return (
    <div className="text-black bg-white">
      <div className="max-w-screen-2xl mx-auto px-10 max-sm:px-5">
        <Breadcrumb />
        <h2 className="text-2xl font-bold max-sm:text-xl max-[400px]:text-lg uppercase">
          Cart
        </h2>
        <div className="divider"></div>

        {products.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-gray-500 mb-4">Your cart is empty</p>
            <Link
              href="/shop"
              className="text-sm uppercase tracking-wide hover:underline"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-12 gap-y-8">
            {/* Cart Items */}
            <div className="lg:col-span-7">
              <ul className="divide-y divide-gray-200">
                {products.map((product) => (
                  <li key={product.id} className="flex py-6 gap-4 sm:gap-6">
                    <div className="flex-shrink-0">
                      <img
                        src={getImageSrc(product.image)}
                        alt={product.title}
                        className="w-24 h-24 sm:w-32 sm:h-32 object-cover"
                      />
                    </div>

                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex justify-between">
                        <div>
                          <h3 className="text-sm font-medium">
                            <Link
                              href={`/product/${product.slug || product.id}`}
                              className="hover:underline"
                            >
                              {product.title}
                            </Link>
                          </h3>
                          <p className="mt-1 text-sm font-medium">
                            £{product.price}
                          </p>
                        </div>
                        <button
                          onClick={() => handleRemoveItem(product.id)}
                          type="button"
                          data-track-button="Cart:Remove Item"
                          className="text-gray-400 hover:text-gray-600"
                        >
                          <span className="sr-only">Remove</span>
                          <FaXmark className="h-5 w-5" />
                        </button>
                      </div>

                      <div className="mt-4">
                        <QuantityInputCart product={product} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Order Summary */}
            <div className="lg:col-span-5 pb-8">
              <div className="border border-gray-200 p-6">
                <h3 className="text-sm font-medium uppercase tracking-wide mb-4">
                  Order Summary
                </h3>

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal</span>
                    <span className="font-medium">£{total.toFixed(2)}</span>
                  </div>

                  {discount && (
                    <div className="flex justify-between text-green-600">
                      <span className="flex items-center gap-2">
                        Discount ({discount.code})
                        <button
                          onClick={handleRemoveDiscount}
                          className="text-xs text-red-500 hover:text-red-700 underline"
                        >
                          Remove
                        </button>
                      </span>
                      <span>-£{discount.discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Discount Code Input */}
                {!discount && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <label className="block text-xs font-medium uppercase tracking-wide mb-2 text-gray-600">
                      Discount Code
                    </label>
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
                        placeholder="Enter code"
                        className="flex-1 border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:border-black"
                      />
                      <button
                        onClick={handleApplyDiscount}
                        disabled={isApplyingDiscount || !discountInput.trim()}
                        name="apply_discount_code"
                        className="bg-black text-white text-xs font-medium uppercase tracking-wide px-4 py-2 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isApplyingDiscount ? "..." : "Apply"}
                      </button>
                    </div>
                    {discountError && (
                      <p className="text-red-500 text-xs mt-1">{discountError}</p>
                    )}
                  </div>
                )}

                <div className="border-t border-gray-200 mt-4 pt-4">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Total</span>
                    <span>£{(discount ? discountedTotal : total).toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={async () => {
                    if (isCheckingOut) return;
                    setIsCheckingOut(true);
                    console.log("[Cart] Starting Stripe checkout for", products.length, "item(s)");
                    try {
                      const response = await fetch(`${API}/api/checkout`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          items: products.map((p) => ({
                            id: p.id,
                            title: p.title,
                            price: p.price,
                            image: p.image,
                            amount: p.amount,
                            productType: "DIGITAL_DOWNLOAD",
                          })),
                          discountCode: discount?.code || undefined,
                        }),
                      });
                      if (!response.ok) {
                        const data = await response.json();
                        throw new Error(data.error || "Checkout failed");
                      }
                      const { url } = await response.json();
                      if (url) window.location.href = url;
                    } catch (err: any) {
                      console.error("[Cart] Checkout error:", err);
                      toast.error(err.message || "Checkout failed. Please try again.");
                      setIsCheckingOut(false);
                    }
                  }}
                  disabled={isCheckingOut}
                  data-track-button="Cart:Proceed to Checkout"
                  className="mt-6 block w-full bg-black text-white text-center text-xs font-medium uppercase tracking-wide py-3 hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCheckingOut ? "Processing..." : "Checkout"}
                </button>

                <Link
                  href="/shop"
                  className="mt-3 block w-full text-center text-xs uppercase tracking-wide py-2 hover:underline"
                >
                  Continue Shopping
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CartPage;
