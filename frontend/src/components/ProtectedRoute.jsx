import { Navigate } from "react-router-dom";
import Layout from "./Layout";
import { isAdmin } from "../utils/auth";

function ProtectedRoute({ children, adminOnly = false }) {
  const token = localStorage.getItem("token");

  if (!token) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin()) return <Navigate to="/dashboard" replace />;

  return <Layout>{children}</Layout>;
}

export default ProtectedRoute;