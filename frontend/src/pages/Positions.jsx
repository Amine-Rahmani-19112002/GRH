import { useEffect, useState } from "react";
import api from "../api/axios";
import { Pencil } from "lucide-react";

const emptyForm = {
  title: "",
  department: "",
  description: "",
  minimumSalary: 0,
  maximumSalary: 0,
  active: true,
};

function Positions() {
  const [positions, setPositions] = useState([]);
  const [departments, setDepartments] = useState([]);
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
      const { data } = await api.get("/positions");
      setPositions(data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    load();
    api.get("/departments").then((res) => setDepartments(res.data)).catch(() => {});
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
    try {
      if (editingId) {
        await api.put(`/positions/${editingId}`, form);
        notify("success", "Poste modifié");
      } else {
        await api.post("/positions", form);
        notify("success", "Poste créé");
      }
      resetForm();
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleEdit = (pos) => {
    setForm({
      title: pos.title,
      department: pos.department?._id || "",
      description: pos.description || "",
      minimumSalary: pos.minimumSalary || 0,
      maximumSalary: pos.maximumSalary || 0,
      active: pos.active,
    });
    setEditingId(pos._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer ce poste ?")) return;
    try {
      await api.delete(`/positions/${id}`);
      notify("success", "Poste supprimé");
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Suppression impossible");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Postes</h1>
          <p className="muted">Fonctions rattachées aux départements</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => (showForm ? resetForm() : setShowForm(true))}
        >
          {showForm ? "Fermer le formulaire" : "+ Ajouter un poste"}
        </button>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {showForm && (
        <div className="card">
          <h2>{editingId ? "Modifier le poste" : "Ajouter un poste"}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="field">
                <label>Intitulé</label>
                <input name="title" value={form.title} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Département</label>
                <select name="department" value={form.department} onChange={handleChange} required>
                  <option value="">-- Choisir --</option>
                  {departments.map((dep) => (
                    <option key={dep._id} value={dep._id}>
                      {dep.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Salaire minimum (TND)</label>
                <input type="number" min="0" name="minimumSalary" value={form.minimumSalary} onChange={handleChange} />
              </div>
              <div className="field">
                <label>Salaire maximum (TND)</label>
                <input type="number" min="0" name="maximumSalary" value={form.maximumSalary} onChange={handleChange} />
              </div>
              <div className="field full">
                <label>Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} />
              </div>
              <div className="field">
                <label className="checkbox">
                  <input type="checkbox" name="active" checked={form.active} onChange={handleChange} />
                  Poste actif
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
        {positions.length === 0 ? (
          <div className="empty">Aucun poste pour le moment</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Intitulé</th>
                  <th>Département</th>
                  <th>Fourchette salariale</th>
                  <th>Statut</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((pos) => (
                  <tr key={pos._id}>
                    <td>
                      <strong>{pos.title}</strong>
                      {pos.description && (
                        <small className="muted" style={{ display: "block" }}>{pos.description}</small>
                      )}
                    </td>
                    <td>
                      <span className="badge badge-primary">{pos.department?.name || "—"}</span>
                    </td>
                    <td>
                      {pos.minimumSalary} – {pos.maximumSalary} TND
                    </td>
                    <td>
                      <span className={`badge ${pos.active ? "badge-success" : "badge-neutral"}`}>
                        {pos.active ? "Actif" : "Inactif"}
                      </span>
                    </td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-warning btn-icon" title="Modifier" onClick={() => handleEdit(pos)}>
                          <Pencil size={15} strokeWidth={1.8} />
                        </button>
                        <button className="btn btn-danger btn-icon" title="Supprimer" onClick={() => handleDelete(pos._id)}>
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

export default Positions;
