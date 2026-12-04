import { LOCALES, type Locale } from '@ismou-workspace/contracts';
import { LOCALE_NAMES } from '@ismou-workspace/translations';
import { useLocale } from '@ismou-workspace/translations/react';
import { FormField, SegmentedControl, SettingsSection, toast } from '@ismou-workspace/ui';
import { useId } from 'react';
import { useMessages } from '../../../translations';
import { useUpdatePreferences } from './use-update-preferences';

const LANGUAGE_OPTIONS = LOCALES.map((locale) => ({ value: locale, label: LOCALE_NAMES[locale] }));

/** The account's language, saved as soon as it is picked: the page switches to it at once. */
export function LanguageSettings() {
  const t = useMessages().account.appearance.language;
  const locale = useLocale();
  const update = useUpdatePreferences();
  const id = useId();

  function choose(next: Locale) {
    if (next === locale) return;
    update.mutate(
      { locale: next },
      {
        onError: (error) => toast.error(t.failed, { description: error.message }),
      },
    );
  }

  return (
    <SettingsSection title={t.title} description={t.description}>
      <FormField label={t.label} htmlFor={id}>
        <SegmentedControl<Locale>
          id={id}
          label={t.label}
          value={update.isPending && update.variables.locale ? update.variables.locale : locale}
          onValueChange={choose}
          options={LANGUAGE_OPTIONS}
          className="w-fit"
        />
      </FormField>
    </SettingsSection>
  );
}
