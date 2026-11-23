import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError } from "@/lib/errors";
export type Tx = Prisma.TransactionClient;
// Every bid mutation and acceptance acquires this same lock first.
export async function lockQuote(tx: Tx, id: string) {
  await tx.$queryRaw`SELECT id FROM "QuoteRequest" WHERE id = ${id} FOR UPDATE`;
}
export async function serial<T>(fn: (tx: Tx) => Promise<T>) {
  try {
    return await db.$transaction(fn, {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      timeout: 15000,
    });
  } catch (e) {
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      ["P2034", "P2002"].includes(e.code)
    )
      throw new AppError(
        409,
        "Dữ liệu vừa thay đổi. Vui lòng tải lại và thử lại.",
      );
    throw e;
  }
}
