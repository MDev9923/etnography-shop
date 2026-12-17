'use client';

import { getThreadSize } from '@/lib/threadSize';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { useApp } from '@/lib/context';
import { useCart } from '@/contexts/CartContext';
import { getTranslation } from '@/lib/i18n';
import { formatPrice } from '@/lib/utils';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Instagram,
  Mail,
  Camera,
  Battery,
  HardDrive,
  Film,
  Package,
  Box,
  Zap,
  Cable,
  Plug,
  Radio,
  Maximize2,
  Minimize2,
  CreditCard,
  Link as LinkIcon,
  ShoppingCart,
  Minus,
  Plus,
} from 'lucide-react';

type Product = {
  id: number;
  slug: string;
  name: {
    en: string;
    mk: string;
  };
  brand: string;
  category: string;
  filmDigital: string;
  filmType?: string;
  mount: string;
  condition: string;
  priceMKD: number | null;
  description: {
    en: string;
    mk: string;
  };
  specs: Record<string, unknown>;
  images: string[];
  status?: 'available' | 'sold';
  megapixels?: string | null;
  batteryType?: string | null;
  memoryType?: string | null;
  maxMemoryCapacity?: string | null;
  internalMemory?: string | null;
  includedAccessories?: Array<{
    id: string;
    name_en: string;
    name_mk: string;
    detail: string;
  }>;
  quantity?: number;
};

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003'
).replace(/\/+$/, '');

const imageBackground = {
  backgroundImage: "url('/camera-bg.png')",
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
};

function getAccessoryIcon(accessoryId: string): any {
  const iconMap: Record<string, any> = {
    'memory-card': CreditCard,
    'case': Box,
    'flash': Zap,
    'data-cable': Cable,
    'charger': Plug,
    'battery': Battery,
    'strap': LinkIcon,
    'lens-strap': LinkIcon,
    'film': Film,
    'lens-cap': Minimize2,
    'custom': Package,
  };
  return iconMap[accessoryId] || Package;
}

