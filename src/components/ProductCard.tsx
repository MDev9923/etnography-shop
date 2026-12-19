'use client';

import { getThreadSize } from '@/lib/threadSize';

import Link from 'next/link';
import { useApp } from '@/lib/context';
import { useCart } from '@/contexts/CartContext';
import { getTranslation } from '@/lib/i18n';
import { formatPrice } from '@/lib/utils';
import { Eye, ShoppingCart } from 'lucide-react';
import { useState } from 'react';

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003'
).replace(/\/+$/, '');

function getImageUrl(value?: string): string {
  let url = value?.trim() || '';

  if (!url) {
    return '/placeholder-product.jpg';
  }

  // Repair URLs containing the API URL before a complete image URL.
  while (
    url.startsWith(API_URL) &&
    /^https?:\/\//i.test(url.slice(API_URL.length))
  ) {
    url = url.slice(API_URL.length);
  }

  if (/^https?:\/\//i.test(url)) {
    return url;
  }

  if (url.startsWith('/uploads/') || url.startsWith('uploads/')) {
    return `${API_URL}/${url.replace(/^\/+/, '')}`;
  }

  return url;
}

interface Product {
  id: number;
  slug: string;
  name: {
    en: string;
    mk: string;
  };
  brand: string;
  category: string;
  status?: 'available' | 'sold';
  condition: string;
  priceMKD: number | null;
  description: {
    en: string;
    mk: string;
  };
  specs: Record<string, unknown>;
  images: string[];
  quantity?: number;
  ordered?: boolean;
  filmDigital?: string;
  mount?: string;
}

interface ProductCardProps {
  product: Product;
  showConditionBadge?: boolean;
}

export function ProductCard({
  product,
  showConditionBadge = true,
}: ProductCardProps) {
  const { language } = useApp();
  const { addToCart, canAddToCart, getCartQuantity } = useCart();
  const [showConfirm, setShowConfirm] = useState(false);

  const price = product.priceMKD;

  const formattedPrice = formatPrice(price ?? 0);

  const productName =
    product.name[language] || product.name.en || product.brand;

  const conditionText = getTranslation(
    language,
    `catalog.conditions.${product.condition.replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace(/\s+/g, '')}`
  ) || product.condition;

  const availableText = getTranslation(language, 'catalog.common.available');
  const soldText = getTranslation(language, 'catalog.common.sold');

  const isSold = product.status === 'sold';
  const imageUrl = getImageUrl(product.images?.[0]);
  const threadSize = getThreadSize(product);
  const productUrl = `/product/${product.slug}`;

  const maxQuantity = product.quantity ?? 1;
  const cartQuantity = getCartQuantity(product.id);
  const canAdd = canAddToCart(product.id, maxQuantity);

  return (
    <div className="bg-neutral-950 rounded-lg border border-neutral-700 shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300 flex flex-col">
      <Link href={productUrl} className="block">
        <div className="group relative aspect-[4/3] overflow-hidden bg-white bg-[url('/camera-bg.png')] bg-cover bg-center">
          <img
            key={imageUrl}
            src={imageUrl}
            alt={productName}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-contain p-3 transition-transform duration-300 ease-out group-hover:scale-105"
            onError={(event) => {
              const image = event.currentTarget;

              if (image.dataset.fallbackApplied === 'true') {
                return;
              }

              image.dataset.fallbackApplied = 'true';
              image.src = '/placeholder-product.jpg';
            }}
          />

          {showConditionBadge && (
            <div className="absolute z-10 top-2 left-2 bg-white/90 px-2 py-1 rounded text-xs font-medium text-gray-700">
              {conditionText}
            </div>
          )}

          <div
            className={`absolute z-10 top-2 right-2 px-2 py-1 rounded text-xs font-semibold ${
              product.ordered ? 'bg-amber-400 text-gray-950' : isSold
                ? 'bg-red-600 text-white'
                : 'bg-green-100 text-green-800'
            }`}
          >
            {product.ordered ? (language === 'mk' ? 'Нарачано' : 'Ordered') : isSold ? soldText : availableText}
          </div>
        </div>
      </Link>

      <div
        className="p-3 flex flex-col flex-1 bg-cover bg-center"
        style={{ backgroundImage: "linear-gradient(rgb(7 7 7 / 70%), rgb(7 7 7 / 70%)), url('/market-bg.jpg')" }}
      >
        <div className="mb-2">
          <Link href={productUrl}>
            <h3 className="text-base font-semibold text-white line-clamp-2 hover:text-red-300 transition-colors">
              {productName}
            </h3>
          </Link>
          <span className="text-xs text-neutral-300">{product.brand}</span>
        </div>

        {/* Short specs row */}
        <div className="mb-3 flex flex-wrap gap-2 text-xs text-neutral-200">
          {threadSize && (
            <span className="bg-white/10 px-2 py-0.5 rounded">Ø{threadSize} mm</span>
          )}
          {(() => {
            const filmType = product.specs?.filmType;
            if (filmType && typeof filmType === 'string') {
              return (
                <span className="bg-white/10 px-2 py-0.5 rounded">
                  {String(getTranslation(language, `catalog.filmTypes.${filmType.replace(/-/g, '')}`) || filmType)}
                </span>
              );
            }
            return null;
          })()}
          {(() => {
            const filmDigital = product.filmDigital;
            if (filmDigital && typeof filmDigital === 'string') {
              return (
                <span className="bg-white/10 px-2 py-0.5 rounded">
                  {String(getTranslation(language, `catalog.types.${filmDigital}`) || filmDigital)}
                </span>
              );
            }
            return null;
          })()}
          {(() => {
            const mount = product.mount;
            if (mount && typeof mount === 'string' && mount !== 'N/A') {
              return (
                <span className="bg-white/10 px-2 py-0.5 rounded">
                  {mount}
                </span>
              );
            }
            return null;
          })()}
        </div>

        <div className="mt-auto">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-lg font-bold text-white">
              {formattedPrice}
            </span>

            {(product.quantity ?? 1) > 1 && (
              <span className="text-xs text-gray-400">
                Qty: {product.quantity}
              </span>
            )}
          </div>

          {!isSold && !product.ordered && (
            <button
              onClick={() => {
                if (canAdd) {
                  setShowConfirm(true);
                }
              }}
              disabled={!canAdd}
              className={`w-full px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors duration-200 text-sm ${
                canAdd
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-gray-300 text-gray-900 font-semibold cursor-not-allowed'
              }`}
            >
              <ShoppingCart className="h-4 w-4" />
              <span>
                {getTranslation(language, 'common.addToCart')}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Confirm Add to Cart Modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h3 className="text-lg font-semibold mb-2">
              {getTranslation(language, 'common.addToCart')}
            </h3>
            <p className="text-gray-600 mb-4">
              {getTranslation(language, 'common.addToCartConfirm', {
                productName: productName,
              })}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
              >
                {getTranslation(language, 'common.cancel')}
              </button>
              <button
                onClick={() => {
                  addToCart({
                    id: product.id,
                    slug: product.slug,
                    name: productName,
                    brand: product.brand,
                    priceMKD: product.priceMKD,
                    image: imageUrl,
                    nameEN: product.name.en,
                    nameMK: product.name.mk,
                    maxQuantity,
                  });
                  setShowConfirm(false);
                }}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                {getTranslation(language, 'common.confirm')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
