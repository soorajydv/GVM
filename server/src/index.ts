import { createApp } from './app.js';
import { env } from './config/env.js';

createApp().listen(env.PORT, env.HOST, (error) => {
  if (error) throw error;
  console.log(`GitLab Variable Manager running at http://${env.HOST}:${env.PORT}`);
});
