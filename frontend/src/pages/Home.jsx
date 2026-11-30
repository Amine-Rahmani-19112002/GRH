import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Lock,
  ArrowRight,
  ShieldCheck,
  Building2,
  Briefcase,
  Users,
  CalendarDays,
  Clock,
  LayoutDashboard,
  UserRound,
  LogOut,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import api from "../api/axios";
import "../styles/home.css";
import { logout } from "../utils/auth";

const NAV = [
  { href: "#accueil", label: "Accueil" },
  { href: "#departements-postes", label: "Départements & Postes" },
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#espaces-roles", label: "Espaces & Rôles" },
  { href: "#contact", label: "Contact" },
];

const features = [
  { Icon: Users, title: "Gestion des collaborateurs", text: "Fiches employés complètes : identité, coordonnées, poste et contrat." },
  { Icon: CalendarDays, title: "Congés", text: "Demandes en ligne, validation par l'administrateur et suivi des soldes." },
  { Icon: Clock, title: "Absences & retards", text: "Suivi des absences, retards, départs anticipés et télétravail." },
  { Icon: LayoutDashboard, title: "Tableau de bord", text: "Taux de présence, ponctualité par département et alertes en temps réel." },
  { Icon: ShieldCheck, title: "Accès sécurisé", text: "Connexion protégée par JWT et droits définis selon le rôle." },
  { Icon: UserRound, title: "Profil personnel", text: "Chaque employé consulte ses informations et change son mot de passe." },
];

