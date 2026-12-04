import {
  type EntityTypeDefinition,
  type EntityTypeMessages,
  entityTypeMessages,
  isTypePermission,
  type Permission,
  parseTypePermission,
  permissionNamespace,
} from '@ismou-workspace/contracts';
import type { CorePermissionNamespace, Translator } from '@ismou-workspace/translations';
import { useTranslator } from '@ismou-workspace/web-kit';
import { useMemo } from 'react';

/** A permission as people read it. */
export interface PermissionText {
  permission: Permission;
  label: string;
  description: string;
}

/** Permissions under one heading: a core namespace ("Account") or an entity type ("Events"). */
export interface PermissionGroup {
  /** The core namespace (`account`) or the type id (`calendar.event`). */
  id: string;
  heading: string;
  /** The entity type the group's permissions belong to; `null` for core permissions. */
  typeId: string | null;
  permissions: PermissionText[];
}

/** The messages of a type in a locale (English when it has none); `undefined` for an unknown type. */
export function findTypeMessages(
  types: readonly EntityTypeDefinition[],
  typeId: string,
  locale: string,
): EntityTypeMessages | undefined {
  const definition = types.find((type) => type.id === typeId);
  return definition && entityTypeMessages(definition, locale);
}

/**
 * A permission's texts and the group it reads under. Core permissions come from the shared
 * translations; type permissions from their type, falling back on English, then on the raw names.
 */
function describe(
  permission: Permission,
  types: readonly EntityTypeDefinition[],
  translator: Translator,
): Omit<PermissionGroup, 'permissions'> & { text: PermissionText } {
  if (isTypePermission(permission)) {
    const { type: typeId, permission: name } = parseTypePermission(permission);
    const messages = findTypeMessages(types, typeId, translator.locale);
    const texts =
      messages?.permissions[name] ?? findTypeMessages(types, typeId, 'en')?.permissions[name];
    return {
      id: typeId,
      heading: messages?.plural ?? typeId,
      typeId,
      text: { permission, label: texts?.label ?? name, description: texts?.description ?? '' },
    };
  }
  const namespace = permissionNamespace(permission) as CorePermissionNamespace;
  return {
    id: namespace,
    heading: translator.permissionNamespace(namespace),
    typeId: null,
    text: {
      permission,
      label: translator.permissionLabel(permission),
      description: translator.permissionDescription(permission),
    },
  };
}

/** Labels any permission, a core one or one of the given types, in the language spoken. */
export function usePermissionText(
  types: readonly EntityTypeDefinition[],
): (permission: Permission) => PermissionText {
  const translator = useTranslator();
  return (permission) => describe(permission, types, translator).text;
}

/**
 * Permissions grouped by core namespace or by entity type, in the order the groups first appear,
 * with their texts in the language spoken.
 */
export function usePermissionGroups(
  permissions: readonly Permission[],
  types: readonly EntityTypeDefinition[],
): PermissionGroup[] {
  const translator = useTranslator();
  return useMemo(() => {
    const groups = new Map<string, PermissionGroup>();
    for (const permission of permissions) {
      const { text, ...group } = describe(permission, types, translator);
      const existing = groups.get(group.id);
      if (existing) existing.permissions.push(text);
      else groups.set(group.id, { ...group, permissions: [text] });
    }
    return [...groups.values()];
  }, [permissions, types, translator]);
}