function getImageUrl(value?: string): string {
  let url = value?.trim() || '';

  if (!url) {
    return '/placeholder-product.jpg';
  }

  // Repair an API URL accidentally prefixed to a complete image URL.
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

export default function ProductPage() {
  const { language } = useApp();
  const { addToCart, updateQuantity, canAddToCart, getCartQuantity } = useCart();
  const params = useParams();
  const slug = params.slug as string;

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [activeTab, setActiveTab] = useState<'specifications' | 'included'>('specifications');
  const [cartQuantity, setCartQuantity] = useState(1);
  const [showConfirm, setShowConfirm] = useState(false);

  const product = allProducts.find(
    (item) => String(item.slug) === slug
  );

  const maxQuantity = product?.quantity ?? 1;
  const cartQuantityInCart = product ? getCartQuantity(product.id) : 0;
  const canAdd = product ? canAddToCart(product.id, maxQuantity) : false;

  // Reset cart quantity when product changes
  useEffect(() => {
    if (product) {
      setCartQuantity(1);
    }
  }, [product?.id]);

  useEffect(() => {
    let active = true;

    async function fetchProducts() {
      try {
        const response = await fetch(`${API_URL}/api/products`);

        if (!response.ok) {
          throw new Error(
            `Failed to fetch products: ${response.status}`
          );
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
          throw new Error('Invalid products response');
        }

        if (active) {
          setAllProducts(data);
        }
      } catch (error) {
        console.error('Failed to fetch products:', error);

        try {
          const localProducts = (
            await import('@/data/products.json')
          ).default;

          if (active) {
            setAllProducts(localProducts as unknown as Product[]);
          }
        } catch (fallbackError) {
          console.error(
            'Failed to load local products:',
            fallbackError
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchProducts();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setCurrentImageIndex(0);
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <p className="text-center text-gray-900">
            {language === 'en'
              ? 'Loading product...'
              : 'Се вчитува производот...'}
          </p>
        </main>

        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              {language === 'en'
                ? 'Product Not Found'
                : 'Производот не е пронајден'}
            </h1>

            <p className="text-gray-600">
              {language === 'en'
                ? 'The product you are looking for does not exist.'
                : 'Производот што го барате не постои.'}
            </p>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  const isSold = product.status === 'sold';

  const price = product.priceMKD;

  const formattedPrice = formatPrice(price ?? 0);

  const productName =
    product.name[language] || product.name.en || product.brand;

  const description =
    product.description?.[language] ||
    product.description?.en ||
    '';

  const conditionText = getTranslation(
    language,
    `catalog.conditions.${product.condition.replace(/-([a-z])/g, (_, c) => c.toUpperCase()).replace(/\s+/g, '')}`
  ) || product.condition;

  const categoryText = getTranslation(
    language,
    `catalog.categories.${product.category}`
  );

  const categoryFilterUrl = `/catalog?category=${product.category}`;
  const threadSize = getThreadSize(product);

  const typeText = product.filmDigital
    ? getTranslation(
        language,
        `catalog.types.${product.filmDigital}`
      )
    : '';

  const typeFilterUrl = product.filmDigital ? `/catalog?type=${product.filmDigital}` : '';

  const validImages = (product.images || []).filter(
    (image) =>
      typeof image === 'string' && image.trim().length > 0
  );

  const images = validImages.length
    ? validImages.map(getImageUrl)
    : ['/placeholder-product.jpg'];

  const safeIndex = Math.min(
    currentImageIndex,
    images.length - 1
  );

  const currentImage = images[safeIndex];

  const nextImage = () => {
    setCurrentImageIndex(
      (previous) => (previous + 1) % images.length
    );
  };

  const prevImage = () => {
    setCurrentImageIndex(
      (previous) =>
        (previous - 1 + images.length) % images.length
    );
  };

  const handleInstagramDM = () => {
    window.open(
      'https://ig.me/m/_etnography',
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleEmailOrder = () => {
    const subject = encodeURIComponent(
      `Order Inquiry - ${productName}`
    );

    const body = encodeURIComponent(
      [
        getTranslation(language, 'common.hello'),
        '',
        language === 'en'
          ? `I'm interested in purchasing: ${productName}${
              product.brand ? ` (${product.brand})` : ''
            }`
          : `Заинтересиран сум за купување: ${productName}${
              product.brand ? ` (${product.brand})` : ''
            }`,
        `Product ID: ${product.id}`,
        `URL: ${window.location.href}`,
        '',
        language === 'en'
          ? 'Please let me know about availability and payment options.'
          : 'Ве молам известете ме за достапност и детали за плаќање.',
      ].join('\n')
    );

    const gmailUrl =
      'https://mail.google.com/mail/?view=cm&fs=1' +
      '&to=etnography35mk%40gmail.com' +
      `&su=${subject}` +
      `&body=${body}`;

    window.open(
      gmailUrl,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          type="button"
          onClick={() => window.history.back()}
          className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-8"
        >
          <ArrowLeft className="h-5 w-5" />

          <span>
            {getTranslation(language, 'common.back')}
          </span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Image gallery */}
          <div className="min-w-0 space-y-4">
            {/* Main image */}
            <div
className="relative aspect-square w-full bg-white rounded-lg border border-gray-200 overflow-hidden bg-[position:center_calc(50%_-_15px)] sm:bg-[position:center_calc(50%_-_20px)]"              style={imageBackground}
            >
              <img
                key={currentImage}
                src={currentImage}
                alt={productName}
                className="absolute inset-0 block w-full h-full object-contain object-center p-4 sm:p-6"
                onError={(event) => {
                  const image = event.currentTarget;

                  if (
                    image.dataset.fallbackApplied === 'true'
                  ) {
                    return;
                  }

                  image.dataset.fallbackApplied = 'true';
                  image.src = '/placeholder-product.jpg';
                }}
              />

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={prevImage}
                    className="absolute z-10 left-3 sm:left-4 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-sm hover:bg-white transition-colors"
                    aria-label={
                      language === 'en'
                        ? 'Previous image'
                        : 'Претходна слика'
                    }
                  >
                    <ChevronLeft className="h-6 w-6 text-gray-800" />
                  </button>

                  <button
                    type="button"
                    onClick={nextImage}
                    className="absolute z-10 right-3 sm:right-4 top-1/2 -translate-y-1/2 bg-white/90 p-2 rounded-full shadow-sm hover:bg-white transition-colors"
                    aria-label={
                      language === 'en'
                        ? 'Next image'
                        : 'Следна слика'
                    }
                  >
                    <ChevronRight className="h-6 w-6 text-gray-800" />
                  </button>
                </>
              )}
            </div>

            {/* Bottom thumbnails */}
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-2">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={`${image}-${index}`}
                    onClick={() =>
                      setCurrentImageIndex(index)
                    }
                    className={`relative flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 bg-white bg-center ${
                      index === safeIndex
                        ? 'border-blue-500'
                        : 'border-gray-200'
                    }`}
                    style={imageBackground}
                    aria-label={
                      language === 'en'
                        ? `View image ${index + 1}`
                        : `Прикажи слика ${index + 1}`
                    }
                    aria-pressed={index === safeIndex}
                  >
                    <img
                      src={image}
                      alt={`${productName} ${index + 1}`}
                      className="block w-full h-full object-contain object-center p-2"
                      onError={(event) => {
                        const thumbnail =
                          event.currentTarget;

                        if (
                          thumbnail.dataset
                            .fallbackApplied === 'true'
                        ) {
                          return;
                        }

                        thumbnail.dataset.fallbackApplied =
                          'true';
                        thumbnail.src =
                          '/placeholder-product.jpg';
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product information */}
          <div className="min-w-0 space-y-6">
            <div>
              <div className="flex items-center flex-wrap gap-x-2 gap-y-1 mb-2">
                <Link href={`/catalog?brand=${product.brand}`} className="text-sm text-gray-500 hover:text-blue-600 hover:underline">
                  {product.brand}
                </Link>

                <span className="text-gray-300">•</span>

                <Link href={categoryFilterUrl} className="text-sm text-gray-500 hover:text-blue-600 hover:underline">
                  {categoryText}
                </Link>

                {typeText && (
                  <>
                    <span className="text-gray-300">
                      •
                    </span>

                    <Link href={typeFilterUrl} className="text-sm text-gray-500 hover:text-blue-600 hover:underline">
                      {typeText}
                    </Link>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
                {product.brand} • {productName}
              </h1>

              <div className="flex items-center justify-between flex-wrap gap-3 mb-4">
                <div>
                  <span className="text-3xl font-bold text-gray-900">
                    {formattedPrice}
                  </span>
                  {(product.quantity ?? 1) > 1 && (
                    <span className="ml-2 text-sm text-gray-500">
                      ({product.quantity} {getTranslation(language, 'catalog.common.available').toLowerCase()})
                    </span>
                  )}
                </div>

                <div className="flex items-center flex-wrap gap-2">
                  <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    {conditionText}
                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-sm font-medium ${
                      isSold
                        ? 'bg-red-600 text-white'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {isSold
                      ? language === 'en'
                        ? 'Sold'
                        : 'Продадено'
                      : language === 'en'
                        ? 'Available'
                        : 'Достапно'}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {getTranslation(
                  language,
                  'product.description'
                )}
              </h3>

              <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                {description}
              </p>
            </div>

            <div>
              {/* Tab Navigation */}
              <div className="border-b border-gray-200 mb-4">
                <nav className="flex space-x-8" aria-label="Tabs">
                  <button
                    type="button"
                    onClick={() => setActiveTab('specifications')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'specifications'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                    aria-selected={activeTab === 'specifications'}
                    role="tab"
                  >
                    {getTranslation(language, 'product.specifications')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('included')}
                    className={`py-2 px-1 border-b-2 font-medium text-sm ${
                      activeTab === 'included'
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                    aria-selected={activeTab === 'included'}
                    role="tab"
                  >
                    {getTranslation(language, 'product.whatsIncluded')}
                  </button>
                </nav>
              </div>

              {/* Specifications Tab */}
              {activeTab === 'specifications' && (
                <div className="bg-gray-50 rounded-lg p-4 sm:p-6" role="tabpanel">
                  <dl className="space-y-3">
                    {/* Condition */}
                    <div className="flex items-start gap-3">
                      <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                        <Box className="h-4 w-4 flex-shrink-0" />
                        {getTranslation(language, 'product.condition')}
                      </dt>
                      <dd className="text-sm text-gray-900 font-medium break-words">
                        {conditionText}
                      </dd>
                    </div>

                    {/* Megapixels (digital only) */}
                    {product.filmDigital === 'digital' && product.megapixels && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <Camera className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.megapixels')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {product.megapixels} MP
                        </dd>
                      </div>
                    )}

                    {/* Battery Type */}
                    {product.batteryType && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <Battery className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.batteryType')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {product.batteryType}
                        </dd>
                      </div>
                    )}

                    {/* Memory Type (digital only) */}
                    {product.filmDigital === 'digital' && product.memoryType && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <CreditCard className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.memoryType')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {product.memoryType}
                        </dd>
                      </div>
                    )}

                    {/* Max Memory Capacity (digital only) */}
                    {product.filmDigital === 'digital' && product.maxMemoryCapacity && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <Maximize2 className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.maxMemoryCapacity')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {product.maxMemoryCapacity}
                        </dd>
                      </div>
                    )}

                    {/* Internal Memory (digital only) */}
                    {product.filmDigital === 'digital' && product.internalMemory && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <HardDrive className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.internalMemory')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {product.internalMemory}
                        </dd>
                      </div>
                    )}

                    {/* Film Format (analog only) */}
                    {product.filmDigital === 'film' && product.filmType && (
                      <div className="flex items-start gap-3">
                        <dt className="flex items-center gap-2 text-sm font-medium text-gray-500 min-w-0">
                          <Film className="h-4 w-4 flex-shrink-0" />
                          {getTranslation(language, 'product.filmFormat')}
                        </dt>
                        <dd className="text-sm text-gray-900 font-medium break-words">
                          {(() => {
                            const keyMap: Record<string, string> = {
                              '35mm': 'mm35',
                              '120': 'mm120',
                              'super-8': 'super8',
                              '35mm-color': 'mm35Color',
                              '35mm-bw': 'mm35BW',
                              '120-color': 'mm120Color',
                              '120-bw': 'mm120BW',
                              'aps': 'aps',
                              '110': 'mm110',
                              '110-color': 'mm110Color',
                              '110-bw': 'mm110BW',
                              'polaroid-sx70': 'polaroidSX70',
                              'polaroid-600': 'polaroid600',
                              'polaroid-itype': 'polaroidIType',
                              'instax-mini': 'instaxMini',
                              'instax-square': 'instaxSquare',
                              'instax-wide': 'instaxWide',
                              'xiaomi-zink': 'xiaomiZink',
                            };
                            const translationKey = keyMap[product.filmType] || product.filmType;
                            return getTranslation(language, `catalog.filmTypes.${translationKey}`) || product.filmType;
                          })()}
                        </dd>
                      </div>
                    )}

                    {/* Legacy specs */}
                    {Object.entries(product.specs ?? {}).map(([key, value]) => {
                      // Skip if it's condition (already shown) or film type (already shown)
                      if (key.toLowerCase() === 'condition' || key.toLowerCase() === 'filmtype' || key.toLowerCase() === 'film_type') {
                        return null;
                      }
                      return (
                        <div key={key} className="flex items-start gap-3">
                          <dt className="min-w-0 text-sm font-medium text-gray-500 capitalize break-words">
                            {key === 'threadSize' && threadSize
                              ? getTranslation(language, 'catalog.filterBy.threadSize')
                              : key.replace(/([A-Z])/g, ' $1').trim()}
                          </dt>
                          <dd className="text-sm text-gray-900 font-medium break-words">
                            {key === 'threadSize' && threadSize ? `Ø${threadSize} mm` : String(value)}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              )}

              {/* What's Included Tab */}
              {activeTab === 'included' && (
                <div className="bg-gray-50 rounded-lg p-4 sm:p-6" role="tabpanel">
                  {product.includedAccessories && product.includedAccessories.length > 0 ? (
                    <ul className="space-y-3">
                      {product.includedAccessories.map((accessory) => {
                        const Icon = getAccessoryIcon(accessory.id);
                        const name = accessory.id === 'custom'
                          ? (language === 'en' ? accessory.name_en : accessory.name_mk)
                          : getTranslation(language, `product.accessories.${accessory.id}`);

                        return (
                          <li key={accessory.id} className="flex items-start gap-3">
                            <Icon className="h-5 w-5 flex-shrink-0 text-gray-600 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">
                                {name}
                              </p>
                              {accessory.detail && (
                                <p className="text-sm text-gray-500">
                                  {accessory.detail}
                                </p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-500 italic">
                      {getTranslation(language, 'product.noAccessories')}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Quantity Selector */}
            {(product.quantity ?? 1) > 1 && (
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {getTranslation(language, 'common.quantity')}
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCartQuantity(Math.max(1, cartQuantity - 1))}
                    disabled={cartQuantity <= 1}
                    className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min="1"
                    max={product.quantity}
                    value={cartQuantity}
                    onChange={(e) => {
                      const val = Math.min(product.quantity ?? 1, Math.max(1, Number(e.target.value)));
                      setCartQuantity(val);
                    }}
                    className="w-20 text-center border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
                  />
                  <button
                    type="button"
                    onClick={() => setCartQuantity(Math.min(product.quantity ?? 1, cartQuantity + 1))}
                    disabled={cartQuantity >= (product.quantity ?? 1)}
                    className="w-10 h-10 rounded-lg border border-gray-300 flex items-center justify-center hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed text-gray-900"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleInstagramDM}
                disabled={isSold}
                className={`flex-1 px-4 py-2 rounded-lg font-semibold transition-all duration-200 flex items-center justify-center gap-2 ${
                  isSold
                    ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                    : 'bg-gradient-to-r from-primary to-accent text-primary-foreground hover:from-accent hover:to-primary'
                }`}
              >
                <Instagram className="h-4 w-4" />

                <span>
                  {isSold
                    ? language === 'en'
                      ? 'Sold'
                      : 'Продадено'
                    : language === 'en'
                      ? 'DM for Info'
                      : 'Порака за Информации'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (canAdd) {
                    setShowConfirm(true);
                  }
                }}
                disabled={isSold || !canAdd}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingCart className="h-4 w-4" />
                <span>{getTranslation(language, 'common.addToCart')}</span>
              </button>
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
                      productName: product.name[language] || product.name.en,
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
                          name: product.name[language] || product.name.en,
                          nameEN: product.name.en,
                          nameMK: product.name.mk,
                          brand: product.brand,
                          priceMKD: product.priceMKD,
                          image: product.images?.[0] ? getImageUrl(product.images[0]) : '/placeholder-product.jpg',
                          maxQuantity,
                        });
                        // If quantity > 1, update it
                        if (cartQuantity > 1) {
                          updateQuantity(product.id, cartQuantity);
                        }
                        setShowConfirm(false);
                      }}
                      className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                    >
                      {getTranslation(language, 'common.confirm')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Instagram className="h-5 w-5 flex-shrink-0 text-primary mt-0.5" />

                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-1">
                    {getTranslation(language, 'common.howToPurchase')}
                  </h4>

                  <p className="text-sm text-muted-foreground">
                    {language === 'en'
                      ? 'Contact us via Instagram (@_etnography), or click “Email for Order” to open a prepared message in Gmail. We will respond with availability and payment details.'
                      : 'Контактирајте нè преку Instagram (@_etnography), или кликнете на „Е-пошта за Нарачка“ за да отворите подготвена порака во Gmail. Ќе одговориме со информации за достапност и детали за плаќање.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
