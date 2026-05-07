import { renderHook } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import authReducer, { sessionLoaded } from '@/store/slices/authSlice';
import { usePermission } from '@/hooks/usePermission';
import type { ReactNode } from 'react';

function withStore(roles: string[]) {
  const store = configureStore({ reducer: { auth: authReducer } });
  store.dispatch(
    sessionLoaded({
      userId: 'u1',
      tenantId: 't1',
      roles,
      email: 'e@e',
      displayName: 'D',
      expiresAt: Date.now() + 10_000,
    }),
  );
  return ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
}

describe('usePermission', () => {
  it('returns true when role grants permission', () => {
    const wrapper = withStore(['admin']);
    const { result } = renderHook(() => usePermission('project:delete'), { wrapper });
    expect(result.current).toBe(true);
  });

  it('returns false for missing permission', () => {
    const wrapper = withStore(['guest']);
    const { result } = renderHook(() => usePermission('project:delete'), { wrapper });
    expect(result.current).toBe(false);
  });
});
