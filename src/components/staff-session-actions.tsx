"use client";

import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function StaffSignOut() {
  return <Button variant="outline" onClick={() => void signOut({ redirectTo: "/partner/login" })}>Sign out</Button>;
}

export function StaffStudentStatus({ id, active }: { id: string; active: boolean }) {
  return <form action={async () => {
    const response = await fetch(`/api/users/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: active ? "inactive" : "active" }),
    });
    if (response.ok) window.location.reload();
  }}><Button variant="outline" size="sm" type="submit">{active ? "Deactivate" : "Activate"}</Button></form>;
}
