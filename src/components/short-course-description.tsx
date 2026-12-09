import { parseCourseDescription } from "@/lib/course-description";

export function ShortCourseDescription({ description }: { description: string }) {
  return <div className="course-description">
    {parseCourseDescription(description).map((block, index) => {
      if (block.kind === "heading") return <h3 key={index}>{block.text}</h3>;
      if (block.kind === "list") return <ul key={index}>{block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>;
      return <p key={index}>{block.text}</p>;
    })}
  </div>;
}
