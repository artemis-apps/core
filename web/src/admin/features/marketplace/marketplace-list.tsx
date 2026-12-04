import type { AppRepository, Installation, InstallationState } from '@ismou-workspace/contracts';
import {
  AppLogo,
  Badge,
  Button,
  EmptyState,
  EntityMenu,
  type EntityMenuAction,
  EntityMenuButton,
  ErrorAlert,
  Identity,
  Inline,
  RowAction,
  RowCell,
  RowColumns,
  RowList,
  RowListItem,
  RowListSkeleton,
  Stack,
  Text,
  TextLink,
} from '@ismou-workspace/ui';
import {
  ArrowClockwiseIcon,
  ArrowsClockwiseIcon,
  CopyIcon,
  DownloadSimpleIcon,
  PlugsConnectedIcon,
  StorefrontIcon,
  TrashIcon,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { appAddress } from '../../../shared/apps/app-address';
import { useMessages } from '../../../translations';
import { UninstallDialog } from './uninstall-dialog';
import {
  useInstallApp,
  useInstallations,
  useRemoveRepository,
  useRepositories,
  useUpdateInstallation,
} from './use-marketplace';

const STATE_BADGES: Record<InstallationState, 'info' | 'subtle' | 'tag'> = {
  installing: 'info',
  starting: 'info',
  running: 'tag',
  stopped: 'subtle',
  failed: 'subtle',
};

interface MarketplaceRowProps {
  /** The repository offering the app; `undefined` once removed (the app keeps running). */
  repository: AppRepository | undefined;
  installation: Installation | undefined;
  canWrite: boolean;
  onEnroll: (installation: Installation) => void;
}

function MarketplaceRow({ repository, installation, canWrite, onEnroll }: MarketplaceRowProps) {
  const messages = useMessages();
  const t = messages.admin.marketplace;
  const install = useInstallApp();
  const update = useUpdateInstallation();
  const remove = useRemoveRepository();
  const [uninstalling, setUninstalling] = useState(false);
  const listing = repository?.listing;
  const available = listing?.status === 'available' ? listing : undefined;
  const name = installation?.name ?? available?.package.name ?? repository?.url ?? '';
  const newerVersion =
    installation && available && available.package.version !== installation.version
      ? available.package.version
      : undefined;
  const mayEnroll = installation?.state === 'running' && !installation.enrolled;

  const actions: EntityMenuAction[] = [
    ...(installation
      ? [
          {
            id: 'copy-address',
            label: messages.admin.apps.copyAddress,
            icon: <CopyIcon />,
            onSelect: () => void navigator.clipboard.writeText(installation.url),
          },
        ]
      : []),
    ...(installation && canWrite && !newerVersion
      ? [
          {
            id: 'restart',
            label: t.restart,
            icon: <ArrowClockwiseIcon />,
            onSelect: () => update.mutate(installation.appId),
          },
        ]
      : []),
    ...(repository && canWrite
      ? [
          {
            id: 'remove',
            label: t.removeRepository,
            icon: <TrashIcon />,
            destructive: !installation,
            onSelect: () => remove.mutate(repository.id),
          },
        ]
      : []),
    ...(installation && canWrite
      ? [
          {
            id: 'uninstall',
            label: t.uninstall.action,
            icon: <TrashIcon />,
            destructive: true,
            onSelect: () => setUninstalling(true),
          },
        ]
      : []),
  ];
  const error = install.error ?? update.error ?? remove.error;

  return (
    <EntityMenu label={t.actionsFor(name)} actions={actions}>
      <RowListItem>
        <RowColumns>
          <RowCell size="identity">
            <Identity
              media={<AppLogo src={available?.iconUrl} name={name} />}
              title={
                installation?.enrolled ? (
                  <TextLink href={installation.url} external>
                    <span className="truncate">{name}</span>
                  </TextLink>
                ) : (
                  name
                )
              }
              description={
                <span className="truncate">
                  {installation ? appAddress(installation.url) : repository?.url}
                </span>
              }
            />
          </RowCell>
          <RowCell>
            <Stack gap="xs">
              {available?.package.description && (
                <Text muted className="line-clamp-1">
                  {available.package.description}
                </Text>
              )}
              {listing?.status === 'unavailable' && (
                <Text muted className="line-clamp-2">
                  {listing.reason}
                </Text>
              )}
              {!repository && <Text muted>{t.repositoryRemoved}</Text>}
              {installation?.error && (
                <Text muted className="line-clamp-2">
                  {installation.error}
                </Text>
              )}
              <ErrorAlert title={t.failed} error={error} />
            </Stack>
          </RowCell>
          <RowCell>
            <Stack gap="xs">
              {installation && (
                <Badge variant={STATE_BADGES[installation.state]}>
                  {installation.state === 'running' && !installation.enrolled
                    ? t.states.notEnrolled
                    : t.states[installation.state]}
                </Badge>
              )}
              {(installation?.version ?? available?.package.version) && (
                <Badge variant="subtle">
                  {t.version(installation?.version ?? available?.package.version ?? '')}
                </Badge>
              )}
            </Stack>
          </RowCell>
          {canWrite && (
            <RowCell>
              <Inline gap="sm" wrap>
                {!installation && available && repository && (
                  <Button
                    size="sm"
                    loading={install.isPending}
                    onClick={() => install.mutate(repository.id)}
                  >
                    <DownloadSimpleIcon />
                    {t.install}
                  </Button>
                )}
                {mayEnroll && (
                  <Button size="sm" onClick={() => onEnroll(installation)}>
                    <PlugsConnectedIcon />
                    {t.enroll}
                  </Button>
                )}
                {installation && newerVersion && (
                  <Button
                    size="sm"
                    variant="outline"
                    loading={update.isPending}
                    onClick={() => update.mutate(installation.appId)}
                  >
                    <ArrowsClockwiseIcon />
                    {t.update(newerVersion)}
                  </Button>
                )}
              </Inline>
            </RowCell>
          )}
        </RowColumns>
        {actions.length > 0 && (
          <RowAction>
            <EntityMenuButton />
          </RowAction>
        )}
        {installation && (
          <UninstallDialog
            installation={installation}
            open={uninstalling}
            onOpenChange={setUninstalling}
          />
        )}
      </RowListItem>
    </EntityMenu>
  );
}

export interface MarketplaceListProps {
  canWrite: boolean;
  /** Enrolls an installed app again (an administrator revoked it). */
  onEnroll: (installation: Installation) => void;
}

/** The apps of the trusted repositories, with what runs of them, and the installed apps left. */
export function MarketplaceList({ canWrite, onEnroll }: MarketplaceListProps) {
  const t = useMessages().admin.marketplace;
  const repositories = useRepositories();
  const installations = useInstallations();

  if (repositories.isPending || installations.isPending) {
    return <RowListSkeleton label={t.loading} rows={3} media="square" badges={2} />;
  }
  if (repositories.isError || installations.isError) {
    return <ErrorAlert title={t.loadFailed} error={repositories.error ?? installations.error} />;
  }
  const byAppId = new Map(
    installations.data.installations.map((installation) => [installation.appId, installation]),
  );
  const rows: {
    key: string;
    repository: AppRepository | undefined;
    installation: Installation | undefined;
  }[] = repositories.data.repositories.map((repository) => {
    const appId =
      repository.listing.status === 'available' ? repository.listing.package.id : undefined;
    const installation = appId ? byAppId.get(appId) : undefined;
    if (appId) byAppId.delete(appId);
    return { key: repository.id, repository, installation };
  });
  for (const installation of byAppId.values()) {
    rows.push({ key: installation.appId, repository: undefined, installation });
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        variant="plain"
        icon={<StorefrontIcon />}
        title={t.empty.title}
        description={t.empty.description}
      />
    );
  }
  return (
    <RowList aria-label={t.title}>
      {rows.map(({ key, repository, installation }) => (
        <MarketplaceRow
          key={key}
          repository={repository}
          installation={installation}
          canWrite={canWrite}
          onEnroll={onEnroll}
        />
      ))}
    </RowList>
  );
}
