import { useEffect, useMemo, useState } from "react";
import { Pencil, Search } from "lucide-react";
import api from "../api/axios";
import Modal from "../components/Modal";

const emptyForm = {
  matricule: "",
  nom: "",
  prenom: "",
  email: "",
  telephone: "",
  adresse: "",
  poste: "",
  departement: "",
  typeContrat: "CDI",
  dateEmbauche: "",
  salaire: 0,
  statut: "Actif",
};

const STATUS_CLASS = {
  Actif: "pill-actif",
  Inactif: "pill-inactif",
  "En congé": "pill-conge",
};

const initials = (emp) =>
  `${emp.prenom?.[0] || ""}${emp.nom?.[0] || ""}`.toUpperCase();

function Field({ label, required = false, full = false, children }) {
  return (
    <div className={`field${full ? " full" : ""}`}>
      <label>
        {label}
        {required && <span className="req">*</span>}
      </label>
      {children}
    </div>
  );
}

function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [statut, setStatut] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const notify = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 3500);
  };

  // Une seule requête : la liste complète, filtrée côté client
  const load = async () => {
    try {
      const { data } = await api.get("/employees");
      setEmployees(data);
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur de chargement");
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((e) => {
      const matchSearch =
        !q ||
        [e.nom, e.prenom, e.email, e.matricule].some((v) =>
          String(v || "").toLowerCase().includes(q)
        );
      const matchStatut = !statut || e.statut === statut;
      return matchSearch && matchStatut;
    });
  }, [employees, search, statut]);

  const counts = useMemo(
    () => ({
      total: employees.length,
      actifs: employees.filter((e) => e.statut === "Actif").length,
      inactifs: employees.filter((e) => e.statut === "Inactif").length,
      conge: employees.filter((e) => e.statut === "En congé").length,
    }),
    [employees]
  );

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const closeForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const openCreate = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
  };

  const handleEdit = (emp) => {
    const { _id, createdAt, updatedAt, __v, ...rest } = emp;
    setForm({
      ...emptyForm,
      ...rest,
      dateEmbauche: rest.dateEmbauche?.slice(0, 10) || "",
    });
    setEditingId(_id);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/employees/${editingId}`, form);
        notify("success", "Employé modifié avec succès");
      } else {
        await api.post("/employees", form);
        notify("success", "Employé ajouté avec succès");
      }
      closeForm();
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Erreur lors de l'enregistrement");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Supprimer cet employé ?")) return;
    try {
      await api.delete(`/employees/${id}`);
      notify("success", "Employé supprimé");
      load();
    } catch (err) {
      notify("error", err.response?.data?.message || "Suppression impossible");
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Collaborateurs</h1>
          <p className="muted">Gérez les fiches de vos employés</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          + Ajouter un employé
        </button>
      </div>

      {message.text && <div className={`alert alert-${message.type}`}>{message.text}</div>}

      <div className="stats-grid">
        <div className="stat-card">
          <div className="value">{counts.total}</div>
          <div className="label">Total collaborateurs</div>
        </div>
        <div className="stat-card success">
          <div className="value">{counts.actifs}</div>
          <div className="label">Actifs</div>
        </div>
        <div className="stat-card danger">
          <div className="value">{counts.inactifs}</div>
          <div className="label">Inactifs</div>
        </div>
        <div className="stat-card warning">
          <div className="value">{counts.conge}</div>
          <div className="label">En congé</div>
        </div>
      </div>

      {showForm && (
        <Modal
          title={editingId ? "Modifier l'employé" : "Ajouter un employé"}
          subtitle="Renseignez la fiche de l'employé. Les champs marqués d'un * sont obligatoires."
          onClose={closeForm}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={closeForm}>
                Annuler
              </button>
              <button
                type="submit"
                form="employee-form"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? "Enregistrement..." : editingId ? "Enregistrer" : "+ Ajouter"}
              </button>
            </>
          }
        >
          <form id="employee-form" onSubmit={handleSubmit}>
            <section className="form-section">
              <h3>👤 Identité</h3>
              <div className="form-grid">
                <Field label="Matricule" required>
                  <input name="matricule" value={form.matricule} onChange={handleChange} placeholder="EMP001" required />
                </Field>
                <Field label="Date d'embauche" required>
                  <input type="date" name="dateEmbauche" value={form.dateEmbauche} onChange={handleChange} required />
                </Field>
                <Field label="Nom" required>
                  <input name="nom" value={form.nom} onChange={handleChange} required />
                </Field>
                <Field label="Prénom" required>
                  <input name="prenom" value={form.prenom} onChange={handleChange} required />
                </Field>
              </div>
            </section>

            <section className="form-section">
              <h3>📞 Coordonnées</h3>
              <div className="form-grid">
                <Field label="Email" required>
                  <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="nom@entreprise.com" required />
                </Field>
                <Field label="Téléphone">
                  <input name="telephone" value={form.telephone} onChange={handleChange} placeholder="22 111 222" />
                </Field>
                <Field label="Adresse" full>
                  <input name="adresse" value={form.adresse} onChange={handleChange} placeholder="Ville, pays" />
                </Field>
              </div>
            </section>

            <section className="form-section">
              <h3>💼 Poste et contrat</h3>
              <div className="form-grid">
                <Field label="Poste" required>
                  <input name="poste" value={form.poste} onChange={handleChange} required />
                </Field>
                <Field label="Département" required>
                  <input name="departement" value={form.departement} onChange={handleChange} required />
                </Field>
                <Field label="Type de contrat">
                  <select name="typeContrat" value={form.typeContrat} onChange={handleChange}>
                    <option>CDI</option>
                    <option>CDD</option>
                    <option>Stage</option>
                    <option>Freelance</option>
                  </select>
                </Field>
                <Field label="Salaire (TND)">
                  <input type="number" min="0" name="salaire" value={form.salaire} onChange={handleChange} />
                </Field>
                <Field label="Statut">
                  <select name="statut" value={form.statut} onChange={handleChange}>
                    <option>Actif</option>
                    <option>Inactif</option>
                    <option>En congé</option>
                  </select>
                </Field>
              </div>
            </section>
          </form>
        </Modal>
      )}

      <div className="card">
        <div className="emp-toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              placeholder="Rechercher par nom, email ou matricule…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select value={statut} onChange={(e) => setStatut(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="Actif">Actif</option>
            <option value="Inactif">Inactif</option>
            <option value="En congé">En congé</option>
          </select>
        </div>

        {filtered.length === 0 ? (
          <div className="empty">Aucun collaborateur trouvé</div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="emp-table">
                <thead>
                  <tr>
                    <th>Collaborateur</th>
                    <th>Matricule</th>
                    <th>Poste</th>
                    <th>Département</th>
                    <th>Contrat</th>
                    <th>Statut</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <div className="emp-cell">
                          <span className="emp-avatar">{initials(emp)}</span>
                          <div className="emp-name">
                            <strong>{emp.prenom} {emp.nom}</strong>
                            <small>{emp.email}</small>
                          </div>
                        </div>
                      </td>
                      <td>{emp.matricule}</td>
                      <td>{emp.poste}</td>
                      <td>{emp.departement}</td>
                      <td>{emp.typeContrat}</td>
                      <td>
                        <span className={`pill ${STATUS_CLASS[emp.statut] || ""}`}>{emp.statut}</span>
                      </td>
                      <td>
                        <div className="emp-actions">
                          <button
                            className="btn btn-warning btn-icon"
                            title="Modifier"
                            onClick={() => handleEdit(emp)}
                          >
                            <Pencil size={15} strokeWidth={1.8} />
                          </button>
                          <button
                            className="btn btn-danger btn-icon"
                            title="Supprimer"
                            onClick={() => handleDelete(emp._id)}
                          >
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="table-footer">
              <span>
                Affichage de {filtered.length} sur {employees.length} collaborateur(s)
              </span>
            </div>
          </>
        )}
      </div>
    </>
  );
}

export default Employees;