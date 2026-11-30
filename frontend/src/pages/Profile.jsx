import { useEffect, useState } from "react";
import api from "../api/axios";
import { isAdmin } from "../utils/auth";

const emptyPwd = { currentPassword: "", newPassword: "", confirmPassword: "" };

function Profile() {
  const [profile, setProfile] = useState(null);
  const [pwd, setPwd] = useState(emptyPwd);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  useEffect(() => {
    api
      .get("/auth/profile")
      .then((res) => setProfile(res.data))
      .catch((err) => notify("error", err.response?.data?.message || "Erreur de chargement"));
  }, []);

  const handleChange = (e) => setPwd({ ...pwd, [e.target.name]: e.target.value });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    if (pwd.newPassword !== pwd.confirmPassword) {
      return notify("error", "Les deux nouveaux mots de passe ne correspondent pas");
    }
    setSaving(true);
    try {
      await api.put("/auth/change-password", {
        currentPassword: pwd.currentPassword,
        newPassword: pwd.newPassword,
      });
      notify("success", "Mot de passe modifié avec succès");
      setPwd(emptyPwd);
    } catch (err) {
      notify("error", err.response?.data?.message || "Modification impossible");
    } finally {
      setSaving(false);
    }
  };

  if (!profile) return <p className="muted">Chargement du profil...</p>;

  const emp = profile.employee;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Mon profil</h1>
          <p className="muted">Vos informations personnelles et professionnelles</p>
        </div>
        <span className={`badge ${isAdmin() ? "badge-primary" : "badge-info"}`}>
          {profile.role === "admin" ? "Administrateur RH" : "Employé"}
        </span>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      <div className="card">
        <h2>Informations du compte</h2>
        <div className="info-grid">
          <div className="info-item">
            <small>Nom affiché</small>
            <strong>{profile.name}</strong>
          </div>
          <div className="info-item">
            <small>Email</small>
            <strong>{profile.email}</strong>
          </div>
          <div className="info-item">
            <small>Rôle</small>
            <strong>{profile.role}</strong>
          </div>
        </div>
      </div>

      {emp ? (
        <div className="card">
          <h2>Fiche employé</h2>
          <div className="info-grid">
            <div className="info-item"><small>Matricule</small><strong>{emp.matricule}</strong></div>
            <div className="info-item"><small>Nom complet</small><strong>{emp.prenom} {emp.nom}</strong></div>
            <div className="info-item"><small>Poste</small><strong>{emp.poste}</strong></div>
            <div className="info-item"><small>Département</small><strong>{emp.departement}</strong></div>
            <div className="info-item"><small>Type de contrat</small><strong>{emp.typeContrat}</strong></div>
            <div className="info-item">
              <small>Date d'embauche</small>
              <strong>{new Date(emp.dateEmbauche).toLocaleDateString()}</strong>
            </div>
            <div className="info-item"><small>Téléphone</small><strong>{emp.telephone || "—"}</strong></div>
            <div className="info-item"><small>Adresse</small><strong>{emp.adresse || "—"}</strong></div>
            <div className="info-item">
              <small>Statut</small>
              <span className={`badge ${emp.statut === "Actif" ? "badge-success" : "badge-warning"}`}>
                {emp.statut}
              </span>
            </div>
          </div>
        </div>
      ) : (
        <div className="alert alert-error">Aucune fiche employé n'est liée à ce compte.</div>
      )}

      <div className="card">
        <h2>Changer le mot de passe</h2>
        <form onSubmit={handlePasswordChange} style={{ maxWidth: 520 }}>
          <div className="form-stack" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="field">
              <label>Mot de passe actuel</label>
              <input type="password" name="currentPassword" value={pwd.currentPassword} onChange={handleChange} required />
            </div>
            <div className="field">
              <label>Nouveau mot de passe</label>
              <input type="password" name="newPassword" minLength={6} value={pwd.newPassword} onChange={handleChange} required />
            </div>
            <div className="field">
              <label>Confirmer le nouveau mot de passe</label>
              <input type="password" name="confirmPassword" minLength={6} value={pwd.confirmPassword} onChange={handleChange} required />
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Enregistrement..." : "Mettre à jour"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}

export default Profile;