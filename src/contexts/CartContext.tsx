'use client';

import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';

export interface CartItem {
  id: number;
  slug: string;
  name: string;
  brand: string;
  priceMKD: number | null;
  image: string;
  quantity: number;
  nameEN: string;
  nameMK: string;
  maxQuantity: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, amount?: number) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  clearCart: () => void;
  refreshStock: () => Promise<void>;
  cartTotal: number;
  cartCount: number;
  canAddToCart: (id: number, maxQuantity: number) => boolean;
  getCartQuantity: (id: number) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const refreshStock = useCallback(async () => {
    const api = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003').replace(/\/+$/, '');
    const response = await fetch(api + '/api/products', { cache: 'no-store' });
    if (!response.ok) return;
    const products: { id: number; quantity?: number; status: string }[] = await response.json();
    const stock = new Map(products.map(p => [p.id, p.status === 'sold' ? 0 : p.quantity ?? 1]));
    setCart(items => items.map(item => {
      const maxQuantity = stock.get(item.id) ?? 0;
      return { ...item, maxQuantity, quantity: Math.min(maxQuantity, item.quantity || 1) };
    }));
  }, []);

  // Load cart from localStorage on mount
  useEffect(() => {
    const savedCart = localStorage.getItem('etnography-cart');
    if (savedCart) {
      try {
        const items: CartItem[] = JSON.parse(savedCart);
        setCart(items.filter(item => (item.maxQuantity ?? 1) > 0).map(item => {
          const maxQuantity = item.maxQuantity ?? 1;
          return { ...item, maxQuantity, quantity: Math.min(maxQuantity, Math.max(1, Math.trunc(item.quantity) || 1)) };
        }));
      } catch (error) {
        console.error('Failed to parse saved cart:', error);
      }
    }
    setLoaded(true);
  }, []);

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    if (loaded) localStorage.setItem('etnography-cart', JSON.stringify(cart));
  }, [cart, loaded]);

  const addToCart = (item: Omit<CartItem, 'quantity'>, amount = 1) => {
    if (item.maxQuantity < 1 || !Number.isInteger(amount) || amount < 1) return;
    setCart((prevCart) => {
      const existingItem = prevCart.find((i) => i.id === item.id);
      const quantity = Math.min(item.maxQuantity, (existingItem?.quantity ?? 0) + amount);
      const updated = { ...item, quantity };
      return existingItem ? prevCart.map(i => i.id === item.id ? updated : i) : [...prevCart, updated];
    });
  };

  const canAddToCart = (id: number, maxQuantity: number) => {
    const existingItem = cart.find((i) => i.id === id);
    return (existingItem?.quantity ?? 0) < maxQuantity;
  };

  const getCartQuantity = (id: number) => {
    const existingItem = cart.find((i) => i.id === id);
    return existingItem ? existingItem.quantity : 0;
  };

  const removeFromCart = (id: number) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (!Number.isInteger(quantity)) return;
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) => item.id === id ? { ...item, quantity: Math.min(quantity, item.maxQuantity) } : item)
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotal = cart.reduce(
    (total, item) => total + (item.priceMKD ?? 0) * item.quantity,
    0
  );

  const cartCount = cart.length;

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        refreshStock,
        cartTotal,
        cartCount,
        canAddToCart,
        getCartQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
