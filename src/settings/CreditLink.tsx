export function CreditLink({ name, url }: { name: string; url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="underline">
      {name}
    </a>
  );
}
