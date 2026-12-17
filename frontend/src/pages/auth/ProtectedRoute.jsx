import { useEffect, useState, useMemo } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { SessionContext } from "./SessionContext";
import { authRequest } from "./authApi";

export default function ProtectedRoute({ role, children }) {
  const [session, setSession] = useState({
    loading: true,
    user: null,
  });

  const { pathname } = useLocation();
  const cache = useMemo(() => new Map(), [session.user?.id, role]);
  useEffect(() => {
    let active = true;

    authRequest("/me")
      .then((data) => {
        if (active) {
          setSession({
            loading: false,
            user: data.user,
          });
        }
      })
      .catch(() => {
        if (active) {
          setSession({
            loading: false,
            user: null,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [pathname, role]);

  if (session.loading) {
    return (
      <div style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        background: "#f5f7f9",
        color: "#087f75",
        fontFamily: "Arial",
      }}>
        Loading SkillLink...
      </div>
    );
  }

  if (!session.user) {
    return <Navigate to="/login" replace />;
  }

  if (session.user.role !== role) {
    return (
      <Navigate
        to={
          session.user.role === "customer"
            ? "/customer/dashboard"
            : "/professional/dashboard"
        }
        replace
      />
    );
  }

  return <SessionContext.Provider value={{ user: session.user, cache }}>{children || <Outlet />}</SessionContext.Provider>;
}
