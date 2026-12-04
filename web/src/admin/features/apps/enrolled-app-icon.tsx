import { APP_PROTOCOL_PATHS, appEndpoint } from '@ismou-workspace/contracts';
import { AppLogo, type AppLogoProps } from '@ismou-workspace/ui';

export interface EnrolledAppIconProps {
  /** The app's base URL: its icon is served at `APP_PROTOCOL_PATHS.icon` there. */
  appUrl: string;
  name: string;
  size?: AppLogoProps['size'];
}

/** An app's own icon, fetched from the app (the core knows no app in advance). */
export function EnrolledAppIcon({ appUrl, name, size }: EnrolledAppIconProps) {
  return <AppLogo src={appEndpoint(appUrl, APP_PROTOCOL_PATHS.icon)} name={name} size={size} />;
}
