import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { useRoute } from './hooks/useRoute';
import './index.css';
import { AdminPage } from './pages/AdminPage';

function Root() {
  const { route, navigate } = useRoute();
  if (route === '/admin') return <AdminPage />;
  return <App route={route} navigate={navigate} />;
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
