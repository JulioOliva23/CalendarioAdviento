import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useRoute } from './hooks/useRoute';
import './index.css';
import { Admin2Page } from './pages/Admin2Page';
import { AdminPage } from './pages/AdminPage';

function Root() {
  const { route, navigate } = useRoute();
  if (route === '/admin') return <AdminPage />;
  if (route === '/admin2') return <Admin2Page />;
  return <App route={route} navigate={navigate} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
