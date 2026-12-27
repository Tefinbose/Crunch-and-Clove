import "dotenv/config";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

const adminEnvSchema = z.object({
  ADMIN_EMAIL: z
    .string()
    .trim()
    .email("ADMIN_EMAIL must be a valid email address."),
  ADMIN_PASSWORD: z
    .string()
    .min(10, "ADMIN_PASSWORD must be at least 10 characters long."),
  ADMIN_NAME: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .optional()
    .default("Elite Bazaar Admin"),
});

async function main() {
  const parsed = adminEnvSchema.safeParse({
    ADMIN_EMAIL: process.env.ADMIN_EMAIL,
    ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
    ADMIN_NAME: process.env.ADMIN_NAME || undefined,
  });

  if (!parsed.success) {
    console.error("Invalid or missing admin initialization environment variables:");
    for (const issue of parsed.error.issues) {
      console.error(` - ${issue.path.join(".")}: ${issue.message}`);
    }
    console.error(
      "\nSet ADMIN_EMAIL and ADMIN_PASSWORD in your environment or .env file and re-run.",
    );
    process.exit(1);
  }

  const email = parsed.data.ADMIN_EMAIL.toLowerCase();
  const hashedPassword = await bcrypt.hash(parsed.data.ADMIN_PASSWORD, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {
      name: parsed.data.ADMIN_NAME,
      password: hashedPassword,
      role: UserRole.ADMIN,
      isActive: true,
      emailVerified: new Date(),
    },
    create: {
      email,
      name: parsed.data.ADMIN_NAME,
      password: hashedPassword,
      role: UserRole.ADMIN,
      isActive: true,
      emailVerified: new Date(),
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      isActive: true,
    },
  });

  console.log("Admin user initialized successfully:", admin);
}

main()
  .catch((err) => {
    console.error("Admin initialization failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

