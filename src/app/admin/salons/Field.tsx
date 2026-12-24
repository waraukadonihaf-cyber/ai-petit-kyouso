export function Field({ label, ...input }: { label: string } & React.ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input {...input} className="input" />
    </label>
  );
}
