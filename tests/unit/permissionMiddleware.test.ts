import { configureStore } from '@reduxjs/toolkit';
import authReducer, { sessionLoaded } from '@/store/slices/authSlice';
import projectsReducer, { projectUpdateOptimistic } from '@/store/slices/projectsSlice';
import { permissionMiddleware } from '@/store/middleware/permissionMiddleware';

function makeTestStore(roles: string[]) {
  return configureStore({
    reducer: { auth: authReducer, projects: projectsReducer },
    middleware: (g) => g().concat(permissionMiddleware),
    preloadedState: {
      auth: {
        session: {
          userId: 'u1',
          tenantId: 't1',
          roles,
          email: 'e@e',
          displayName: 'D',
          expiresAt: Date.now() + 10_000,
        },
        status: 'authenticated' as const,
      },
      projects: { byId: { p1: { id: 'p1', tenantId: 't1', ownerId: 'u1', title: 't', status: 'draft', updatedAt: 0 } }, ids: ['p1'], loading: false },
    },
  });
}

describe('permissionMiddleware', () => {
  it('blocks project updates from guests', () => {
    const store = makeTestStore(['guest']);
    store.dispatch(projectUpdateOptimistic({ id: 'p1', change: { title: 'new' } }));
    expect(store.getState().projects.byId.p1.pendingChange).toBeUndefined();
  });

  it('allows project updates from admins', () => {
    const store = makeTestStore(['admin']);
    store.dispatch(projectUpdateOptimistic({ id: 'p1', change: { title: 'new' } }));
    expect(store.getState().projects.byId.p1.pendingChange).toEqual({ title: 'new' });
  });

  it('emits permissionDenied action on block', () => {
    const store = makeTestStore(['guest']);
    const seen: string[] = [];
    store.subscribe(() => seen.push('updated'));
    const action: { type: string; payload?: unknown } = store.dispatch(
      projectUpdateOptimistic({ id: 'p1', change: { title: 'new' } }),
    ) as unknown as { type: string };
    expect(action.type).toBe('auth/permissionDenied');
  });
});
