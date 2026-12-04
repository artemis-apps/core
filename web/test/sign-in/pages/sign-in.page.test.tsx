import { CORE_API_PATHS } from '@ismou-workspace/contracts';
import { navigateToUrl } from '@ismou-workspace/web-kit';
import { stubFetch } from '@ismou-workspace/web-kit/testing';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CORE_WEB_PATHS } from '../../../src/app.paths';
import { ADMINISTRATOR } from '../../support/fixtures';
import { renderRoute } from '../../support/render-route';

vi.mock('@ismou-workspace/web-kit', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@ismou-workspace/web-kit')>()),
  navigateToUrl: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.mocked(navigateToUrl).mockClear();
});

/** The page is loaded on demand: waits for it, then fills and submits the form. */
async function submitCredentials(email: string, password: string) {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('SignInPage', () => {
  it('signs in and returns to the requested server route', async () => {
    const fetchMock = stubFetch({
      [`POST ${CORE_API_PATHS.sessions}`]: () =>
        Response.json({ current: ADMINISTRATOR, preferences: { locale: 'en' } }),
    });
    renderRoute(`${CORE_WEB_PATHS.signIn}?return_to=%2Finteraction%2Fabc`);

    await submitCredentials(' Ada@Example.com ', 'correct horse battery');

    await waitFor(() => expect(navigateToUrl).toHaveBeenCalledWith('/interaction/abc'));
    const signIn = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(signIn?.[1]?.body).toBe(
      JSON.stringify({ email: 'ada@example.com', password: 'correct horse battery' }),
    );
  });

  it('never leaves the origin, whatever the return path says', async () => {
    stubFetch({
      [`POST ${CORE_API_PATHS.sessions}`]: () =>
        Response.json({ current: ADMINISTRATOR, preferences: { locale: 'en' } }),
    });
    renderRoute(`${CORE_WEB_PATHS.signIn}?return_to=https%3A%2F%2Fevil.example%2Fphish`);

    await submitCredentials('ada@example.com', 'correct horse battery');

    await waitFor(() => expect(navigateToUrl).toHaveBeenCalledWith(CORE_WEB_PATHS.home));
  });

  it('shows the API error and stays on the page', async () => {
    stubFetch({
      [`POST ${CORE_API_PATHS.sessions}`]: () =>
        Response.json({ error: { message: 'Invalid email or password.' } }, { status: 401 }),
    });
    renderRoute(CORE_WEB_PATHS.signIn);

    await submitCredentials('ada@example.com', 'wrong password');

    expect(await screen.findByText('Invalid email or password.')).toBeDefined();
    expect(navigateToUrl).not.toHaveBeenCalled();
  });

  it('links to registration, keeping the return path', async () => {
    stubFetch({});
    renderRoute(`${CORE_WEB_PATHS.signIn}?return_to=%2Finteraction%2Fabc`);

    expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeDefined();
    expect(screen.getByText("One password — that's it.")).toBeDefined();
    expect(screen.getByRole('link', { name: 'Create one' }).getAttribute('href')).toBe(
      `${CORE_WEB_PATHS.register}?return_to=%2Finteraction%2Fabc`,
    );
  });

  it('validates the form before calling the API', async () => {
    const fetchMock = stubFetch({});
    renderRoute(CORE_WEB_PATHS.signIn);

    await submitCredentials('not an email', '');

    expect(screen.getByText('Enter a valid email address.')).toBeDefined();
    expect(screen.getByText('Enter your password.')).toBeDefined();
    // Only the session, for the page's language: no sign-in attempt.
    expect(fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')).toEqual([]);
  });
});
