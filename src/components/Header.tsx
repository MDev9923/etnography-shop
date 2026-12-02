'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Menu, X, Globe, DollarSign, ShoppingBag } from 'lucide-react';

import { getTranslation } from '@/lib/i18n';
import { useApp } from '@/lib/context';
import { useAudio } from '@/contexts/AudioContext';
import { useCart } from '@/contexts/CartContext';
import { VinylRecord } from './VinylRecord';
import { ScrollingTitle } from './ScrollingTitle';

const navigation = [
  { href: '/', key: 'nav.home' },
  { href: '/catalog', key: 'nav.catalog' },
  { href: '/about', key: 'nav.about' },
  { href: '/contact', key: 'nav.contact' },
];

export function Header() {
  const { language, currency, setLanguage, setCurrency } = useApp();
  const { isMuted, toggleMute, isPlaying, currentTrackTitle } = useAudio();
  const { cartCount } = useCart();
  const router = useRouter();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const musicIsActive = isPlaying && !isMuted;

  const musicHint =
    language === 'mk'
      ? 'Притисни за пуштање/пауза'
      : 'Press to play/pause';

  const toggleLanguage = () => {
    const newLanguage = language === 'en' ? 'mk' : 'en';

    setLanguage(newLanguage);
    setCurrency(newLanguage === 'en' ? 'EUR' : 'MKD');
  };

  const toggleCurrency = () => {
    const newCurrency = currency === 'EUR' ? 'MKD' : 'EUR';

    setCurrency(newCurrency);
    setLanguage(newCurrency === 'EUR' ? 'en' : 'mk');
  };

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = searchQuery.trim();

    if (!query) return;

    setIsMenuOpen(false);
    router.push(`/catalog?search=${encodeURIComponent(query)}`);
  };

  const controlClass =
    'inline-flex shrink-0 items-center justify-center gap-2 ' +
    'rounded-lg border border-white/15 bg-black/30 px-3 py-2 ' +
    'text-sm font-medium text-white whitespace-nowrap ' +
    'transition-colors hover:bg-white/15 ' +
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

  const searchField = (
    <div className="relative">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
      />

      <input
        type="search"
        aria-label={getTranslation(language, 'common.search')}
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder={getTranslation(language, 'common.search')}
        className="h-10 w-full rounded-lg border border-white/15 bg-black/40 pl-10 pr-3 text-sm text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );

  return (
    <header className="sticky top-0 z-50 isolate border-b border-white/15 bg-neutral-950">
      {/* Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{
            backgroundImage: 'url(/qr-background.png)',
          }}
        />

        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'url(/etnography-white.png)',
            backgroundRepeat: 'repeat-x',
            backgroundPosition: 'center',
            backgroundSize: '40rem',
          }}
        />

        <div className="absolute inset-0 bg-black/50" />
      </div>

      <div className="mx-auto max-w-screen-2xl px-4 sm:px-6 lg:px-8">
        <div className="flex min-h-[72px] items-center gap-2 sm:gap-3 xl:gap-5">
          {/* Logo */}
          <Link
            href="/"
            onClick={() => setIsMenuOpen(false)}
            className="flex shrink-0 items-center gap-1.5 rounded-lg py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:gap-2 sm:px-1"
          >
            <img
              src="/Logo.png"
              alt=""
              className="h-8 w-8 shrink-0 object-contain sm:h-10 sm:w-10 brightness-125 saturate-50"
            />

            <span className="whitespace-nowrap text-sm font-bold text-primary sm:text-xl">
              Etnography
            </span>
          </Link>

          {/* Desktop navigation */}
          <nav
            aria-label={
              language === 'mk' ? 'Главна навигација' : 'Main navigation'
            }
            className="hidden shrink-0 items-center gap-1 xl:flex"
          >
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {getTranslation(language, item.key)}
              </Link>
            ))}
          </nav>

          {/* Desktop search */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="hidden min-w-0 flex-1 xl:block"
          >
            {searchField}
          </form>

          {/* Desktop controls */}
          <div className="hidden shrink-0 items-center gap-2 xl:flex">
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={
                language === 'mk'
                  ? 'Switch to English'
                  : 'Промени на македонски'
              }
              className={controlClass}
            >
              <Globe aria-hidden="true" className="h-4 w-4" />
              <span>{language.toUpperCase()}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              aria-label={
                language === 'mk' ? 'Промени валута' : 'Change currency'
              }
              className={controlClass}
            >
              <DollarSign aria-hidden="true" className="h-4 w-4" />
              <span>{currency}</span>
            </button>

            <Link
              href="/checkout"
              className={controlClass}
              aria-label={language === 'mk' ? 'Кошничка' : 'Cart'}
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" />
              <span className="hidden sm:inline">{language === 'mk' ? 'Кошничка' : 'Cart'}</span>
              <span className="inline sm:hidden">{cartCount}</span>
            </Link>

            {/* Desktop music player */}
            <div className="ml-1 flex w-[22rem] min-w-0 items-center gap-2 border-l border-white/15 pl-3">
              <div className="shrink-0">
                <VinylRecord
                  isPlaying={musicIsActive}
                  onClick={toggleMute}
                  size="md"
                />
              </div>

              <div className="min-w-0 flex-1 overflow-hidden text-white">
                {musicIsActive ? (
                  <ScrollingTitle title={currentTrackTitle} width="sm" />
                ) : (
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="rounded text-left text-sm leading-snug hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {musicHint}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mobile and tablet controls */}
          <div className="ml-auto flex min-w-0 flex-1 items-center justify-end gap-2 xl:hidden">
            {/* Music text stays visible with the menu closed */}
            <div className="flex min-w-0 w-full max-w-[180px] items-center gap-2">
              <div className="shrink-0">
                <VinylRecord
                  isPlaying={musicIsActive}
                  onClick={toggleMute}
                  size="sm"
                />
              </div>

              <div className="min-w-0 flex-1 overflow-hidden text-white">
                {musicIsActive ? (
                  <div className="[&>*]:!w-full [&>*]:!max-w-full">
                    <ScrollingTitle
                      title={currentTrackTitle}
                      width="sm"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={toggleMute}
                    className="block rounded text-left text-[10px] leading-tight hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-xs"
                  >
                    {musicHint}
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="header-mobile-menu"
              aria-label={
                language === 'mk'
                  ? isMenuOpen
                    ? 'Затвори мени'
                    : 'Отвори мени'
                  : isMenuOpen
                    ? 'Close menu'
                    : 'Open menu'
              }
              className="shrink-0 rounded-lg border border-white/15 bg-black/30 p-2 text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {isMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile and tablet menu */}
        {isMenuOpen && (
          <div
            id="header-mobile-menu"
            className="max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-white/15 pb-4 pt-4 xl:hidden"
          >
            <form onSubmit={handleSearch} role="search" className="mb-4">
              {searchField}
            </form>

            <nav
              aria-label={
                language === 'mk' ? 'Главна навигација' : 'Main navigation'
              }
              className="grid grid-cols-2 gap-2"
            >
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsMenuOpen(false)}
                  className="flex items-center justify-center whitespace-nowrap rounded-lg border border-white/15 bg-black/30 px-3 py-3 text-sm font-medium text-white transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {getTranslation(language, item.key)}
                </Link>
              ))}
            </nav>

            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleLanguage}
                aria-label={
                  language === 'mk'
                    ? 'Switch to English'
                    : 'Промени на македонски'
                }
                className={`${controlClass} flex-1`}
              >
                <Globe aria-hidden="true" className="h-4 w-4" />
                <span>{language.toUpperCase()}</span>
              </button>

              <button
                type="button"
                onClick={toggleCurrency}
                aria-label={
                  language === 'mk' ? 'Промени валута' : 'Change currency'
                }
                className={`${controlClass} flex-1`}
              >
                <DollarSign aria-hidden="true" className="h-4 w-4" />
                <span>{currency}</span>
              </button>

              <Link
                href="/checkout"
                onClick={() => setIsMenuOpen(false)}
                className={`${controlClass} flex-1`}
                aria-label={language === 'mk' ? 'Кошничка' : 'Cart'}
              >
                <ShoppingBag aria-hidden="true" className="h-4 w-4" />
                <span>{language === 'mk' ? 'Кошничка' : 'Cart'}</span>
                <span className="ml-1">({cartCount})</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}