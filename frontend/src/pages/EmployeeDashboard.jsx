import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Palmtree, Clock, UserRound, CalendarPlus } from "lucide-react";
import api from "../api/axios";

const dayOf = (v) => (v ? String(v).slice(0, 10) : "");

const statusClass = {
  "En attente": "pill-conge",
  "Approuvé": "pill-actif",
  "Refusé": "pill-inactif",
  "Annulé": "badge-neutral",
};

function EmployeeDashboard() {
  const [profile, setProfile] = useState(null);
  const [leaves, setLeaves] = useState([]);
  const [absences, setAbsences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date().toLocaleDateString("en-CA");

  useEffect(() => {
    const load = async () => {
      // Le profil est lu depuis le serveur : il est toujours à jour,
      // contrairement à la copie stockée dans le localStorage à la connexion.
      const [profileRes, leavesRes, absencesRes] = await Promise.allSettled([
        api.get("/auth/profile"),
        api.get("/leaves"),
        api.get("/absences"),
      ]);

      if (profileRes.status === "fulfilled") {
        setProfile(profileRes.value.data);
        const employeeId = profileRes.value.data.employee?._id;
        if (absencesRes.status === "fulfilled") {
          setAbsences(
            absencesRes.value.data.filter((a) => a.employee?._id === employeeId)
          );
        }
      } else {
        setError("Impossible de charger votre profil.");
      }

      if (leavesRes.status === "fulfilled") setLeaves(leavesRes.value.data);
      if (leavesRes.status === "rejected" || absencesRes.status === "rejected") {
        setError((prev) => prev || "Certaines informations n'ont pas pu être chargées.");
      }

      setLoading(false);
    };
    load();
  }, []);

  const summary = useMemo(() => {
    const pending = leaves.filter((l) => l.statut === "En attente").length;
    const approved = leaves.filter((l) => l.statut === "Approuvé").length;
    const delays = absences.filter((a) => a.type === "Retard").length;

    const upcoming = leaves
      .filter((l) => l.statut === "Approuvé" && dayOf(l.dateFin) >= today)
      .sort((a, b) => dayOf(a.dateDebut).localeCompare(dayOf(b.dateDebut)))[0];

    const lastRequest = [...leaves].sort((a, b) =>
      String(b.createdAt).localeCompare(String(a.createdAt))
    )[0];

    return { pending, approved, delays, upcoming, lastRequest };
  }, [leaves, absences, today]);

  if (loading) return <p className="muted">Chargement de votre espace...</p>;

  if (!profile?.employee) {
    return (
      <div className="alert alert-error">
        Aucune fiche employé n'est associée à ce compte. Contactez le service RH.
      </div>
    );
  }

  const name = profile.name || profile.employee.prenom;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
  const dateLabel = new Date().toLocaleDateString("fr-FR", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });

  return (
    <>
      <div className="welcome-banner">
        <div>
          <p className="welcome-date">{dateLabel}</p>
          <h1>{greeting}, {name} 👋</h1>
          <p className="welcome-text">
            Bienvenue dans votre espace RH. Retrouvez ici un aperçu de vos congés et de vos présences.
          </p>
        </div>
        <span className="welcome-avatar">{name[0].toUpperCase()}</span>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="stats-grid">
        <div className="stat-card warning">
          <div className="value">{summary.pending}</div>
          <div className="label">Demandes en attente</div>
        </div>
        <div className="stat-card success">
          <div className="value">{summary.approved}</div>
          <div className="label">Congés approuvés</div>
        </div>
        <div className="stat-card danger">
          <div className="value">{absences.length}</div>
          <div className="label">Mes absences</div>
        </div>
        <div className="stat-card info">
          <div className="value">{summary.delays}</div>
          <div className="label">Mes retards</div>
        </div>
      </div>

      <div className="home-overview">
        <div className="card">
          <h2>Prochain congé</h2>
          {summary.upcoming ? (
            <>
              <p className="overview-main">{summary.upcoming.typeConge}</p>
              <p className="muted">
                Du {new Date(summary.upcoming.dateDebut).toLocaleDateString("fr-FR")} au{" "}
                {new Date(summary.upcoming.dateFin).toLocaleDateString("fr-FR")} ·{" "}
                {summary.upcoming.nombreJours} jour(s)
              </p>
            </>
          ) : (
            <div className="empty">Aucun congé approuvé à venir</div>
          )}
        </div>

        <div className="card">
          <h2>Dernière demande</h2>
          {summary.lastRequest ? (
            <>
              <p className="overview-main">{summary.lastRequest.typeConge}</p>
              <span className={`pill ${statusClass[summary.lastRequest.statut] || ""}`}>
                {summary.lastRequest.statut}
              </span>
            </>
          ) : (
            <div className="empty">Vous n'avez encore fait aucune demande</div>
          )}
        </div>
      </div>

      <div className="card">
        <h2>Accès rapide</h2>
        <div className="quick-cards">
          <Link to="/leaves" className="quick-card">
            <CalendarPlus size={22} />
            <span>Demander un congé</span>
          </Link>
          <Link to="/leaves" className="quick-card">
            <Palmtree size={22} />
            <span>Mes congés</span>
          </Link>
          <Link to="/absences" className="quick-card">
            <Clock size={22} />
            <span>Mes absences</span>
          </Link>
          <Link to="/profile" className="quick-card">
            <UserRound size={22} />
            <span>Mon profil</span>
          </Link>
        </div>
      </div>
    </>
  );
}

export default EmployeeDashboard;