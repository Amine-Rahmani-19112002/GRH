import { useEffect, useState } from "react";
import api from "../api/axios";

function Users() {
  const [users, setUsers] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  };

  const load = async () => {
    try {
      const [usersRes, empRes] = await Promise.all([
        api.get("/users"),
        api.get("/employees"),
      ]);
      setUsers(usersRes.data);
      setEmployees(empRes.data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Employés qui n'ont pas encore de compte
  const linkedIds = users.map((u) => u.employee?._id).filter(Boolean);
  const availableEmployees = employees.filter((e) => !linkedIds.includes(e._id));

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post("/users/employee", { employeeId, password });
      notify("success", "Compte employé créé avec succès");
      setEmployeeId("");
      setPassword("");
      setShowForm(false);
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Création impossible");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Comptes utilisateurs</h1>
          <p className="muted">{users.length} compte(s) — {availableEmployees.length} employé(s) sans compte</p>
        </div>
        <button
          className="btn btn-primary"
          disabled={availableEmployees.length === 0}
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? "Fermer" : "+ Ajouter un compte"}
        </button>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {showForm && (
        <div className="card">
          <h2>Créer un compte pour un employé</h2>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              <div className="field">
                <label>Employé</label>
                <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} required>
                  <option value="">-- Choisir --</option>
                  {availableEmployees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.prenom} {emp.nom} ({emp.email})
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Mot de passe initial</label>
                <input
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Créer le compte</button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {users.length === 0 ? (
          <div className="empty">Aucun compte</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Email</th>
                  <th>Rôle</th>
                  <th>Fiche employé</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.role === "admin" ? "badge-primary" : "badge-info"}`}>
                        {u.role === "admin" ? "Administrateur" : "Employé"}
                      </span>
                    </td>
                    <td>
                      {u.employee
                        ? `${u.employee.matricule} — ${u.employee.departement}`
                        : <span className="muted">Aucune</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default Users;