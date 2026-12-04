import { CORE_WEB_PATHS } from '../../app.paths';
import { useMessages } from '../../translations';
import { AuthLayout } from '../features/auth-layout';
import { AuthSwitchLink } from '../features/auth-switch-link';
import { RegisterForm } from '../features/register-form';
import { useRegister } from '../features/use-register';

export function RegisterPage() {
  const t = useMessages().signIn.register;
  const register = useRegister();

  return (
    <AuthLayout
      heading={t.heading}
      thinking={register.isPending}
      footer={
        <AuthSwitchLink to={CORE_WEB_PATHS.signIn} question={t.hasAccount} action={t.signIn} />
      }
    >
      <RegisterForm
        onSubmit={register.mutate}
        pending={register.isPending}
        error={register.error}
      />
    </AuthLayout>
  );
}
