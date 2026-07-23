'use client';

import { createContext, useContext, useState, useCallback } from 'react';

const LanguageContext = createContext({
  lang: 'zh',
  toggleLang: () => {},
  isZh: true,
});

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('zh');

  const toggleLang = useCallback(() => {
    setLang((prev) => (prev === 'zh' ? 'en' : 'zh'));
  }, []);

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, isZh: lang === 'zh' }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
