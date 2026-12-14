import { Navigate } from 'react-router';

/** Old URL; Nginx returns a 301 to /gyms. This covers client-side navigation. */
export default function Locations() {
  return <Navigate to="/gyms" replace />;
}
