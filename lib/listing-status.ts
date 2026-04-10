export function statusBadge(status: string): { label: string; className: string } {
  switch (status) {
    case "available":
      return { label: "Available", className: "badge badge--available" };
    case "locked":
      return { label: "In progress", className: "badge badge--locked" };
    case "completed":
      return { label: "Sold", className: "badge badge--completed" };
    case "deleted":
      return { label: "Removed", className: "badge badge--deleted" };
    default:
      return { label: status, className: "badge badge--other" };
  }
}
