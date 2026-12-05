# The core web client

The core web client (`web/`) hosts **two interfaces** sharing the core server and its browser session (no OIDC between them), each looking like an app of its own (icon, name, primary colour, sidebar), plus the sign-in pages:

| Interface | Path                        | Look                       | For                                                                                                                                            |
| --------- | --------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Account   | `/account`                  | `AccountAppIcon`, orange   | Every signed-in account: profile, password, deletion of the account. `/` leads here.                                                           |
| Admin     | `/admin`                    | `AdminAppIcon`, red        | Holders of `admin:*` permissions: users and their permissions, applications (enroll, approve updates, revoke), the marketplace, activity logs. |
| Sign-in   | `/sign-in`, `/consent/:uid` | split screen, blue, mascot | Signed-out browsers (sign-in, registration), and the consent an app asks for.                                                                  |

The source mirrors this: `src/account/`, `src/admin/` and `src/sign-in/` each hold their pages, features and API calls, and `src/shared/` only what they truly share (session gate, the frame wiring, the page search). `account/` and `admin/` never import each other. Each interface is a lazy route (route-level code splitting), so opening Account never downloads Admin.

Both interfaces put the `AppSwitcher` next to the account menu. It lists the **launcher** (`GET /api/launcher`): Account, Admin (with any `admin:*` permission) and every enrolled app but those saying `listed: false` (an editor other apps send people to; Admin › Applications marks them "Not in the app switcher", and shows the kinds each app supports, with their icons and whether they have a template, and what it handles). The core serves its interfaces' icons at `/brand/*.svg`, embeddable cross-origin; apps serve theirs at `APP_PROTOCOL_PATHS.icon`. Apps' servers read the launcher for their web clients with their access token (`Authorization: Bearer`).

Admin › Applications also lists the **installed applications** (native clients: the mobile apps, [Native clients](https://github.com/ismou-workspace/sdk/tree/main/docs/architecture/authentication.md#native-clients)) under its apps: an administrator enrolls one from its pasted manifest (`POST /api/native-clients`), after reviewing its permissions and where it returns, and revokes it from its menu. They are never in the launcher: they have no page. Ismou's own Android apps (`ismou-mobile`) are built in: every core enrolls them (`api/src/modules/native-clients/built-in-native-clients.json`), marked **Built in**, with no menu to revoke them.

Admin › Marketplace also says where the apps Ismou runs live (`AppAddressingSettings`): under a path, or on subdomains. Switching asks first, says what it needs, and the core refuses it while a subdomain doesn't reach it.

Admin › Marketplace lists Ismou's own apps without anyone adding them (`api/src/modules/marketplace/built-in-repositories.json`, see [Built-in repositories](https://github.com/ismou-workspace/sdk/tree/main/docs/architecture/marketplace.md#app-repositories)): marked **Built in**, they can't be removed.
The core depends on no app-specific code. It knows its own permissions (accounts, administration, directory); entity types, their permissions and their translations reach it in the apps' manifests, as data. An app's own API contracts (the contacts app's labels) live behind its subpath (`@ismou-workspace/contacts-contracts/api`), which the core never imports.
