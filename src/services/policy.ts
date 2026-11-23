import { Role, User } from "@prisma/client";
import { db } from "@/lib/db";
import { check } from "@/lib/errors";
export type Actor = Pick<User, "id" | "role">;
export function role(user: Actor, ...roles: Role[]) {
  check(
    roles.includes(user.role),
    "Bạn không có quyền thực hiện thao tác này.",
    403,
  );
}
export async function artisan(user: Actor, approved = true) {
  role(user, "ARTISAN");
  const w = await db.workshop.findUnique({ where: { ownerId: user.id } });
  check(w, "Bạn chưa có hồ sơ xưởng.", 403);
  if (approved)
    check(
      w.status === "APPROVED",
      "Xưởng cần được duyệt để thực hiện thao tác này.",
      403,
    );
  return w;
}
export async function ownedMedia(
  user: Actor,
  ids: string[],
  privateOnly = false,
) {
  const count = await db.mediaAsset.count({
    where: { id: { in: ids }, ownerId: user.id, private: privateOnly },
  });
  check(
    count === ids.length && new Set(ids).size === ids.length,
    "Ảnh không hợp lệ hoặc không thuộc tài khoản của bạn.",
    403,
  );
}
