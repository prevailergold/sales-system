import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import LoginPage from "./pages/LoginPage";
import Dashboard from "./pages/Dashboard";
import ProductList from "./pages/ProductList";
import MakeSalePage from "./pages/MakeSalePage";
import SalesPerformance from "./pages/SalesPerformance";
import Transactions from "./pages/Transactions";
import ItemsSold from "./pages/ItemSold";
import ReceiptPage from "./pages/ReceiptPage";
import ViewReceiptsPage from "./pages/ViewReceiptsPage";
import ViewPendingSalePage from "./pages/ViewPendingSalesPage";
import AdminDashboard from "./pages/AdminDashboard";
import SalesTransactionPage from "./pages/SalesTransactionPage";
import ErrorBoundary from "./pages/ErrorBoundary";
import AdminPrivateRoute from "./components/AdminPrivateRoute";
import NavigationGuard from "./components/NavigationGuard";

import { AuthProvider } from "./context/AuthContext";

const App: React.FC = () => {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Admin / Superadmin */}
          <Route
            path="/admin-dashboard"
            element={
              <AdminPrivateRoute>
                <NavigationGuard allowedRoles={["superadmin", "admin"]}>
                  <AdminDashboard />
                </NavigationGuard>
              </AdminPrivateRoute>
            }
          />

          {/* Main dashboard (all authenticated users) */}
          <Route
            path="/dashboard"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <Dashboard />
              </NavigationGuard>
            }
          />

          {/* Shared protected routes */}
          <Route
            path="/make-sale"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <MakeSalePage />
              </NavigationGuard>
            }
          />

          <Route
            path="/sales-transactions"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ErrorBoundary>
                  <SalesTransactionPage />
                </ErrorBoundary>
              </NavigationGuard>
            }
          />

          <Route
            path="/receipts"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ViewReceiptsPage />
              </NavigationGuard>
            }
          />

          <Route
            path="/products"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ProductList />
              </NavigationGuard>
            }
          />

          <Route
            path="/sales-performance"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <SalesPerformance />
              </NavigationGuard>
            }
          />

          <Route
            path="/pending-sales"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ViewPendingSalePage />
              </NavigationGuard>
            }
          />

          <Route
            path="/transactions"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <Transactions />
              </NavigationGuard>
            }
          />

          <Route
            path="/items-sold"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ItemsSold />
              </NavigationGuard>
            }
          />

          <Route
            path="/receipt/:id?"
            element={
              <NavigationGuard
                allowedRoles={["salesperson", "admin", "superadmin"]}
              >
                <ReceiptPage />
              </NavigationGuard>
            }
          />

          {/* Default route */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
};

export default App;
