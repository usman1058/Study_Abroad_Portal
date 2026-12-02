import { redirect } from "next/navigation";

export const metadata = { title: "Publishing planner" };
export default async function BlogAiPlannerPage() {
  redirect("/blog/schedule");
}
