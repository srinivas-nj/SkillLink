import { lazy, Suspense } from "react";
const AdminPage = lazy(() => import("./pages/admin/AdminPage"));
import { BrowserRouter, Routes, Route } from "react-router-dom";

import HomePage from "./pages/public/HomePage";

const LoginPage = lazy(() => import("./pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("./pages/auth/RegisterPage"));
const CustomerRegistrationPage = lazy(() => import("./pages/auth/CustomerRegistrationPage"));
const ProfessionPickerPage = lazy(() => import("./pages/auth/ProfessionPickerPage"));
const ProfessionalSelectionPage = lazy(() => import("./pages/auth/ProfessionalSelectionPage"));
const ProfessionalDetailsPage = lazy(() => import("./pages/auth/ProfessionalDetailsPage"));
import ProtectedRoute from "./pages/auth/ProtectedRoute";

const CustomerDashboard = lazy(() => import("./pages/customer/CustomerDashboard"));
const CustomerProfile = lazy(() => import("./pages/customer/CustomerProfile"));
const CustomerWorkspace = lazy(() => import("./pages/customer/CustomerWorkspace"));

const ProfessionalDashboard = lazy(() => import("./pages/professional/ProfessionalDashboard"));
const ProfessionalProfile = lazy(() => import("./pages/professional/ProfessionalProfile"));
const ProfessionalWorkspace = lazy(() => import("./pages/professional/ProfessionalWorkspace"));

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={null}>
      <Routes>
        <Route path="/admin/*" element={<AdminPage />} />

        {/* PUBLIC PAGES */}

        <Route path="/" element={<HomePage />} />

        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />

        {/* REGISTRATION PAGES */}

        <Route
          path="/register/customer"
          element={<CustomerRegistrationPage />}
        />

        <Route
          path="/register/professional"
          element={<ProfessionPickerPage />}
        />

        <Route
          path="/register/professional/account"
          element={<ProfessionalSelectionPage />}
        />

        <Route
          path="/register/professional/details"
          element={<ProfessionalDetailsPage />}
        />

        <Route path="/customer" element={<ProtectedRoute role="customer" />}>
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="profile" element={<CustomerProfile />} />
          <Route path=":section" element={<CustomerWorkspace />} />
        </Route>
        <Route path="/professional" element={<ProtectedRoute role="professional" />}>
          <Route path="dashboard" element={<ProfessionalDashboard />} />
          <Route path="profile" element={<ProfessionalProfile />} />
          <Route path=":section" element={<ProfessionalWorkspace />} />
        </Route>

      </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;