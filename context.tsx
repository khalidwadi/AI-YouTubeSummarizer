import React, { createContext, useContext } from 'react';
import { TRANSLATIONS } from './constants';
import { Lang, Theme } from './types';

export const AppContext = createContext<{
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  t: (key: keyof typeof TRANSLATIONS['en']) => string;
}>({
  lang: 'en',
  setLang: () => {},
  theme: 'dark',
  toggleTheme: () => {},
  t: (k) => k,
});

export const useAppContext = () => useContext(AppContext);
