# GitLab Variable Manager

Browse GitLab groups, subgroups and projects, and create, read, update and delete their CI/CD variables.

## Run it

Requires Node.js 22.12 or newer.

```sh
npm install
npm run dev        # development, at http://localhost:5173
```

```sh
npm run build      # production, at http://127.0.0.1:4000
npm start
```

Connect with your GitLab URL and an access token with the `api` scope. Managing variables needs the
**Maintainer** role on a project, or the **Owner** role on a group.

To try it without a GitLab account, run `npm run dev:mock` and connect to `http://127.0.0.1:4100` with
the token `mock-token`. The data is made up and resets on restart.

Settings are listed in [.env.example](.env.example).

## Editing variables in a .env file

1. Open a project or group and choose **Download .env**. Each environment scope is its own file.
2. Edit the file.
3. Choose **Import .env** on the same project or group, check the preview, and apply.

The preview lists every line of the file with what will happen to it, and points out duplicate keys,
syntax errors, empty values and extra spaces. For a duplicate key the last line wins unless you pick
another. Lines with errors must be fixed in the file before anything can be applied.

Variables are matched by key within the chosen environment. Existing ones only get a new value; their
other settings stay the same. Keys that are new in the file are added. Variables missing from the file
are deleted only if you tick that option. Any ordinary `.env` file works, not just downloaded ones.

## Rate limits

GitLab has no API for changing several variables at once, so an import sends separate requests for each
one. When GitLab answers `429 Too Many Requests`, the server pauses for as long as GitLab asks and then
continues, so a large import can stand still for up to a minute or so. A request that would have to wait
longer than 90 seconds fails; choose **Apply** again later to continue with the changes that are left.

## How it is organised

```
server/src
  config/       environment settings
  gitlab/       GitLab API: HTTP client, groups and projects, variables, errors
  session/      in-memory sessions and their cookie
  schemas/      input validation
  middleware/   session check, error responses, static files
  routes/       HTTP endpoints; these only parse input and call gitlab/
server/test     API tests, and the mock GitLab they run against

client/src
  api/          calls to the server
  hooks/        data loading and changes (TanStack Query)
  components/   generic UI pieces
  features/     connect screen, group and project browser, variables, .env files
  layout/       page shell
```

`npm test` runs the tests and `npm run typecheck` checks types.

## Security

- The access token is kept in server memory only. The browser gets a random session id in an
  `HttpOnly`, `SameSite=Strict` cookie. Restarting the server disconnects everyone.
- The server listens on `127.0.0.1` by default. Before exposing it to others, put it behind HTTPS, set
  `COOKIE_SECURE=true`, and list your instance in `GITLAB_ALLOWED_HOSTS`.
- Values are concealed on screen until revealed, but they are sent to the browser, as in GitLab's own
  settings page. Hidden variables are the exception: GitLab never returns their values.
