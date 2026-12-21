import prisma from "./db.js";

async function main() {
    const sceneIdsToDelete = [4, 5, 89];

    for (const id of sceneIdsToDelete) {
        const scene = await prisma.scene.findUnique({
            where: { id },
            include: { incomingChoices: true, outgoingChoices: true },
        });

        if (!scene) {
            console.log(`Scene ${id} not found. Skipping.`);
            continue;
        }

        if (
            scene.incomingChoices.length > 0 ||
            scene.outgoingChoices.length > 0
        ) {
            console.log(`Scene ${id} has connections. Skipping.`);
            continue;
        }

        await prisma.scene.delete({
            where: { id },
        });

        console.log(`Deleted: ${scene.title} (ID: ${id})`);
    }
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });