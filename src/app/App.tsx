import { RouterProvider } from 'react-router';
import { router } from './routes';
import DisclaimerModal from './components/DisclaimerModal';
import { Analytics } from '@vercel/analytics/react';

export default function App() {
  return (
    <>
      <DisclaimerModal />
      <RouterProvider router={router} />
      <Analytics />
    </>
  );
}