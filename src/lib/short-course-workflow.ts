export const myShortCoursesHref = "/short-courses?view=mine";
export const trackedCourseStatuses = ["pending_payment", "pending_approval", "rejected", "enrolled", "completed", "interested"];

export function shortCourseReceiptHref(courseId: string, enrollmentId: string) {
  return `/api/short-courses/${encodeURIComponent(courseId)}/receipt?${new URLSearchParams({ enrollmentId })}`;
}

export function canEnterClassroom(status?: string | null) {
  return status === "enrolled" || status === "completed";
}

export function canCancelCourse(status: string) {
  return trackedCourseStatuses.includes(status) && status !== "completed";
}

export function courseEnrollmentStep(id: string, status?: string | null) {
  const href = `/short-courses/${encodeURIComponent(id)}`;
  switch (status) {
    case "interested":
      return { label: "Continue enrollment", status: "Ready to enroll", tone: "slate", href: `${href}/enroll` } as const;
    case "pending_payment":
      return { label: "Continue payment", status: "Payment due", tone: "amber", href: `${href}/enroll/confirmation` } as const;
    case "pending_approval":
      return { label: "Check receipt status", status: "Under review", tone: "amber", href: `${href}/enroll/confirmation` } as const;
    case "rejected":
      return { label: "Replace receipt", status: "Needs attention", tone: "red", href: `${href}/enroll/confirmation` } as const;
    case "enrolled":
      return { label: "Enter classroom", status: "Enrolled", tone: "green", href: `${href}/classroom` } as const;
    case "completed":
      return { label: "Open classroom", status: "Completed", tone: "green", href: `${href}/classroom` } as const;
    default:
      return { label: "Start enrollment", status: null, tone: "slate", href: `${href}/enroll` } as const;
  }
}
