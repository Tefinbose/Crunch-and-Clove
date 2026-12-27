import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { releaseExpiredReservations } from "../src/lib/services/reservation.service";

async function main() {
  const result = await releaseExpiredReservations();
  console.log("Reservation sweep completed:", result);
}

main()
  .catch((err) => {
    console.error("Reservation sweep failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

