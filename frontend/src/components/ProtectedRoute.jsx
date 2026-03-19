import React from 'react';
import { Navigate } from 'react-router-dom';
import { getToken } from '../utils/api';

function getLandingForRole(role) {
  switch(role){
    case 'admin': return '/admin'
    case 'manager': return '/manager'
    case 'caissier': return '/caissier'
    default: return '/'
  }
}

const ProtectedRoute = ({ children, currentUser, allowedRoles }) => {
  if (!getToken()) {
    return <Navigate to="/login" replace />;
  }

  if (!currentUser) {
    // Still loading user info
    return <div>Chargement...</div>;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    return <Navigate to={getLandingForRole(currentUser.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;
