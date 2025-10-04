#!/usr/bin/env node

/**
 * Simple Node.js Script: Create Default Workspaces
 *
 * This script creates default workspaces for all existing organizations.
 *
 * Run with: node scripts/migrations/create-default-workspaces-simple.js
 */

const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('🚀 Starting default workspace migration...');

  try {
    // Get all organizations without default workspaces
    const organizations = await prisma.organization.findMany({
      where: {
        workspaces: {
          none: {
            isDefault: true,
            deletedAt: null,
          },
        },
      },
      include: {
        users: {
          where: { disabled: false },
          include: { user: true },
          orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
        },
        Integration: {
          where: { deletedAt: null },
          select: { id: true },
        },
      },
    });

    console.log(
      `📊 Found ${organizations.length} organizations without default workspaces`
    );

    for (const org of organizations) {
      try {
        // Find owner user (first SUPERADMIN, ADMIN, or USER)
        const ownerUser =
          org.users.find((u) => u.role === 'SUPERADMIN') ||
          org.users.find((u) => u.role === 'ADMIN') ||
          org.users[0];

        if (!ownerUser) {
          console.error(`❌ No users found for organization ${org.name}`);
          continue;
        }

        // Create default workspace
        const workspaceName = org.name
          ? `${org.name} Workspace`
          : 'Default Workspace';

        const workspace = await prisma.workspace.create({
          data: {
            name: workspaceName,
            description: 'Default workspace for your organization',
            isDefault: true,
            organizationId: org.id,
          },
        });

        console.log(
          `✅ Created workspace "${workspaceName}" for "${org.name}"`
        );

        // Add owner as workspace member
        await prisma.workspaceMember.create({
          data: {
            userId: ownerUser.userId,
            workspaceId: workspace.id,
            role: 'OWNER',
            permissions: JSON.stringify([]),
            joinedAt: new Date(),
          },
        });

        // Add other users as members
        for (const userOrg of org.users) {
          if (userOrg.userId !== ownerUser.userId) {
            const role = userOrg.role === 'ADMIN' ? 'ADMIN' : 'EDITOR';

            await prisma.workspaceMember.create({
              data: {
                userId: userOrg.userId,
                workspaceId: workspace.id,
                role: role,
                permissions: JSON.stringify([]),
                joinedAt: new Date(),
              },
            });
          }
        }

        console.log(`👥 Added ${org.users.length} members to workspace`);

        // Assign all integrations to workspace
        if (org.Integration.length > 0) {
          const assignments = org.Integration.map((integration) => ({
            workspaceId: workspace.id,
            integrationId: integration.id,
          }));

          await prisma.workspaceIntegration.createMany({
            data: assignments,
            skipDuplicates: true,
          });

          console.log(`🔗 Assigned ${org.Integration.length} integrations`);
        }
      } catch (error) {
        console.error(`❌ Error processing ${org.name}:`, error.message);
      }
    }

    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
