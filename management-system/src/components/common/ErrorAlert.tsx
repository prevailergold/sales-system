import React from "react";
import { Alert, Button } from "react-bootstrap";

interface ErrorAlertProps {
  error: Error;
  onRetry?: () => void;
  title?: string;
}

export const ErrorAlert: React.FC<ErrorAlertProps> = ({
  error,
  onRetry,
  title = "An error occurred",
}) => {
  return (
    <Alert variant="danger">
      <Alert.Heading>{title}</Alert.Heading>
      <p>{error.message}</p>
      {onRetry && (
        <div className="d-flex justify-content-end">
          <Button variant="outline-danger" onClick={onRetry}>
            Retry
          </Button>
        </div>
      )}
    </Alert>
  );
};

// Also export as default for compatibility
export default ErrorAlert;
