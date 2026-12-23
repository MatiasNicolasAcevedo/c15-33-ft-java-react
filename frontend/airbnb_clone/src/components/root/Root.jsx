import { AuthProvider } from '../../context/authContext.jsx';
import { Header } from '../header/Header';
import { Outlet, ScrollRestoration } from 'react-router-dom';

const Root = () => {
  return (
    <>
      <AuthProvider>
          <Header/>
          <main><Outlet/></main>
      </AuthProvider>
      <ScrollRestoration/>
    </>
  )
};

export default Root;