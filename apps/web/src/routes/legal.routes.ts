import type { WebAppContext } from '../context.js';
import { renderPrivacyPage } from '../views/privacy.view.js';

export function registerLegalRoutes(ctx: WebAppContext) {
  const { app, buildDisplayContext } = ctx;

  app.get('/privacy', async c => {
    const display = await buildDisplayContext();
    return c.html(renderPrivacyPage({ display }));
  });
}
