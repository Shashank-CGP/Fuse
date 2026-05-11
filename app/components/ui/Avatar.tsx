import { USERS } from "@/app/data/users";
import type { UserId } from "@/app/data/types";

export function Avatar({
  userId,
  size = 24,
  showName = false,
}: {
  userId: UserId;
  size?: number;
  showName?: boolean;
}) {
  const u = USERS[userId];
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="rounded-full grid place-items-center text-white font-semibold"
        style={{
          background: u.color,
          width: size,
          height: size,
          fontSize: Math.round(size * 0.42),
        }}
      >
        {u.initials}
      </span>
      {showName && <span className="text-sm text-[var(--color-body)]">{u.name}</span>}
    </span>
  );
}
