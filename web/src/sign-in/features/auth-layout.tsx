import { SignInLayout } from '@ismou-workspace/ui';
import type { ReactNode } from 'react';
import { useMessages } from '../../translations';

export interface AuthLayoutProps {
  heading: string;
  /** The statement on the painted half; the sign-in slogan by default. */
  slogan?: string;
  /** Spins the mascot while the form is being submitted. */
  thinking: boolean;
  footer?: ReactNode;
  children: ReactNode;
}

/** The split screen of a signed-out browser: the painted brand half and the form. */
export function AuthLayout({ heading, slogan, thinking, footer, children }: AuthLayoutProps) {
  const t = useMessages().signIn;
  return (
    <SignInLayout slogan={slogan ?? t.slogan} heading={heading} thinking={thinking} footer={footer}>
      {children}
    </SignInLayout>
  );
}
