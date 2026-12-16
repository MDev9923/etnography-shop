'use client';

export function useAppState() {
  return {
    language: 'en',
    setLanguage: (lang: string) => console.log('Set language:', lang),
  };
}
