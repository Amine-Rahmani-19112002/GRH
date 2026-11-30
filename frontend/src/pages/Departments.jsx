import { useEffect, useState } from "react";
import api from "../api/axios";
import { Pencil } from "lucide-react";

const emptyForm = { name: "", description: "", manager: "", active: true };

function Departments() {
  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  };

  const load = async () => {
    try {
      const { data } = await api.get("/departments");
      setDepartments(data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    load();
    api.get("/employees").then((res) => setEmployees(res.data)).catch(() => {});
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === "checkbox" ? checked : value });
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...form, manager: form.manager || null };
    try {
      if (editingId) {
        await api.put(`/departments/${editingId}`, payload);
        notify("success", "Département modifié");
      } else {
        await api.post("/departments", payload);
        notify("success", "Département créé");
      }
      resetForm();
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleEdit = (dep) => {
    setForm({
      name: dep.name,
      description: dep.description || "",
      manager: dep.manager?._id || "",
      active: dep.active,
    });
    setEditingId(dep._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce département ?")) return;
    try {
      await api.delete(`/departments/${id}`);
      notify("success", "Département supprimé");
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Suppression impossible");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Départements</h1>
          <p className="muted">Structure organisationnelle de l'entreprise</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
        >
          {showForm ? "Fermer le formulaire" : "+ Ajouter un département"}
        </button>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {showForm && (
        <div className="card">
          <h2>{editingId ? "Modifier le département" : "Ajouter un département"}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>Nom</label>
                <input name="name" value={form.name} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Responsable</label>
                <select name="manager" value={form.manager} onChange={handleChange}>
                  <option value="">-- Aucun --</option>
                  {employees.map((emp) => (
                    <option key={emp._id} value={emp._id}>
                      {emp.prenom} {emp.nom}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field full">
                <label>Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} />
              </div>
              <div className="field">
                <label className="checkbox">
                  <input type="checkbox" name="active" checked={form.active} onChange={handleChange} />
                  Département actif
                </label>
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Enregistrer" : "Créer"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        {departments.length === 0 ? (
          <div className="empty">Aucun département pour le moment</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Nom</th>
                  <th>Description</th>
                  <th>Responsable</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dep) => (
                  <tr key={dep._id}>
                    <td><strong>{dep.name}</strong></td>
                    <td>{dep.description || "—"}</td>
                    <td>
                      {dep.manager ? `${dep.manager.prenom} ${dep.manager.nom}` : "—"}
                    </td>
                    <td>
                      <span className={`badge ${dep.active ? "badge-success" : "badge-neutral"}`}>
                        {dep.active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-warning btn-icon" title="Modifier" onClick={() => handleEdit(dep)}>
                          <Pencil size={15} strokeWidth={1.8} />
                        </button>
                        <button className="btn btn-danger btn-icon" title="Supprimer" onClick={() => handleDelete(dep._id)}>
                          ✕
                        </button>
                      </div>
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

export default Departments;