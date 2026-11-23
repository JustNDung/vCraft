import { Fragment } from "react";

// Supported authoring syntax deliberately has no HTML or URL interpreter.
function inline(text: string) {
  return text
    .split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/)
    .map((part, i) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={i}>{part.slice(2, -2)}</strong>
      ) : part.startsWith("*") && part.endsWith("*") ? (
        <em key={i}>{part.slice(1, -1)}</em>
      ) : (
        <Fragment key={i}>{part}</Fragment>
      ),
    );
}
export function RichText({ value }: { value: string }) {
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  function endList() {
    if (list.length)
      blocks.push(
        <ul key={blocks.length}>
          {list.map((item, i) => (
            <li key={i}>{inline(item)}</li>
          ))}
        </ul>,
      );
    list = [];
  }
  for (const line of value.split(/\r?\n/)) {
    if (line.startsWith("- ")) {
      list.push(line.slice(2));
      continue;
    }
    endList();
    if (line.startsWith("## "))
      blocks.push(<h2 key={blocks.length}>{inline(line.slice(3))}</h2>);
    else if (line.trim())
      blocks.push(<p key={blocks.length}>{inline(line)}</p>);
  }
  endList();
  return <div className="prose">{blocks}</div>;
}
