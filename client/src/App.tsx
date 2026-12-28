import { Navigate, Route, Routes } from 'react-router-dom';
import { Button } from './components/Button';
import { Notice } from './components/Notice';
import { ConnectPage } from './features/connect/ConnectPage';
import { VariablesPage } from './features/variables/VariablesPage';
import { useSession } from './hooks/useSession';
import { Workspace } from './layout/Workspace';

export function App() {
  const session = useSession();

  if (session.isPending) return null;
  if (session.isError) {
    return (
      <Notice
        tone="danger"
        title="Could not start"
        action={<Button onClick={() => session.refetch()}>Try again</Button>}
      >
        {session.error.message}
      </Notice>
    );
  }

  const { connection, defaultGitlabUrl } = session.data;
  if (!connection) return <ConnectPage defaultGitlabUrl={defaultGitlabUrl} />;

  return (
    <Routes>
      <Route element={<Workspace connection={connection} />}>
        <Route index element={<Notice title="Choose a group or project">Its CI/CD variables will show here.</Notice>} />
        <Route path="groups/:id" element={<VariablesPage kind="group" />} />
        <Route path="projects/:id" element={<VariablesPage kind="project" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
