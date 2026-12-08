import app from './app.js';
import { env } from './config/env.js';
import { firebaseInitMessage } from './config/firebaseAdmin.js';

app.listen(env.port, () => {
  console.log(`SmartFlow Backend listening on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
  console.log(`Firebase Admin: ${firebaseInitMessage}`);
});
