import { MOCK_TOKEN } from './data.js';
import { createMockGitlab } from './gitlab.js';

const PORT = Number(process.env.MOCK_PORT ?? 4100);

createMockGitlab().listen(PORT, '127.0.0.1', () => {
  console.log(`Mock GitLab at http://127.0.0.1:${PORT} (token: ${MOCK_TOKEN})`);
});
