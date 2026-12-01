import type { WebAppContext } from '../context.js';
import { renderGuidelinesPage } from '../views/guidelines.view.js';

export function registerGuidelinesRoutes(ctx: WebAppContext) {
  const { app, buildDisplayContext } = ctx;

  app.get('/guidelines', async c => {
    const display = await buildDisplayContext();
    return c.html(renderGuidelinesPage({ display }));
  });
}
