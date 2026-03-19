import React from "react";
import { Spinner, Container } from "react-bootstrap";

interface LoadingSpinnerProps {
  message?: string;
  size?: "sm" | undefined;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  message = "Loading...",
  size,
}) => {
  return (
    <Container
      className="d-flex flex-column align-items-center justify-content-center"
      style={{ minHeight: "200px" }}
    >
      <Spinner animation="border" variant="primary" size={size} />
      {message && <p className="mt-3 text-muted">{message}</p>}
    </Container>
  );
};

// Also export as default for compatibility
export default LoadingSpinner;
