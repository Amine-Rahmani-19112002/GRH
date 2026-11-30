import { useEffect, useState } from "react";
import api from "../api/axios";
import { Pencil } from "lucide-react";
import { getUser, isAdmin } from "../utils/auth";

const TYPES = ["Absence", "Retard", "Départ anticipé", "Télétravail"];

const typeBadge = {
  Absence: "badge-danger",
  Retard: "badge-warning",
  "Départ anticipé": "badge-info",
  "Télétravail": "badge-primary",
};

const emptyForm = {
  employee: "",
  date: "",
  type: "Absence",
  motif: "",
  justifiee: false,
  heureArrivee: "",
  heureDepart: "",
  retardMinutes: 0,
  commentaire: "",
};

function Absences() {
  const admin = isAdmin();
  const user = getUser();

  const [absences, setAbsences] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filterType, setFilterType] = useState("");
  const [filterJustifiee, setFilterJustifiee] = useState("");
  const [filterMonth, setFilterMonth] = useState("");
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
      const { data } = await api.get("/absences", {
        params: {
          type: filterType || undefined,
          justifiee: filterJustifiee || undefined,
          month: filterMonth || undefined,
        },
      });
      // Un employé ne voit que ses propres enregistrements
      setAbsences(admin ? data : data.filter((a) => a.employee?._id === user?.employee));
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    load();
  }, [filterType, filterJustifiee, filterMonth]);

  useEffect(() => {
    if (admin) {
      api.get("/employees").then((res) => setEmployees(res.data)).catch(() => {});
    }
  }, [admin]);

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
        await api.put(`/absences/${editingId}`, form);
        notify("success", "Enregistrement modifié");
      } else {
        await api.post("/absences", form);
        notify("success", "Enregistrement ajouté");
      }
      resetForm();
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleEdit = (a) => {
    setForm({
      employee: a.employee?._id || "",
      date: a.date?.slice(0, 10) || "",
      type: a.type,
      motif: a.motif || "",
      justifiee: a.justifiee,
      heureArrivee: a.heureArrivee || "",
      heureDepart: a.heureDepart || "",
      retardMinutes: a.retardMinutes || 0,
      commentaire: a.commentaire || "",
    });
    setEditingId(a._id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cet enregistrement ?")) return;
    try {
      await api.delete(`/absences/${id}`);
      notify("success", "Enregistrement supprimé");
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Suppression impossible");
    }
  };

  const showDelayFields = form.type === "Retard" || form.type === "Départ anticipé";

  return (
    <>
      <div className="page-header">
        <div>
          <h1>{admin ? "Absences et retards" : "Mes absences et retards"}</h1>
          <p className="muted">{absences.length} enregistrement(s)</p>
        </div>
        {admin && (
          <button
            className="btn btn-primary"
            onClick={() => (showForm ? resetForm() : setShowForm(true))}
          >
            {showForm ? "Fermer le formulaire" : "+ Ajouter une absence"}
          </button>
        )}
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      {admin && showForm && (
        <div className="card">
          <h2>{editingId ? "Modifier l'enregistrement" : "Ajouter une absence ou un retard"}</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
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
              <div className="field">
                <label>Date</label>
                <input type="date" name="date" value={form.date} onChange={handleChange} required />
              </div>
              <div className="field">
                <label>Type</label>
                <select name="type" value={form.type} onChange={handleChange}>
                  {TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label>Motif</label>
                <input name="motif" value={form.motif} onChange={handleChange} placeholder="Ex : transport" />
              </div>

              {showDelayFields && (
                <>
                  <div className="field">
                    <label>Heure d'arrivée</label>
                    <input type="time" name="heureArrivee" value={form.heureArrivee} onChange={handleChange} />
                  </div>
                  <div className="field">
                    <label>Heure de départ</label>
                    <input type="time" name="heureDepart" value={form.heureDepart} onChange={handleChange} />
                  </div>
                  <div className="field">
                    <label>Minutes de retard</label>
                    <input type="number" min="0" name="retardMinutes" value={form.retardMinutes} onChange={handleChange} />
                  </div>
                </>
              )}

              <div className="field">
                <label className="checkbox">
                  <input type="checkbox" name="justifiee" checked={form.justifiee} onChange={handleChange} />
                  Justifiée
                </label>
              </div>

              <div className="field full">
                <label>Commentaire</label>
                <textarea name="commentaire" value={form.commentaire} onChange={handleChange} />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">
                {editingId ? "Enregistrer" : "Ajouter"}
              </button>
              <button type="button" className="btn btn-secondary" onClick={resetForm}>
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="card">
        <div className="toolbar">
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}>
            <option value="">Tous les types</option>
            {TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <select value={filterJustifiee} onChange={(e) => setFilterJustifiee(e.target.value)}>
            <option value="">Justification : tous</option>
            <option value="true">Justifiées</option>
            <option value="false">Non justifiées</option>
          </select>
          <input
            type="month"
            max={new Date().toLocaleDateString("en-CA").slice(0, 7)}
            value={filterMonth}
            onChange={(e) => setFilterMonth(e.target.value)}
          />
        </div>

        {absences.length === 0 ? (
          <div className="empty">Aucun enregistrement</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  {admin && <th>Employé</th>}
                  <th>Type</th>
                  <th>Motif</th>
                  <th>Justifiée</th>
                  <th>Retard</th>
                  {admin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {absences.map((a) => (
                  <tr key={a._id}>
                    <td>{new Date(a.date).toLocaleDateString()}</td>
                    {admin && (
                      <td>
                        <strong>{a.employee?.prenom} {a.employee?.nom}</strong>
                      </td>
                    )}
                    <td>
                      <span className={`badge ${typeBadge[a.type] || ""}`}>{a.type}</span>
                    </td>
                    <td>{a.motif || "—"}</td>
                    <td>
                      <span className={`badge ${a.justifiee ? "badge-success" : "badge-danger"}`}>
                        {a.justifiee ? "Oui" : "Non"}
                      </span>
                    </td>
                    <td>{a.retardMinutes ? `${a.retardMinutes} min` : "—"}</td>
                    {admin && (
                      <td>
                        <div className="actions">
                          <button className="btn btn-warning btn-icon" title="Modifier" onClick={() => handleEdit(a)}>
                            <Pencil size={15} strokeWidth={1.8} />
                          </button>
                          <button className="btn btn-danger btn-icon" title="Supprimer" onClick={() => handleDelete(a._id)}>
                            ✕
                          </button>
                        </div>
                      </td>
                    )}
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

export default Absences;