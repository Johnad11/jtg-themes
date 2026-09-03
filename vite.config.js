import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    envPrefix: ['VITE_', 'PAYSTACK_'],
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'resend-dev-server',
        configureServer(server) {
          server.middlewares.use('/api/send-email', (req, res) => {
            if (req.method !== 'POST') {
              res.statusCode = 405;
              res.end(JSON.stringify({ error: 'Method not allowed' }));
              return;
            }

            let body = '';
            req.on('data', chunk => {
              body += chunk;
            });

            req.on('end', async () => {
              res.setHeader('Content-Type', 'application/json');
              try {
                const { to, subject, html } = JSON.parse(body || '{}');
                const apiKey = env.RESEND_API_KEY || process.env.RESEND_API_KEY;

                if (!apiKey) {
                  res.statusCode = 200;
                  res.end(JSON.stringify({
                    simulated: true,
                    message: 'RESEND_API_KEY not yet provided in .env; email recorded in local simulator.'
                  }));
                  return;
                }

                const fromAddress = env.RESEND_FROM_EMAIL || 'JTG Themes <onboarding@resend.dev>';
                const response = await fetch('https://api.resend.com/emails', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                  },
                  body: JSON.stringify({
                    from: fromAddress,
                    to: Array.isArray(to) ? to : [to],
                    subject,
                    html
                  })
                });

                const data = await response.json();
                res.statusCode = response.ok ? 200 : 400;
                res.end(JSON.stringify(data));
              } catch (err) {
                res.statusCode = 500;
                res.end(JSON.stringify({ error: err.message }));
              }
            });
          });
        }
      }
    ],
  };
});
