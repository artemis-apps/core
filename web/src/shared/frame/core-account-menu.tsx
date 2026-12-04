import { AccountMenu } from '@ismou-workspace/ui';
import { Link } from 'react-router';
import { CORE_WEB_PATHS } from '../../app.paths';
import { accountAvatarProps } from '../avatar/account-avatar';
import { useCurrentAccount } from '../session/use-current-account';
import { useSignOut } from '../session/use-sign-out';

export function CoreAccountMenu() {
  const { account } = useCurrentAccount();
  const signOut = useSignOut();
  const avatar = accountAvatarProps(account);

  return (
    <AccountMenu
      avatarSeed={avatar.name}
      avatarUrl={avatar.imageUrl}
      name={account.name}
      email={account.email}
      manageAccountLink={<Link to={CORE_WEB_PATHS.profile} />}
      onSignOut={() => signOut.mutate()}
      signingOut={signOut.isPending}
    />
  );
}
