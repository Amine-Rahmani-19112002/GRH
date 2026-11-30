import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import "../styles/dashboard.css";
import { getUser, isAdmin } from "../utils/auth";
import EmployeeDashboard from "./EmployeeDashboard";

const TARGET = 95;

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);
const dayOf = (value) => (value ? String(value).slice(0, 10) : "");
const isMorning = (heure) => {
  if (!heure) return true;
  const h = parseInt(heure.split(":")[0], 10);
  return Number.isNaN(h) || h < 12;
};
const today = () => new Date().toLocaleDateString("en-CA");

function AdminDashboard() {
  const user = getUser();
  const [day, setDay] = useState(today());
  const [stats, setStats] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.get("/dashboard/stats"),
      api.get("/employees"),
      api.get("/absences"),
      api.get("/leaves"),
    ])
      .then(([s, e, a, l]) => {
        setStats(s.data);
        setEmployees(e.data);
        setAbsences(a.data);
        setLeaves(l.data);
      })
      .catch((err) => setError(err.response?.data?.message || "Erreur de chargement"));
  }, []);

  const d = useMemo(() => {
    const activeEmps = employees.filter((e) => e.statut === "Actif");

    const dayAbs = absences.filter((a) => dayOf(a.date) === day);
    const dayLeaves = leaves.filter(
      (l) =>
        l.statut === "Approuvé" &&
        dayOf(l.dateDebut) <= day &&
        dayOf(l.dateFin) >= day
    );

    // Employés absents (absence signalée ou congé approuvé)
    const absentIds = new Set();
    dayAbs
      .filter((a) => a.type === "Absence" && a.employee?._id)
      .forEach((a) => absentIds.add(a.employee._id));
    dayLeaves.forEach((l) => l.employee?._id && absentIds.add(l.employee._id));

    const teleIds = new Set(
      dayAbs.filter((a) => a.type === "Télétravail" && a.employee?._id).map((a) => a.employee._id)
    );
    const lateIds = new Set(
      dayAbs.filter((a) => a.type === "Retard" && a.employee?._id).map((a) => a.employee._id)
    );

    const retards = dayAbs.filter((a) => a.type === "Retard");
    const retardMatin = retards.filter((a) => isMorning(a.heureArrivee)).length;
    const retardAprem = retards.length - retardMatin;

    const presentActive = activeEmps.filter((e) => !absentIds.has(e._id)).length;
    const tauxPresence = pct(presentActive, activeEmps.length);
    const surSite = Math.max(presentActive - teleIds.size, 0);

    const congesJour = dayLeaves.filter((l) => l.typeConge !== "Congé maladie").length;
    const maladieJour = dayLeaves.filter((l) => l.typeConge === "Congé maladie").length;
    const injustifiees = dayAbs.filter((a) => a.type === "Absence" && !a.justifiee);

    // Ponctualité et assiduité par département
    const deptMap = new Map();
    activeEmps.forEach((e) => {
      const key = e.departement || "Non défini";
      if (!deptMap.has(key)) deptMap.set(key, { name: key, total: 0, present: 0, late: 0 });
      const dep = deptMap.get(key);
      dep.total += 1;
      if (!absentIds.has(e._id)) {
        dep.present += 1;
        if (lateIds.has(e._id)) dep.late += 1;
      }
    });
    const departments = [...deptMap.values()].map((dep) => ({
      ...dep,
      assiduite: pct(dep.present, dep.total),
      ponctualite: pct(dep.present - dep.late, dep.present),
    }));

    return {
      total: employees.length,
      activeCount: activeEmps.length,
      tauxPresence,
      surSite,
      teleCount: teleIds.size,
      retardMatin,
      retardAprem,
      absentsTotal: absentIds.size,
      congesJour,
      maladieJour,
      injustifiees,
      departments,
    };
  }, [employees, absences, leaves, day]);

  if (error) return <div className="alert alert-error">{error}</div>;
  if (!stats) return <p className="muted">Chargement du tableau de bord...</p>;

  const dateLabel = new Date(day + "T00:00:00").toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <div>
      <div className="db-header">
        <div>
          <h1>Bonjour, {user?.name} 👋</h1>
          <p>Voici un aperçu de l'activité RH et de la présence — {dateLabel}</p>
        </div>
        <div className="db-date">
          <span>📅</span>
          <input
            type="date"
            value={day}
            max={today()}
            onChange={(e) => {
              const value = e.target.value;
              setDay(value && value > today() ? today() : value);
            }}
          />
        </div>
      </div>

      <div className="db-grid-top">
        {/* Taux de présence */}
        <div className="db-card">
          <div className="db-card-head">
            <div className="db-card-title">Taux de présence<br />aujourd'hui</div>
            <div className="db-icon blue">👥</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="db-big">{d.tauxPresence}%</span>
            <span className={`db-pill ${d.tauxPresence >= TARGET ? "green" : "red"}`}>
              {d.tauxPresence >= TARGET ? "↑ Bon" : "↓ Bas"}
            </span>
          </div>
          <div className="db-progress">
            <span style={{ width: `${d.tauxPresence}%` }} />
          </div>
          <div className="db-row-between">
            <span><strong>{d.surSite}</strong> sur site</span>
            <span><strong>{d.teleCount}</strong> télétravail</span>
          </div>
        </div>

        {/* Retards */}
        <div className="db-card">
          <div className="db-card-head">
            <div className="db-card-title">Retards signalés</div>
          </div>
          <div className="db-split">
            <div>
              <strong>{d.retardMatin}</strong>
              <small>Matin</small>
              <br />
              <small>collaborateur(s)</small>
            </div>
            <div>
              <strong>{d.retardAprem}</strong>
              <small>Après-midi</small>
              <br />
              <small>collaborateur(s)</small>
            </div>
          </div>
          <Link to="/absences" className="db-link">Voir détails →</Link>
        </div>

        {/* Absences du jour */}
        <div className="db-card">
          <div className="db-card-head">
            <div className="db-card-title">Absences du jour</div>
            <span className="db-pill blue">À jour</span>
          </div>
          <div className="db-big">{d.absentsTotal}</div>
          <div className="db-sub">total au registre</div>
          <div className="db-mini-grid">
            <div className="db-mini">
              <strong>{d.congesJour}</strong>
              <small>Congés</small>
            </div>
            <div className="db-mini">
              <strong>{d.maladieJour}</strong>
              <small>Maladie</small>
            </div>
            <div className="db-mini">
              <strong>{d.injustifiees.length}</strong>
              <small>Injustifiées</small>
            </div>
          </div>
        </div>

        {/* Demandes en attente */}
        <div className="db-card">
          <div className="db-card-head">
            <div className="db-card-title">Demandes en attente</div>
            <div className="db-icon solid-blue">✓</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="db-big">{stats.cards.pendingLeaves}</span>
            <span className="db-pill blue">Congés à valider</span>
          </div>
          <div className="db-row-between" style={{ marginTop: 14 }}>
            <span>{stats.cards.pendingLeaves} demande(s) en attente</span>
            <Link to="/leaves" style={{ color: "#4f46e5", fontWeight: 600 }}>→</Link>
          </div>
        </div>
      </div>

      <div className="db-bottom">
        {/* Ponctualité & assiduité par département */}
        <div className="db-card">
          <div className="db-section-title">
            <div>
              <h2>Ponctualité & Assiduité par Département</h2>
              <p>Suivi de l'assiduité effective et de la ponctualité par pôle</p>
            </div>
            <div className="db-legend">
              <span><i style={{ background: "#4f46e5" }} />Assiduité</span>
              <span><i style={{ background: "#14b8a6" }} />Ponctualité</span>
              <span><i className="target" />Cible ({TARGET}%)</span>
            </div>
          </div>

          <div className="db-scroll">
            {d.departments.length === 0 ? (
              <div className="db-empty-alert">Aucun collaborateur actif</div>
            ) : (
              d.departments.map((dep) => (
                <div key={dep.name} className="db-dept">
                  <div className="db-dept-head">
                    <div className="db-dept-name">
                      {dep.name}
                      <small>
                        ({dep.total} collaborateur{dep.total > 1 ? "s" : ""})
                      </small>
                    </div>
                    <div className="db-tags">
                      <span className="db-tag neutral">{dep.late} retard(s)</span>
                      <span className={`db-tag ${dep.assiduite >= TARGET ? "neutral" : "amber"}`}>
                        Assid. {dep.assiduite}%
                      </span>
                      <span className={`db-tag ${dep.ponctualite >= TARGET ? "neutral" : "amber"}`}>
                        Ponct. {dep.ponctualite}%
                      </span>
                    </div>
                  </div>

                  <div className="db-metric">
                    <div className="db-metric-label">
                      <span>Assiduité (% présences)</span>
                      <strong>{dep.assiduite}%</strong>
                    </div>
                    <div className="db-bar">
                      <span className="fill-indigo" style={{ width: `${dep.assiduite}%` }} />
                      <div className="target-line" />
                    </div>
                  </div>

                  <div className="db-metric">
                    <div className="db-metric-label">
                      <span>Ponctualité (% arrivées à l'heure)</span>
                      <strong>{dep.ponctualite}%</strong>
                    </div>
                    <div className="db-bar">
                      <span className="fill-teal" style={{ width: `${dep.ponctualite}%` }} />
                      <div className="target-line" />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Absences non justifiées */}
        <div className="db-card">
          <div className="db-section-title">
            <div>
              <h2>Absences non justifiées</h2>
            </div>
            <span className={`db-pill ${d.injustifiees.length ? "red" : "green"}`}>
              {d.injustifiees.length ? `${d.injustifiees.length} alerte(s)` : "Aucune alerte"}
            </span>
          </div>

          {d.injustifiees.length === 0 ? (
            <div className="db-empty-alert">
              <div className="db-check">✓</div>
              <strong>Aucune alerte en attente</strong>
              Tous les absents sont justifiés pour cette journée.
            </div>
          ) : (
            <ul className="db-alert-list">
              {d.injustifiees.map((a) => (
                <li key={a._id}>
                  <span>
                    <strong>{a.employee?.prenom} {a.employee?.nom}</strong>
                    <br />
                    <small>{a.motif || "Sans motif"}</small>
                  </span>
                  <span className="db-pill red">Non justifiée</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;

function Dashboard() {
  return isAdmin() ? <AdminDashboard /> : <EmployeeDashboard />;
}