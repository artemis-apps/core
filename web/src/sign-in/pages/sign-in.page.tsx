import { CORE_WEB_PATHS } from '../../app.paths';
import { useMessages } from '../../translations';
import { AuthLayout } from '../features/auth-layout';
import { AuthSwitchLink } from '../features/auth-switch-link';
import { SignInForm } from '../features/sign-in-form';
import { useSignIn } from '../features/use-sign-in';

export function SignInPage() {
  const t = useMessages().signIn.signIn;
  const signIn = useSignIn();

  return (
    <AuthLayout
      heading={t.heading}
      thinking={signIn.isPending}
      footer={
        <AuthSwitchLink to={CORE_WEB_PATHS.register} question={t.noAccount} action={t.register} />
      }
    >
      <SignInForm onSubmit={signIn.mutate} pending={signIn.isPending} error={signIn.error} />
    </AuthLayout>
  );
}
