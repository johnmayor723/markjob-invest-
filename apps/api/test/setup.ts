import { prisma } from "../src/db";

/** Empties the test database before the suite. Refuses to run unless the database name ends in _test. */
export async function setup() {
  const url = process.env.DATABASE_URL ?? "";
  if (!/\/[^/?]+_test(\?|$)/.test(url)) throw new Error("Tests must run against a database whose name ends in _test");
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  if (tables.length) await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t.tablename}"`).join(", ")} CASCADE`);
  await prisma.$disconnect();
}
