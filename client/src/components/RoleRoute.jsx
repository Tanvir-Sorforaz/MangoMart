import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../providers/AuthContext";

const RoleRoute = ({ allowedRoles, children }) => {
  const { loading, profile } = useContext(AuthContext);

  if (loading) {
    return <div className="flex min-h-[60vh] items-center justify-center text-lg font-semibold text-stone-600">Checking access...</div>;
  }

  if (!allowedRoles.includes(profile?.role)) {
    return <Navigate to="/dashBoard" replace />;
  }

  return children;
};

export default RoleRoute;