import React from "react";
import { Card, Badge } from "react-bootstrap";

interface ActivityItem {
  id: string;
  type: "sale" | "user" | "product" | "system";
  title: string;
  description: string;
  time: string;
  user?: string;
}

interface RecentActivityProps {
  activities?: ActivityItem[];
}

export const RecentActivity: React.FC<RecentActivityProps> = ({
  activities,
}) => {
  const defaultActivities: ActivityItem[] = [
    {
      id: "1",
      type: "sale",
      title: "New Sale Completed",
      description: "Order #ORD-1254 - $245.50",
      time: "5 min ago",
      user: "Cashier 01",
    },
    {
      id: "2",
      type: "user",
      title: "New User Registered",
      description: "Cashier - John Smith (Branch: Downtown)",
      time: "1 hour ago",
      user: "System",
    },
    {
      id: "3",
      type: "product",
      title: "Low Stock Alert",
      description: 'Product "Blue Jeans" is running low (5 remaining)',
      time: "2 hours ago",
      user: "Inventory System",
    },
    {
      id: "4",
      type: "system",
      title: "System Backup Completed",
      description: "Daily backup successful - 2.4 GB stored",
      time: "4 hours ago",
      user: "Backup Service",
    },
  ];

  const displayActivities = activities || defaultActivities;

  const getTypeColor = (type: ActivityItem["type"]) => {
    switch (type) {
      case "sale":
        return "success";
      case "user":
        return "primary";
      case "product":
        return "warning";
      case "system":
        return "info";
      default:
        return "secondary";
    }
  };

  const getTypeIcon = (type: ActivityItem["type"]) => {
    switch (type) {
      case "sale":
        return "bi-cart-check";
      case "user":
        return "bi-person-plus";
      case "product":
        return "bi-box-seam";
      case "system":
        return "bi-server";
      default:
        return "bi-bell";
    }
  };

  return (
    <Card className="border-0 shadow-sm h-100">
      <Card.Body>
        <Card.Title className="d-flex justify-content-between align-items-center">
          <span>Recent Activity</span>
          <Badge bg="light" text="dark">
            {displayActivities.length} items
          </Badge>
        </Card.Title>

        <div className="activity-list mt-3">
          {displayActivities.map((activity) => (
            <div
              key={activity.id}
              className={`activity-item p-3 mb-3 rounded border-start border-${getTypeColor(
                activity.type
              )} border-3`}
              style={{ backgroundColor: "#f8f9fa" }}
            >
              <div className="d-flex align-items-start">
                <div
                  className={`bg-${getTypeColor(
                    activity.type
                  )}-subtle rounded-circle p-2 me-3`}
                >
                  <i
                    className={`bi ${getTypeIcon(
                      activity.type
                    )} text-${getTypeColor(activity.type)}`}
                  ></i>
                </div>
                <div className="flex-grow-1">
                  <div className="d-flex justify-content-between align-items-start">
                    <h6 className="mb-1">{activity.title}</h6>
                    <small className="text-muted">{activity.time}</small>
                  </div>
                  <p className="mb-1 small text-muted">
                    {activity.description}
                  </p>
                  {activity.user && (
                    <small className="text-muted">
                      <i className="bi bi-person me-1"></i>
                      {activity.user}
                    </small>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card.Body>
    </Card>
  );
};

export default RecentActivity;
