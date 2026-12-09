import Link from "next/link";
import { ArrowRight, Braces, Code, Brain } from "lucide-react";
import { portalUrl } from "@/lib/portal";
import { pageMetadata } from "@/lib/seo";
import styles from "./courses.module.css";

export const metadata = pageMetadata({
  title: "Technology Short Courses",
  description: "Explore CheckMyUni short courses in Python programming, full stack web development, and AI fundamentals.",
  path: "/short-courses",
});

const courses = [
  { title: "Python Programming", duration: "6 weeks", icon: Braces,
    description: "Start with the basics and write Python scripts that automate everyday work.",
    topics: ["Variables, loops, functions and collections", "CSV and JSON processing, debugging and testing", "Final project: a command-line expense summarizer"] },
  { title: "Full Stack Development", duration: "8 weeks", icon: Code,
    description: "Build a web application from the first responsive page to a deployed database-backed project.",
    topics: ["Accessible HTML, CSS, JavaScript and React", "Node.js APIs, PostgreSQL and sign-in", "Final project: a deployed project tracker"] },
  { title: "AI Fundamentals", duration: "6 weeks", icon: Brain,
    description: "Use basic Python to compare AI approaches and evaluate how reliably they work.",
    topics: ["Data preparation and baseline machine learning", "Generative AI evaluation, privacy and bias", "Final project: a tested text classifier"] },
];

export default function ShortCoursesPage() {
  return <>
    <section className={styles.hero}>
      <div className="site-container">
        <p className={styles.eyebrow}>CheckMyUni short courses</p>
        <h1>Technology short courses</h1>
        <p>Explore live online courses in coding, web development and AI. Practice in guided workshops and build a project that brings the lessons together.</p>
        <Link className={styles.button} href="#course-catalog">Explore courses <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
    </section>
    <section id="course-catalog" className={styles.catalog} aria-labelledby="course-heading">
      <div className="site-container">
        <h2 id="course-heading">Choose your course</h2>
        <div className={styles.grid}>
          {courses.map(({ title, duration, icon: Icon, description, topics }) => (
            <article key={title} className={styles.card}>
              <div className={styles.cardTop}><Icon aria-hidden="true" /><span>{duration} · Online</span></div>
              <h3>{title}</h3>
              <p>{description}</p>
              <ul>{topics.map(topic => <li key={topic}>{topic}</li>)}</ul>
            </article>
          ))}
        </div>
        <div className={styles.enrollment}>
          <div><h2>Ready to join a class?</h2><p>Sign in to see published courses, available cohorts and enrollment details.</p></div>
          <Link className={styles.button} href={portalUrl("/short-courses")}>Open student portal <ArrowRight size={18} aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  </>;
}
