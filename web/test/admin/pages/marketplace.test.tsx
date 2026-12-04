import {
  type AppRepository,
  CORE_API_PATHS,
  type Installation,
  MARKETPLACE_API_PATHS,
} from '@ismou-workspace/contracts';
import { type StubbedRoutes, stubFetch } from '@ismou-workspace/web-kit/testing';
import { cleanup, fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CORE_WEB_PATHS } from '../../../src/app.paths';
import { ADMINISTRATOR, signedIn } from '../../support/fixtures';
import { renderRoute } from '../../support/render-route';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const REPOSITORY: AppRepository = {
  id: 'repository-1',
  url: 'https://github.com/acme/notes',
  addedAt: '2026-12-01T10:00:00.000Z',
  listing: {
    status: 'available',
    package: {
      id: 'notes',
      name: 'Notes',
      description: 'Quick notes.',
      version: '1.1.0',
      runtime: 1,
      bundle: { url: 'notes-1.1.0.tar.gz', sha256: 'a'.repeat(64) },
    },
    iconUrl: null,
  },
};

const INSTALLATION: Installation = {
  appId: 'notes',
  repositoryId: 'repository-1',
  name: 'Notes',
  version: '1.0.0',
  url: 'https://ismou.test/apps/notes',
  state: 'running',
  error: null,
  enrolled: false,
  installedAt: '2026-12-02T10:00:00.000Z',
};

const routes = (installations: Installation[], extra: StubbedRoutes = {}): StubbedRoutes => ({
  ...signedIn(ADMINISTRATOR),
  [`GET ${MARKETPLACE_API_PATHS.repositories}`]: () =>
    Response.json({ repositories: [REPOSITORY] }),
  [`GET ${MARKETPLACE_API_PATHS.installations}`]: () => Response.json({ installations }),
  ...extra,
});

describe('the marketplace page', () => {
  it('installs the app of a repository', async () => {
    const fetchMock = stubFetch(
      routes([], {
        [`POST ${MARKETPLACE_API_PATHS.installations}`]: () =>
          Response.json({ ...INSTALLATION, state: 'installing' }, { status: 202 }),
      }),
    );
    renderRoute(CORE_WEB_PATHS.marketplace);

    expect(await screen.findByText('Quick notes.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Install' }));

    await vi.waitFor(() => {
      const install = fetchMock.mock.calls.find(
        ([url, init]) =>
          init?.method === 'POST' && String(url).endsWith(MARKETPLACE_API_PATHS.installations),
      );
      expect(JSON.parse(String(install?.[1]?.body))).toEqual({ repositoryId: 'repository-1' });
    });
  });

  it('offers to enroll a revoked app again, and to update it to its repository version', async () => {
    const fetchMock = stubFetch(
      routes([INSTALLATION], {
        [`POST ${CORE_API_PATHS.enrollmentReviews}`]: () =>
          Response.json({ error: { message: 'Not reachable.' } }, { status: 502 }),
      }),
    );
    renderRoute(CORE_WEB_PATHS.marketplace);

    expect(await screen.findByText('Not enrolled')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Update to 1.1.0' })).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Enroll' }));

    expect(await screen.findByText('Not reachable.')).toBeDefined();
    const review = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith(CORE_API_PATHS.enrollmentReviews),
    );
    expect(JSON.parse(String(review?.[1]?.body))).toEqual({
      url: 'https://ismou.test/apps/notes',
    });
  });

  it('says why an app failed, and starts it again', async () => {
    const fetchMock = stubFetch(
      routes([{ ...INSTALLATION, version: '1.1.0', state: 'failed', error: 'No database here.' }], {
        'PUT /api/marketplace/installations/notes': () =>
          Response.json({ ...INSTALLATION, state: 'starting' }, { status: 202 }),
      }),
    );
    renderRoute(CORE_WEB_PATHS.marketplace);

    expect(await screen.findByText('No database here.')).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: 'Actions for Notes' }));
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Restart' }));
    await vi.waitFor(() => {
      expect(
        fetchMock.mock.calls.some(
          ([url, init]) => init?.method === 'PUT' && String(url).endsWith('/installations/notes'),
        ),
      ).toBe(true);
    });
  });
});
