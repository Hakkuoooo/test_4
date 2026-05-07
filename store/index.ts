import { configureStore, type Middleware } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import tenantReducer from './slices/tenantSlice';
import projectsReducer from './slices/projectsSlice';
import collabReducer from './slices/collabSlice';
import { auditMiddleware } from './middleware/auditMiddleware';
import { permissionMiddleware } from './middleware/permissionMiddleware';
import { socketMiddleware } from './middleware/socketMiddleware';

export const makeStore = () =>
  configureStore({
    reducer: {
      auth: authReducer,
      tenant: tenantReducer,
      projects: projectsReducer,
      collab: collabReducer,
    },
    middleware: (getDefault) =>
      getDefault({
        serializableCheck: {
          // socket events carry non-serializable handles; checked separately
          ignoredActions: ['collab/socketConnected', 'collab/socketDisconnected'],
        },
      }).concat(permissionMiddleware as Middleware, auditMiddleware as Middleware, socketMiddleware as Middleware),
  });

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
