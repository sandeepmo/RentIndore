import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import CompareBar from "./components/CompareBar";
import Assistant from "./components/Assistant";
import { LoadingBlock } from "./components/ui";
import { useAuth } from "./context/AuthContext";

import Home from "./pages/Home";
import Explore from "./pages/Explore";
import PropertyDetail from "./pages/PropertyDetail";
import SmartMatch from "./pages/SmartMatch";
import MatchResults from "./pages/MatchResults";
import Calculator from "./pages/Calculator";
import Compare from "./pages/Compare";
import HowItWorks from "./pages/HowItWorks";
import ListYourProperty from "./pages/ListYourProperty";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import OwnerDashboard from "./pages/OwnerDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }, [pathname]);
  return null;
}

function RequireAuth({ roles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <LoadingBlock label="Checking your session…" />;
  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return (
      <div className="container page">
        <div className="empty">
          <h3>This area is for {roles.join(" / ")} accounts</h3>
          <p>You're signed in as a {user.role}. Switch to the right dashboard to continue.</p>
          <a className="btn btn-primary" href={user.role === "owner" ? "/owner" : user.role === "admin" ? "/admin" : "/dashboard"}>
            Go to my dashboard
          </a>
        </div>
      </div>
    );
  }
  return children;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/smart-match" element={<SmartMatch />} />
          <Route path="/smart-match/results" element={<MatchResults />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/compare" element={<Compare />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/list-your-property" element={<ListYourProperty />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <RequireAuth roles={["customer", "owner", "admin"]}>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/dashboard/:tab"
            element={
              <RequireAuth roles={["customer", "owner", "admin"]}>
                <Dashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/owner"
            element={
              <RequireAuth roles={["owner", "admin"]}>
                <OwnerDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/owner/:tab"
            element={
              <RequireAuth roles={["owner", "admin"]}>
                <OwnerDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/admin"
            element={
              <RequireAuth roles={["admin"]}>
                <AdminDashboard />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/:tab"
            element={
              <RequireAuth roles={["admin"]}>
                <AdminDashboard />
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
      <CompareBar />
      <Assistant />
    </>
  );
}
