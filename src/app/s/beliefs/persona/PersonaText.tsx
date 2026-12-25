/** 人格の文を、「口調：」などの項目を太くして見せる */
export function PersonaText({ text }: { text: string }) {
  return text.split("\n").map((line, i) => {
    const [, key, rest] = /^([^：:「」。、]{1,20}[：:])(.*)$/.exec(line) ?? [null, "", line];
    return (
      <p key={i} className="min-h-[1em] break-words">
        {key && <b>{key}</b>}
        {rest}
      </p>
    );
  });
}
