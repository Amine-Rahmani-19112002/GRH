import { useEffect, useState } from "react";
import api from "../api/axios";
import { getUser, isAdmin } from "../utils/auth";

const TYPES = [
  "Congé annuel",
  "Congé maladie",
  "Congé sans solde",
  "Congé maternité",
  "Congé paternité",
  "Autre",
];

const statusBadge = {
  "En attente": "badge-warning",
  "Approuvé": "badge-success",
  "Refusé": "badge-danger",
  "Annulé": "badge-neutral",
};

const emptyForm = { employee: "", typeConge: "Congé annuel", dateDebut: "", dateFin: "", motif: "" };

function Leaves() {
  const admin = isAdmin();
  const user = getUser();

  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filterStatut, setFilterStatut] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [comments, setComments] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  };

  const loadLeaves = async () => {
    try {
      const { data } = await api.get("/leaves", {
        params: { statut: filterStatut || undefined },
      });
      setLeaves(data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [filterStatut]);

  useEffect(() => {
    if (admin) {
      api.get("/employees").then((res) => setEmployees(res.data)).catch(() => {});
    }
  }, [admin]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const payload = admin ? form : { ...form, employee: undefined };
      await api.post("/leaves", payload);
      notify("success", "Demande créée (en attente de validation)");
      setForm(emptyForm);
      setShowForm(false);
      loadLeaves();
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur lors de la création");
    }
  };

  const handleReview = async (id, action) => {
    try {
      await api.put(`/leaves/${id}/${action}`, {
        commentaireAdmin: comments[id] || "",
      });
      notify("success", action === "approve" ? "Demande approuvée" : "Demande refusée");
      loadLeaves();
    } catch (err) {
      notify("error", err.response?.data?.message || "Action impossible");
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm("Annuler cette demande ?")) return;
    try {
      await api.delete(`/leaves/${id}`);
      notify("success", "Demande annulée");
      loadLeaves();
    } catch (err) {
      notify("error", err.response?.data?.message || "Annulation impossible");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{admin ? "Gestion des congés" : "Mes congés"}</h1>
          <p className="muted">
            {admin ? "Validez ou refusez les demandes des employés" : "Suivez vos demandes de congé"}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? "Fermer" : "+ Nouveau congé"}
        </button>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {showForm && (
        <div className="card">
          <h2>Nouvelle demande de congé</h2>
          <form onSubmit={handleCreate}>
            <div className="form-grid">
              {admin && (
                <div className="field">
                  <label>Employé</label>
                  <select name="employee" value={form.employee} onChange={handleChange} required>
                    <option value="">-- Choisir --</option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {emp.prenom} {emp.nom}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="field">
                <label>Type de congé</label>
                <select name="typeConge" value={form.typeConge} onChange={handleChange}>
                  {TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Date de début</label>
                <input type="date" name="dateDebut" value={form.dateDebut} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Date de fin</label>
                <input type="date" name="dateFin" value={form.dateFin} onChange={handleChange} required />
              </div>
              <div className="field full">
                <label>Motif</label>
                <textarea name="motif" value={form.motif} onChange={handleChange} required />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Envoyer la demande</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <select value={filterStatut} onChange={(e) => setFilterStatut(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option>En attente</option>
            <option>Approuvé</option>
            <option>Refusé</option>
            <option>Annulé</option>
          </select>
        </div>

        {leaves.length === 0 ? (
          <div className="empty">Aucune demande de congé</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {admin && <th>Employé</th>}
                  <th>Type</th>
                  <th>Période</th>
                  <th>Jours</th>
                  <th>Motif</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leaves.map((leave) => {
                  const pending = leave.statut === "En attente";
                  const isOwner = leave.createdBy?._id === user?.id;
                  return (
                    <tr key={leave._id}>
                      {admin && (
                        <td>
                          <strong>{leave.employee?.prenom} {leave.employee?.nom}</strong>
                          <br />
                          <small className="muted">{leave.employee?.departement}</small>
                        </td>
                      )}
                      <td>{leave.typeConge}</td>
                      <td>
                        {new Date(leave.dateDebut).toLocaleDateString()} →{" "}
                        {new Date(leave.dateFin).toLocaleDateString()}
                      </td>
                      <td>{leave.nombreJours}</td>
                      <td>{leave.motif}</td>
                      <td>
                        <span className={`badge ${statusBadge[leave.statut] || ""}`}>
                          {leave.statut}
                        </span>
                        {leave.commentaireAdmin && (
                          <small className="muted" style={{ display: "block", marginTop: 4 }}>
                            {leave.commentaireAdmin}
                          </small>
                        )}
                      </td>
                      <td>
                        {pending && admin && (
                          <div className="actions" style={{ flexDirection: "column" }}>
                            <input
                              placeholder="Commentaire (optionnel)"
                              value={comments[leave._id] || ""}
                              onChange={(e) =>
                                setComments({ ...comments, [leave._id]: e.target.value })
                              }
                            />
                            <div className="actions">
                              <button className="btn btn-success btn-sm" onClick={() => handleReview(leave._id, "approve")}>
                                Approuver
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => handleReview(leave._id, "reject")}>
                                Refuser
                              </button>
                            </div>
                          </div>
                        )}
                        {pending && (admin || isOwner) && (
                          <button className="btn btn-secondary btn-icon" title="Annuler la demande" onClick={() => handleCancel(leave._id)}>
                            ✕
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default Leaves;