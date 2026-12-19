'use client';

import { watchStock } from '@/lib/watchStock';

import { getThreadSize } from '@/lib/threadSize';

import { useState, useEffect, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { ProductCard } from '@/components/ProductCard';
import { useApp } from '@/lib/context';
import { getTranslation } from '@/lib/i18n';
import { Filter, X, ChevronDown, RotateCcw } from 'lucide-react';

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
  status?: 'available' | 'sold';
  mount: string;
  condition: string;
  priceMKD: number | null;
  description: {
    en: string;
    mk: string;
  };
  specs: Record<string, any>;
  images: string[];
};

const initialFilters = {
  brand: '',
  category: '',
  filmDigital: '',
  filmType: '',
  mount: '',
  threadSize: '',
  condition: '',
  minPrice: '',
  maxPrice: '',
  search: '',
  showSold: false,
};

function CatalogContent() {
  const { language } = useApp();
  const searchParams = useSearchParams();

  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [sortBy, setSortBy] = useState('newest');

  // Sync search query from URL
  useEffect(() => {
    const searchQuery = searchParams.get('search');
    if (searchQuery) {
      setFilters((prev) => ({ ...prev, search: searchQuery }));
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchProducts = async (background = false) => {
      try {
        const apiUrl =
          process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3003';

        const response = await fetch(`${apiUrl}/api/products`, { cache: 'no-store' });

        if (!response.ok) {
          throw new Error('Failed to fetch products');
        }

        const data = await response.json();
        setAllProducts(data);
      } catch (error) {
        console.error('Failed to fetch products:', error);
        if (background) return;

        const localProducts = (await import('@/data/products.json')).default;
        setAllProducts(localProducts as unknown as Product[]);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
    return watchStock(() => fetchProducts(true));
  }, []);

  const uniqueBrands = useMemo(
    () => Array.from(new Set(allProducts.map((product) => product.brand))),
    [allProducts]
  );

  const availableThreadSizes = useMemo(
    () => Array.from(new Set(allProducts.map(getThreadSize).filter(Boolean)))
      .sort((a, b) => Number(a) - Number(b)),
    [allProducts]
  );

  const uniqueMounts = useMemo(
    () =>
      Array.from(
        new Set(
          allProducts
            .map((product) => product.mount)
            .filter((mount) => mount !== 'N/A')
        )
      ),
    [allProducts]
  );

  const filteredAndSortedProducts = useMemo(() => {
    const filtered = allProducts.filter((product) => {
      if (
        filters.search &&
        !product.name[language]
          .toLowerCase()
          .includes(filters.search.toLowerCase()) &&
        !product.brand
          .toLowerCase()
          .includes(filters.search.toLowerCase())
      ) {
        return false;
      }

      const isSold = product.status === 'sold';

      if (!filters.showSold && isSold) {
        return false;
      }

      const selectedPrice =
        product.priceMKD;

      if (filters.brand && product.brand !== filters.brand) return false;
      if (filters.category && product.category !== filters.category) return false;
      const productType = product.filmDigital === 'film' ? 'analog' : product.filmDigital;
      if (filters.filmDigital && productType !== filters.filmDigital) {
        return false;
      }
      if (filters.filmType && product.filmType !== filters.filmType) return false;
      if (filters.mount && product.mount !== filters.mount) return false;
      if (filters.threadSize && getThreadSize(product) !== filters.threadSize) return false;
      if (filters.condition && product.condition !== filters.condition) {
        return false;
      }

      if (
        filters.minPrice &&
        selectedPrice !== null &&
        selectedPrice < Number(filters.minPrice)
      ) {
        return false;
      }

      if (
        filters.maxPrice &&
        selectedPrice !== null &&
        selectedPrice > Number(filters.maxPrice)
      ) {
        return false;
      }

      return true;
    });

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'priceLowHigh':
          return (
            (a.priceMKD ??
              Number.POSITIVE_INFINITY) -
            (b.priceMKD ??
              Number.POSITIVE_INFINITY)
          );

        case 'priceHighLow':
          return (
            (b.priceMKD ??
              Number.NEGATIVE_INFINITY) -
            (a.priceMKD ??
              Number.NEGATIVE_INFINITY)
          );

        case 'oldest':
          return a.id - b.id;

        case 'newest':
        default:
          return b.id - a.id;
      }
    });

    return filtered;
  }, [allProducts, filters, sortBy, language]);

  const clearFilters = () => {
    setFilters({ ...initialFilters });
  };

  const hasActiveFilters = Object.values(filters).some(Boolean);

  // JSX variable keeps inputs mounted when filter state changes.
  const filterSidebar = (
    <div className="bg-card p-6 rounded-lg shadow-md border-border relative overflow-hidden">
      <div className="relative z-10">
        <button
          type="button"
          onClick={clearFilters}
          disabled={!hasActiveFilters}
          className="mb-5 flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-white/20 bg-white/5 px-3 py-2 text-sm font-medium text-white transition-colors enabled:hover:border-red-400/60 enabled:hover:bg-red-500/10 enabled:hover:text-red-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:border-border disabled:bg-transparent disabled:text-neutral-400"
        >
          <RotateCcw aria-hidden="true" className="h-4 w-4" />
          {getTranslation(language, 'catalog.clearFilters')}
        </button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'common.search')}
        </label>

        <input
          type="text"
          value={filters.search}
          onChange={(e) => {
            const value = e.target.value;
            setFilters((prev) => ({ ...prev, search: value }));
          }}
          className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground placeholder:text-muted-foreground"
          placeholder={getTranslation(language, 'common.search')}
        />
      </div>

      {/* Brand Filter */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'catalog.filterBy.brand')}
        </label>

        <select
          value={filters.brand}
          onChange={(e) => {
            const value = e.target.value;
            setFilters((prev) => ({ ...prev, brand: value }));
          }}
          className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
        >
          <option value="">
            {getTranslation(language, 'catalog.common.allBrands')}
          </option>

          {uniqueBrands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </div>

      {/* Category Filter */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'catalog.filterBy.category')}
        </label>

        <select
          value={filters.category}
          onChange={(e) => {
            const value = e.target.value;
            setFilters((prev) => ({
              ...prev,
              category: value,
              filmType: '',
              mount: '',
              threadSize: '',
            }));
          }}
          className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
        >
          <option value="">
            {getTranslation(language, 'catalog.common.allCategories')}
          </option>
          <option value="camera">
            {getTranslation(language, 'catalog.categories.camera')}
          </option>
          <option value="lens">
            {getTranslation(language, 'catalog.categories.lens')}
          </option>
          <option value="accessory">
            {getTranslation(language, 'catalog.categories.accessory')}
          </option>
          <option value="film">
            {getTranslation(language, 'catalog.categories.film')}
          </option>
          <option value="flash">
            {getTranslation(language, 'catalog.categories.flash')}
          </option>
          <option value="case">
            {getTranslation(language, 'catalog.categories.case')}
          </option>
          <option value="cardReader">
            {getTranslation(language, 'catalog.categories.cardReader')}
          </option>
          <option value="lensFilter">
            {getTranslation(language, 'catalog.categories.lensFilter')}
          </option>
        </select>
      </div>

      {/* Type Filter */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'catalog.filterBy.type')}
        </label>

        <select
          value={filters.filmDigital}
          onChange={(e) => {
            const value = e.target.value;
            setFilters((prev) => ({
              ...prev,
              filmDigital: value,
              filmType: prev.category === 'film' || value === 'analog' ? prev.filmType : '',
            }));
          }}
          className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
        >
          <option value="">
            {getTranslation(language, 'catalog.common.allTypes')}
          </option>
          <option value="analog">
            {getTranslation(language, 'catalog.types.analog')}
          </option>
          <option value="digital">
            {getTranslation(language, 'catalog.types.digital')}
          </option>
        </select>
      </div>

      {/* Film Type Filter */}
      {(filters.category === 'film' || (filters.category === 'camera' && filters.filmDigital === 'analog')) && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">
            {getTranslation(language, 'catalog.filterBy.filmType')}
          </label>

          <select
            value={filters.filmType}
            onChange={(e) => {
              const value = e.target.value;
              setFilters((prev) => ({ ...prev, filmType: value }));
            }}
            className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
          >
            <option value="">
              {getTranslation(language, 'catalog.common.allFilmTypes')}
            </option>
            <option value="35mm">
              {getTranslation(language, 'catalog.filmTypes.mm35')}
            </option>
            <option value="120">
              {getTranslation(language, 'catalog.filmTypes.mm120')}
            </option>
            <option value="super-8">
              {getTranslation(language, 'catalog.filmTypes.super8')}
            </option>
            <option value="35mm-color">
              {getTranslation(language, 'catalog.filmTypes.mm35Color')}
            </option>
            <option value="35mm-bw">
              {getTranslation(language, 'catalog.filmTypes.mm35BW')}
            </option>
            <option value="120-color">
              {getTranslation(language, 'catalog.filmTypes.mm120Color')}
            </option>
            <option value="120-bw">
              {getTranslation(language, 'catalog.filmTypes.mm120BW')}
            </option>
            <option value="aps">
              {getTranslation(language, 'catalog.filmTypes.aps')}
            </option>
            <option value="110">
              {getTranslation(language, 'catalog.filmTypes.mm110')}
            </option>
            <option value="110-color">
              {getTranslation(language, 'catalog.filmTypes.mm110Color')}
            </option>
            <option value="110-bw">
              {getTranslation(language, 'catalog.filmTypes.mm110BW')}
            </option>
            <option value="polaroid-sx70">
              {getTranslation(language, 'catalog.filmTypes.polaroidSX70')}
            </option>
            <option value="polaroid-600">
              {getTranslation(language, 'catalog.filmTypes.polaroid600')}
            </option>
            <option value="polaroid-itype">
              {getTranslation(language, 'catalog.filmTypes.polaroidIType')}
            </option>
            <option value="instax-mini">
              {getTranslation(language, 'catalog.filmTypes.instaxMini')}
            </option>
            <option value="instax-square">
              {getTranslation(language, 'catalog.filmTypes.instaxSquare')}
            </option>
            <option value="instax-wide">
              {getTranslation(language, 'catalog.filmTypes.instaxWide')}
            </option>
            <option value="xiaomi-zink">
              {getTranslation(language, 'catalog.filmTypes.xiaomiZink') || 'Xiaomi ZINK Paper'}
            </option>
          </select>
        </div>
      )}

      {/* Mount Filter */}
      {filters.category === 'lensFilter' && (
        <label className="block mb-6 text-sm font-medium text-foreground">
          {getTranslation(language, 'catalog.filterBy.threadSize')}
          <select
            value={filters.threadSize}
            onChange={(e) => {
              const threadSize = e.target.value;
              setFilters((prev) => ({ ...prev, threadSize }));
            }}
            className="mt-2 w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
          >
            <option value="">{getTranslation(language, 'catalog.common.allThreadSizes')}</option>
            {availableThreadSizes.map((size) => (
              <option key={size} value={size}>{size} mm</option>
            ))}
          </select>
        </label>
      )}

      {filters.category === 'lens' && (
        <div className="mb-6">
          <label className="block text-sm font-medium text-foreground mb-2">
            {getTranslation(language, 'catalog.filterBy.mount')}
          </label>

          <select
            value={filters.mount}
            onChange={(e) => {
              const value = e.target.value;
              setFilters((prev) => ({ ...prev, mount: value }));
            }}
            className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
          >
            <option value="">
              {getTranslation(language, 'catalog.common.allMounts')}
            </option>

            {uniqueMounts.map((mount) => (
              <option key={mount} value={mount}>
                {mount}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Condition Filter */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'catalog.filterBy.condition')}
        </label>

        <select
          value={filters.condition}
          onChange={(e) => {
            const value = e.target.value;
            setFilters((prev) => ({ ...prev, condition: value }));
          }}
          className="w-full px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
        >
          <option value="">
            {getTranslation(language, 'catalog.common.allConditions')}
          </option>
          <option value="like-new">
            {getTranslation(language, 'catalog.conditions.likeNew')}
          </option>
          <option value="excellent">
            {getTranslation(language, 'catalog.conditions.excellent')}
          </option>
          <option value="very-good">
            {getTranslation(language, 'catalog.conditions.veryGood')}
          </option>
          <option value="good">
            {getTranslation(language, 'catalog.conditions.good')}
          </option>
          <option value="low">
            {getTranslation(language, 'catalog.conditions.low')}
          </option>
          <option value="parts">
            {language === 'en'
              ? 'For Parts/Non Working'
              : 'За Делови/Расипани/Полуфункционални'}
          </option>
        </select>
      </div>

      {/* Price Range */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-foreground mb-2">
          {getTranslation(language, 'catalog.filterBy.priceRange')}
        </label>

        <div className="flex space-x-2">
          <input
            type="number"
            value={filters.minPrice}
            onChange={(e) => {
              const value = e.target.value;
              setFilters((prev) => ({ ...prev, minPrice: value }));
            }}
            className="w-1/2 px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground placeholder:text-muted-foreground"
            placeholder={getTranslation(language, 'catalog.common.min')}
          />

          <input
            type="number"
            value={filters.maxPrice}
            onChange={(e) => {
              const value = e.target.value;
              setFilters((prev) => ({ ...prev, maxPrice: value }));
            }}
            className="w-1/2 px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground placeholder:text-muted-foreground"
            placeholder={getTranslation(language, 'catalog.common.max')}
          />
        </div>
      </div>

      {/* Show Sold Toggle */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() =>
            setFilters((prev) => ({
              ...prev,
              showSold: !prev.showSold,
            }))
          }
          className={`w-full px-4 py-2 rounded-lg text-sm font-medium shadow-sm transition-colors flex items-center justify-center gap-2 ${
            filters.showSold
              ? 'bg-primary text-primary-foreground hover:bg-accent'
              : 'bg-card text-foreground border border-border hover:bg-muted'
          }`}
        >
          <span className="w-4 h-4 rounded-full border-2 border-current flex items-center justify-center">
            {filters.showSold && <span className="w-2 h-2 rounded-full bg-current" />}
          </span>
          {getTranslation(language, 'catalog.common.showSold')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-white">
            {getTranslation(language, 'catalog.title')}
          </h1>

          {/* Sort Dropdown - Desktop */}
          <div className="hidden lg:flex items-center space-x-4">
            <label className="text-sm font-medium text-foreground">
              {getTranslation(language, 'catalog.sortBy')}:
            </label>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
            >
              <option value="newest">
                {getTranslation(language, 'catalog.newest')}
              </option>
              <option value="oldest">
                {getTranslation(language, 'catalog.oldest')}
              </option>
              <option value="priceLowHigh">
                {getTranslation(language, 'catalog.priceLowHigh')}
              </option>
              <option value="priceHighLow">
                {getTranslation(language, 'catalog.priceHighLow')}
              </option>
            </select>
          </div>
        </div>

        {/* Mobile Filter and Sort Controls */}
        <div className="lg:hidden flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setIsFilterOpen((prev) => !prev)}
            className="flex-1 flex items-center justify-center space-x-2 bg-card px-4 py-3 border border-border rounded-lg shadow-sm hover:bg-muted transition-colors text-foreground"
          >
            <Filter className="h-5 w-5" />
            <span>{getTranslation(language, 'catalog.filters')}</span>
            <ChevronDown
              className={`h-4 w-4 transform transition-transform ${
                isFilterOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="flex-1 px-3 py-2 bg-input border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-primary text-foreground"
          >
            <option value="newest">
              {getTranslation(language, 'catalog.newest')}
            </option>
            <option value="oldest">
              {getTranslation(language, 'catalog.oldest')}
            </option>
            <option value="priceLowHigh">
              {getTranslation(language, 'catalog.priceLowHigh')}
            </option>
            <option value="priceHighLow">
              {getTranslation(language, 'catalog.priceHighLow')}
            </option>
          </select>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Desktop Filter Sidebar */}
          <div className="hidden lg:block w-80 flex-shrink-0">
            {filterSidebar}
          </div>

          {/* Mobile Filter Drawer */}
          {isFilterOpen && (
            <div className="lg:hidden fixed inset-0 z-50 bg-black bg-opacity-50">
              <div className="fixed right-0 top-0 h-full w-80 bg-card shadow-lg overflow-y-auto border-l border-border">
                <div className="p-4 border-b border-border">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-foreground">
                      {getTranslation(language, 'catalog.filters')}
                    </h3>

                    <button
                      type="button"
                      onClick={() => setIsFilterOpen(false)}
                      className="p-2 hover:bg-muted rounded-lg transition-colors"
                      aria-label={getTranslation(language, 'common.closeFilters')}
                    >
                      <X className="h-5 w-5 text-foreground" />
                    </button>
                  </div>
                </div>

                <div className="p-4">{filterSidebar}</div>
              </div>
            </div>
          )}

          {/* Products Grid */}
          <div className="flex-1">
            {loading ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">
                  Loading products...
                </p>
              </div>
            ) : filteredAndSortedProducts.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-muted-foreground text-lg">
                  {getTranslation(language, 'catalog.noProducts')}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredAndSortedProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    showConditionBadge={false}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}

export default function CatalogPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Loading...</div>}>
      <CatalogContent />
    </Suspense>
  );
}
