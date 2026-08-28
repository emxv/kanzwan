/**
 * Framework-agnostic (no "use client"/"use server") so it can be imported
 * from both the client cart store and the server checkout action without
 * pulling either boundary's runtime into the other.
 */
export const MAX_CART_ITEMS = 9;
