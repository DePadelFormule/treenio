export function SignOutButton({
  className = "rounded-lg border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100",
}: {
  className?: string;
}) {
  return (
    <form action="/auth/signout" method="post">
      <button type="submit" className={className}>
        Uitloggen
      </button>
    </form>
  );
}
