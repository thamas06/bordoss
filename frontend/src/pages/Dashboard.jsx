import React from 'react'
import { Link } from 'react-router-dom'

export default function Dashboard({ currentUser }) {
  if (!currentUser) {
    return <div>Bienvenue ! Veuillez vous connecter pour accéder à votre tableau de bord.</div>
  }

  const role = currentUser.role || 'unknown'

  return (
    <div>
      <h2>Tableau de bord</h2>
      <p>Connecté en tant que <strong>{currentUser.name}</strong> ({role})</p>

      {role === 'admin' && (
        <div>
          <h3>Accès admin</h3>
          <Link to="/admin" className="btn">Aller à l'espace Admin</Link>
        </div>
      )}

      {role === 'manager' && (
        <div>
          <h3>Accès manager</h3>
          <Link to="/manager" className="btn">Aller à l'espace Manager</Link>
        </div>
      )}

      {(role === 'admin' || role === 'manager' || role === 'caissier') && (
        <div style={{marginTop:12}}>
          <h3>Accès caisse</h3>
          <Link to="/caissier" className="btn">Aller à l'espace Caisse</Link>
        </div>
      )}

      {role === 'employee' && (
        <div style={{marginTop:12}}>
          <p>En tant qu'employé, vous n'avez pas d'accès aux pages de gestion.</p>
        </div>
      )}
    </div>
  )
}
