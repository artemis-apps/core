import { Button, EmptyState } from '@ismou-workspace/ui';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { usePageSearch } from '../../../shared/search/use-page-search';
import { useMessages } from '../../../translations';

export interface NoSearchResultsProps {
  /** Says that nothing matches the query, e.g. `No applications match “…”`. */
  title: (query: string) => string;
}

/** Shown in place of a list when the topbar search leaves nothing in it. */
export function NoSearchResults({ title }: NoSearchResultsProps) {
  const t = useMessages().admin.search;
  const { query, setQuery } = usePageSearch();

  return (
    <EmptyState
      variant="plain"
      icon={<MagnifyingGlassIcon />}
      title={title(query.trim())}
      description={t.noMatchDescription}
      action={
        <Button variant="outline" size="sm" onClick={() => setQuery('')}>
          {t.clear}
        </Button>
      }
    />
  );
}