function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState(Boolean(localStorage.getItem("token")));
  const [departments, setDepartments] = useState([]);
  const [positions, setPositions] = useState([]);
  const [dataError, setDataError] = useState("");

  // Départements et postes : routes protégées, chargées seulement si connecté
  useEffect(() => {
    if (!isLoggedIn) return;
    Promise.allSettled([api.get("/departments"), api.get("/positions")]).then(
      ([depRes, posRes]) => {
        if (depRes.status === "fulfilled") setDepartments(depRes.value.data);
        if (posRes.status === "fulfilled") setPositions(posRes.value.data);
        if (depRes.status === "rejected" || posRes.status === "rejected") {
          setDataError("Impossible de charger les départements et postes.");
        }
      }
    );
  }, [isLoggedIn]);

  const positionsOf = (departmentId) =>
    positions.filter((p) => p.department?._id === departmentId);

  const handleLogout = () => {
    logout();
    setIsLoggedIn(false);
    setDepartments([]);
    setPositions([]);
  };

  const primaryTarget = isLoggedIn ? "/dashboard" : "/login";

  return (
    <div className="hm-root" id="accueil">
      {/* ---------- Navigation ---------- */}
      <header className="hm-nav">
        <a href="#accueil" className="hm-brand">
          <span className="hm-brand-logo">
            <Building2 size={22} />
          </span>
          <span>
            <span className="hm-brand-name">
              Designet <b>RH</b>
            </span>
            <span className="hm-brand-sub">Portail ressources humaines</span>
          </span>
        </a>

        <nav>
          <ul className="hm-links">
            {NAV.map((item) => (
              <li key={item.href}>
                <a href={item.href}>{item.label}</a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hm-nav-actions">
          {isLoggedIn ? (
            <>
              <Link to="/dashboard" className="hm-btn hm-btn-primary">
                <LayoutDashboard size={16} /> Mon espace
              </Link>
              <button type="button" className="hm-btn hm-btn-danger" onClick={handleLogout}>
                <LogOut size={16} /> Déconnexion
              </button>
            </>
          ) : (
            <Link to="/login" className="hm-btn hm-btn-primary">
              <Lock size={16} /> Connexion
            </Link>
          )}
        </div>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="hm-hero">
        <div>
          <span className="hm-badge">
            <ShieldCheck size={15} /> Portail interne sécurisé • Conforme RGPD
          </span>

          <h1 className="hm-title">
            La gestion RH de notre entreprise,{" "}
            <span className="hm-gradient-text">unifiée et accessible.</span>
          </h1>

          <p className="hm-lead">
            Connectez tous les collaborateurs, suivez les congés, gérez les présences et
            automatisez les processus RH dans une interface claire, fluide et intuitive.
          </p>

          <div className="hm-cta">
            <Link to={primaryTarget} className="hm-btn hm-btn-primary">
              <Lock size={16} /> Accéder à mon espace <ArrowRight size={16} />
            </Link>
            <a href="#departements-postes" className="hm-btn hm-btn-ghost">
              <Briefcase size={16} color="#16a34a" /> Postes & Recrutement
            </a>
          </div>
        </div>

        <div
          className="hm-visual"
          role="img"
          aria-label="Équipe RH"
          style={{ backgroundImage: "url('/hero-rh.jpg')" }}
        >
          <span className="hm-live">
            <i /> Équipe connectée • RH unifiées
          </span>
        </div>
      </section>

      {/* ---------- Départements & Postes ---------- */}
      <section id="departements-postes" className="hm-section">
        <div className="hm-section-head">
          <span>Organisation</span>
          <h2>Départements & Postes</h2>
          <p>
            {isLoggedIn
              ? `${departments.length} département(s) · ${positions.length} poste(s)`
              : "Structurez l'entreprise : chaque poste est rattaché à un département."}
          </p>
        </div>

        {!isLoggedIn ? (
          <div className="hm-notice">
            <Link to="/login">Connectez-vous</Link> pour afficher les départements et les postes de l'entreprise.
          </div>
        ) : dataError ? (
          <div className="hm-notice hm-notice-error">{dataError}</div>
        ) : departments.length === 0 ? (
          <div className="hm-notice">Aucun département pour le moment.</div>
        ) : (
          <div className="hm-grid">
            {departments.map((dep) => {
              const list = positionsOf(dep._id);
              return (
                <div key={dep._id} className="hm-card">
                  <div className="hm-card-icon">
                    <Building2 size={24} />
                  </div>
                  <h3>
                    {dep.name}{" "}
                    {!dep.active && <span className="hm-tag">Inactif</span>}
                  </h3>
                  <p>{dep.description || "Aucune description"}</p>
                  <p className="hm-meta">
                    Responsable :{" "}
                    {dep.manager ? `${dep.manager.prenom} ${dep.manager.nom}` : "Non défini"}
                  </p>

                  <div className="hm-positions">
                    {list.length === 0 ? (
                      <span className="hm-meta">Aucun poste rattaché</span>
                    ) : (
                      list.map((pos) => (
                        <div key={pos._id} className="hm-pos">
                          <strong>{pos.title}</strong>
                          <span>
                            {pos.minimumSalary} – {pos.maximumSalary} TND
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- Fonctionnalités ---------- */}
      <section id="fonctionnalites" className="hm-section hm-alt">
        <div className="hm-section-head">
          <span>Fonctionnalités</span>
          <h2>Tout le cycle RH en un seul endroit</h2>
          <p>Des outils pensés pour les équipes RH et pour les collaborateurs.</p>
        </div>
        <div className="hm-grid">
          {features.map(({ Icon, title, text }) => (
            <div key={title} className="hm-card">
              <div className="hm-card-icon">
                <Icon size={24} />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Espaces & Rôles ---------- */}
      <section id="espaces-roles" className="hm-section">
        <div className="hm-section-head">
          <span>Espaces & rôles</span>
          <h2>Un espace adapté à chacun</h2>
          <p>Chaque utilisateur accède uniquement aux fonctions de son rôle.</p>
        </div>
        <div className="hm-grid">
          <div className="hm-card">
            <div className="hm-card-icon">
              <ShieldCheck size={24} />
            </div>
            <h3>Administrateur RH</h3>
            <ul className="hm-list">
              <li>Gestion des collaborateurs, départements et postes</li>
              <li>Validation des congés et suivi des absences</li>
              <li>Tableau de bord et comptes utilisateurs</li>
            </ul>
          </div>
          <div className="hm-card">
            <div className="hm-card-icon">
              <UserRound size={24} />
            </div>
            <h3>Employé</h3>
            <ul className="hm-list">
              <li>Demande de congé en ligne et suivi de son statut</li>
              <li>Consultation de ses absences et retards</li>
              <li>Profil personnel et changement de mot de passe</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ---------- Contact & pied de page ---------- */}
      <footer id="contact" className="hm-footer">
        <div className="hm-footer-grid">
          <div>
            <h4>Designet RH</h4>
            <p>Portail interne de gestion des ressources humaines.</p>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li><Mail size={14} style={{ verticalAlign: "-2px" }} /> rh@votre-entreprise.com</li>
              <li><Phone size={14} style={{ verticalAlign: "-2px" }} /> +216 00 000 000</li>
              <li><MapPin size={14} style={{ verticalAlign: "-2px" }} /> Siège de l'entreprise</li>
            </ul>
          </div>
          <div>
            <h4>Navigation</h4>
            <ul>
              {NAV.map((item) => (
                <li key={item.href}>
                  <a href={item.href}>{item.label}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="hm-footer-bottom">© 2026 Designet RH — Tous droits réservés</div>
      </footer>
    </div>
  );
}

export default Home;