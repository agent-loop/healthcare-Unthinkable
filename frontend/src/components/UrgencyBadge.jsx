import { AlertTriangle, Zap, TrendingUp, Shield } from "lucide-react";

export default function UrgencyBadge({ urgency }) {
  switch (urgency) {
    case "Critical":
      return (
        <span className="urgency-critical">
          <AlertTriangle size={10} />
          Critical
        </span>
      );
    case "High":
      return (
        <span className="urgency-high">
          <TrendingUp size={10} />
          High Priority
        </span>
      );
    case "Medium":
      return (
        <span className="urgency-medium">
          <Zap size={10} />
          Moderate
        </span>
      );
    default:
      return (
        <span className="urgency-low">
          <Shield size={10} />
          Routine
        </span>
      );
  }
}
