import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { EwasteChatbot } from './components/ai/EwasteChatbot';
import { ToastContainer } from './components/common/ToastContainer';
import { AdminPortalProvider } from './contexts/AdminPortalContext';
import { AuthProvider } from './contexts/AuthContext';
import { CollectorPortalProvider } from './contexts/CollectorPortalContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { RecyclerPortalProvider } from './contexts/RecyclerPortalContext';
import { ToastProvider } from './contexts/ToastContext';
import { UserPortalProvider } from './contexts/UserPortalContext';
import { AppRouter } from './routes/AppRouter';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <UserPortalProvider>
            <RecyclerPortalProvider>
              <CollectorPortalProvider>
                <AdminPortalProvider>
                  <NotificationProvider>
                    <AppRouter />
                    <EwasteChatbot />
                    <ToastContainer />
                  </NotificationProvider>
                </AdminPortalProvider>
              </CollectorPortalProvider>
            </RecyclerPortalProvider>
          </UserPortalProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
};

export default App;
