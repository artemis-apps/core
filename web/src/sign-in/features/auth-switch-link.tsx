import { TextLink } from '@ismou-workspace/ui';
import { Link } from 'react-router';
import { useReturnTo, withReturnTo } from '../../shared/session/return-to';

export interface AuthSwitchLinkProps {
  /** The other signed-out page (sign-in ↔ register). */
  to: string;
  question: string;
  action: string;
}

/** "No account yet? Create one": links to the other page, keeping where the flow returns to. */
export function AuthSwitchLink({ to, question, action }: AuthSwitchLinkProps) {
  const returnTo = useReturnTo();

  return (
    <>
      {question}{' '}
      <TextLink asChild>
        <Link to={withReturnTo(to, returnTo)}>{action}</Link>
      </TextLink>
    </>
  );
}
