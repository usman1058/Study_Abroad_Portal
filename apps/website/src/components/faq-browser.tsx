"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Search } from "lucide-react";
import { RevealMotion } from "@/components/reveal-motion";
import layout from "../app/discovery.module.css";
import styles from "../app/support.module.css";

export type FaqGroup = { id: string; title: string; questions: [question: string, answer: string][] };

export function FAQBrowser({ groups }: { groups: FaqGroup[] }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setQuery(search.current?.value ?? "");
  }, []);
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matched = groups.map((group) => ({ ...group, questions: group.questions.filter(([question, answer]) => {
    const text = `${group.title} ${question} ${answer}`.toLowerCase();
    return words.every((word) => text.includes(word));
  }) })).filter(({ questions }) => questions.length > 0);
  const total = matched.reduce((count, { questions }) => count + questions.length, 0);

  function clearSearch() {
    setQuery("");
    if (search.current) {
      search.current.value = "";
      search.current.focus();
    }
  }

  return <div className={styles.faqLayout}>
    <RevealMotion type="editorial" key={matched.map(({ id }) => id).join(",")} />
    {matched.length > 0 && <nav className={`${layout.panel} ${styles.faqTopics}`} aria-label="FAQ topics">
      <h2>Browse by topic</h2><ol>{matched.map(({ id, title }) => <li key={id}><a href={`#${id}`} className={layout.textLink}>{title}</a></li>)}</ol>
    </nav>}
    <div className={styles.faqMain}>
      <div className={`${styles.faqSearch} ${styles.field}`} role="search" aria-label="Search frequently asked questions">
        <label htmlFor="faq-search">Search the FAQs</label>
        <div className={styles.searchBox}><Search aria-hidden="true" /><input ref={search} id="faq-search" type="search" onInput={(event) => setQuery(event.currentTarget.value)} placeholder="Try tuition, documents, or the portal" /></div>
        {words.length > 0 && <p className={styles.searchStatus} role="status">{total} {total === 1 ? "answer" : "answers"} found</p>}
      </div>
      <div className={styles.faqGroups}>
        {matched.map(({ id, title, questions }) => <section className={layout.panel} key={id} id={id} aria-labelledby={`${id}-heading`} data-editorial-reveal>
          <h2 id={`${id}-heading`}>{title}</h2>
          <div className={styles.questions}>{questions.map(([question, answer]) => <details key={question} name={id}>
            <summary><span>{question}</span><span aria-hidden="true"><Plus /></span></summary><p>{answer}</p>
          </details>)}</div>
        </section>)}
        {!matched.length && <section className={layout.panel} aria-labelledby="faq-no-matches">
          <h2 id="faq-no-matches">No matching answers</h2><p>Try a shorter search or browse all topics.</p><button type="button" className={styles.clearSearch} onClick={clearSearch}>Clear search</button>
        </section>}
      </div>
    </div>
  </div>;
}
