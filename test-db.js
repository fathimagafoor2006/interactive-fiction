import prisma from "./db.js";

async function main() {
  console.log("Database connected!");

  const count = await prisma.story.count();

  console.log("Stories:", count);
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });