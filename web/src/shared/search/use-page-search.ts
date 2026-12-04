import { createContext, useContext } from 'react';

/** The topbar search, owned by the frame and read by the page listing what it filters. */
export interface PageSearch {
  query: string;
  setQuery: (query: string) => void;
}

export const PageSearchContext = createContext<PageSearch>({ query: '', setQuery: () => {} });

export function usePageSearch(): PageSearch {
  return useContext(PageSearchContext);
}
