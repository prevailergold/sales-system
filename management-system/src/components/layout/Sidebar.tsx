import React from "react";
import { Nav } from "react-bootstrap";
import { Link, useLocation } from "react-router-dom";

const Sidebar: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: "/dashboard", icon: "bi-speedometer2", label: "Dashboard" },
    { path: "/sales", icon: "bi-cart", label: "Sales & Orders" },
    { path: "/inventory", icon: "bi-box-seam", label: "Inventory" },
    { path: "/users", icon: "bi-people", label: "Users & Roles" },
    { path: "/analytics", icon: "bi-bar-chart", label: "Analytics" },
    { path: "/branches", icon: "bi-building", label: "Branches" },
    { path: "/settings", icon: "bi-gear", label: "System Settings" },
    { path: "/audit-logs", icon: "bi-clock-history", label: "Audit Logs" },
    { path: "/printers", icon: "bi-printer", label: "Printers Setup" },
    { path: "/security", icon: "bi-shield-check", label: "Security" },
  ];

  return (
    <div
      style={{
        width: "250px",
        backgroundColor: "#2c3e50",
        minHeight: "100vh",
        position: "sticky",
        top: 0,
      }}
      className="d-none d-lg-block"
    >
      {/* Logo */}
      <div className="p-4 border-bottom border-secondary">
        <h4 className="text-white mb-0">
          <i className="bi bi-shop me-2"></i>
          POS System
        </h4>
        <small className="text-muted">SuperAdmin Panel</small>
      </div>

      {/* Navigation */}
      <Nav className="flex-column p-3">
        {navItems.map((item) => (
          <Nav.Item key={item.path} className="mb-2">
            <Link
              to={item.path}
              className={`nav-link text-white d-flex align-items-center ${
                location.pathname === item.path
                  ? "active bg-primary rounded"
                  : ""
              }`}
              style={{
                padding: "12px 16px",
                transition: "all 0.3s",
                borderLeft:
                  location.pathname === item.path
                    ? "4px solid #3498db"
                    : "4px solid transparent",
              }}
            >
              <i
                className={`bi ${item.icon} me-3`}
                style={{ width: "24px" }}
              ></i>
              {item.label}
            </Link>
          </Nav.Item>
        ))}
      </Nav>

      {/* Quick Access Section */}
      <div className="px-3 mt-5">
        <small className="text-muted d-block mb-2 px-3">QUICK ACTIONS</small>
        <Nav className="flex-column">
          <Nav.Link className="text-white py-2 px-3 mb-1">
            <i className="bi bi-plus-circle me-2"></i>
            New Product
          </Nav.Link>
          <Nav.Link className="text-white py-2 px-3 mb-1">
            <i className="bi bi-person-plus me-2"></i>
            Add User
          </Nav.Link>
          <Nav.Link className="text-white py-2 px-3">
            <i className="bi bi-graph-up me-2"></i>
            Sales Report
          </Nav.Link>
        </Nav>
      </div>
    </div>
  );
};

export default Sidebar;
