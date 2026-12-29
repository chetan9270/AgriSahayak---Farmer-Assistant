import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";
import VerifyOtpPage from "./pages/VerifyOtpPage";
import DashboardPage from "./pages/DashboardPage";
import FarmsPage from "./pages/FarmsPage";
import FarmFormPage from "./pages/FarmFormPage";
import CropAdvisoryPage from "./pages/CropAdvisoryPage";
import LeafAnalysisPage from "./pages/LeafAnalysisPage";
import SchemesPage from "./pages/SchemesPage";

const App = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/verify-otp" element={<VerifyOtpPage />} />

      {/* Protected App Routes */}
      <Route
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/farms" element={<FarmsPage />} />
        <Route path="/farms/new" element={<FarmFormPage />} />
        <Route path="/farms/:id/edit" element={<FarmFormPage />} />
        <Route path="/advisory" element={<CropAdvisoryPage />} />
        <Route path="/leaf-analysis" element={<LeafAnalysisPage />} />
        <Route path="/schemes" element={<SchemesPage />} />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
