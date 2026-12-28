import { useState, type FormEvent } from 'react';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { useConnect } from '../../hooks/useSession';
import './connect.css';

export function ConnectPage({ defaultGitlabUrl }: { defaultGitlabUrl: string }) {
  const [gitlabUrl, setGitlabUrl] = useState(defaultGitlabUrl);
  const [token, setToken] = useState('');
  const connect = useConnect();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    connect.mutate({ gitlabUrl: gitlabUrl.trim(), token });
  };

  return (
    <main className="connect">
      <form className="connect__form" onSubmit={submit}>
        <img src="/favicon.svg" alt="" width={40} height={40} />
        <h1>Connect to GitLab</h1>
        <p>Browse your groups and projects, and manage their CI/CD variables in one place.</p>

        <Field label="GitLab URL">
          {(control) => (
            <input
              {...control}
              type="url"
              required
              value={gitlabUrl}
              onChange={(event) => setGitlabUrl(event.target.value)}
            />
          )}
        </Field>
        <Field
          label="Access token"
          hint={
            <>
              Needs the <code>api</code> scope. It stays in the server’s memory until you disconnect or the session
              ends, and is never saved in this browser.
            </>
          }
        >
          {(control) => (
            <input
              {...control}
              type="password"
              required
              autoFocus
              autoComplete="off"
              value={token}
              onChange={(event) => setToken(event.target.value)}
            />
          )}
        </Field>

        {connect.error && (
          <p className="form-error" role="alert">
            {connect.error.message}
          </p>
        )}
        <Button type="submit" variant="primary" busy={connect.isPending}>
          Connect
        </Button>
      </form>
    </main>
  );
}
