import { Navigate, Outlet } from "react-router-dom";
import { Role } from "@watergo/contracts";
import { useAuth } from "@/lib/auth-context";
import { LoadingState } from "./Feedback";

export function ProtectedRoute({ roles }: { roles: Role[] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="center-page">
        <LoadingState label="Carregando sessão..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
