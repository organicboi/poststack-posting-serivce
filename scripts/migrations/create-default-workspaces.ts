#!/usr/bin/env npx tsx

/**
 * Data Migration Script: Create Default Workspaces
 *
 * This script creates default workspaces for all existing organizations
 * and assigns all existing integrations to those default workspaces.
 *
 * Run with: npx tsx scripts/migrations/create-default-workspaces.ts
 */

import { PrismaClient, WorkspaceRole } from '@prisma/client';

const prisma = new PrismaClient();

interface MigrationResult {
  organizationsProcessed: number;
  workspacesCreated: number;
  membersCreated: number;
  integrationsAssigned: number;
  errors: string[];
}

async function createDefaultWorkspaces(): Promise<MigrationResult> {
  const result: MigrationResult = {
    organizationsProcessed: 0,
    workspacesCreated: 0,
    membersCreated: 0,
    integrationsAssigned: 0,
    errors: [],
  };

  console.log('🚀 Starting default workspace migration...');

  try {
    // Get all organizations that don't have a default workspace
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
          where: {
            disabled: false,
          },
          include: {
            user: true,
          },
          orderBy: [
            { role: 'asc' }, // SUPERADMIN first, then ADMIN, then USER
            { createdAt: 'asc' },
          ],
        },
        Integration: {
          where: {
            deletedAt: null,
          },
          select: {
            id: true,
          },
        },
      },
    });

    console.log(
      `📊 Found ${organizations.length} organizations without default workspaces`
    );

    for (const org of organizations) {
      try {
        result.organizationsProcessed++;

        // Find the best user to be the workspace owner
        // Priority: SUPERADMIN > ADMIN > USER (first one)
        const ownerUser =
          org.users.find((u) => u.role === 'SUPERADMIN') ||
          org.users.find((u) => u.role === 'ADMIN') ||
          org.users[0];

        if (!ownerUser) {
          result.errors.push(
            `No active users found for organization ${org.id} (${org.name})`
          );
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

        result.workspacesCreated++;
        console.log(
          `✅ Created default workspace "${workspaceName}" for organization "${org.name}"`
        );

        // Add all organization users as workspace members
        const memberData = org.users.map((userOrg, index) => ({
          userId: userOrg.userId,
          workspaceId: workspace.id,
          role:
            index === 0 && userOrg.user.id === ownerUser.user.id
              ? WorkspaceRole.OWNER
              : userOrg.role === 'ADMIN'
              ? WorkspaceRole.ADMIN
              : WorkspaceRole.EDITOR,
          permissions: JSON.stringify([]), // Will use role-based permissions
          joinedAt: new Date(),
        }));

        await prisma.workspaceMember.createMany({
          data: memberData,
          skipDuplicates: true,
        });

        result.membersCreated += memberData.length;
        console.log(`👥 Added ${memberData.length} members to workspace`);

        // Assign all organization integrations to the default workspace
        if (org.Integration.length > 0) {
          const integrationAssignments = org.Integration.map((integration) => ({
            workspaceId: workspace.id,
            integrationId: integration.id,
          }));

          await prisma.workspaceIntegration.createMany({
            data: integrationAssignments,
            skipDuplicates: true,
          });

          result.integrationsAssigned += org.Integration.length;
          console.log(
            `🔗 Assigned ${org.Integration.length} integrations to workspace`
          );
        }
      } catch (error) {
        const errorMsg = `Failed to process organization ${org.id} (${
          org.name
        }): ${error instanceof Error ? error.message : String(error)}`;
        result.errors.push(errorMsg);
        console.error(`❌ ${errorMsg}`);
      }
    }
  } catch (error) {
    const errorMsg = `Fatal error during migration: ${
      error instanceof Error ? error.message : String(error)
    }`;
    result.errors.push(errorMsg);
    console.error(`💥 ${errorMsg}`);
  }

  return result;
}

async function validateMigration(): Promise<void> {
  console.log('\n🔍 Validating migration results...');

  // Check that all organizations now have default workspaces
  const orgsWithoutDefault = await prisma.organization.count({
    where: {
      workspaces: {
        none: {
          isDefault: true,
          deletedAt: null,
        },
      },
    },
  });

  if (orgsWithoutDefault > 0) {
    console.warn(
      `⚠️  WARNING: ${orgsWithoutDefault} organizations still don't have default workspaces`
    );
  } else {
    console.log('✅ All organizations now have default workspaces');
  }

  // Check workspace member counts
  const totalWorkspaces = await prisma.workspace.count({
    where: { isDefault: true, deletedAt: null },
  });

  const totalMembers = await prisma.workspaceMember.count({
    where: { deletedAt: null },
  });

  const totalIntegrationAssignments = await prisma.workspaceIntegration.count();

  console.log(`📈 Migration Summary:`);
  console.log(`   - Default workspaces: ${totalWorkspaces}`);
  console.log(`   - Workspace members: ${totalMembers}`);
  console.log(`   - Integration assignments: ${totalIntegrationAssignments}`);
}

async function main(): Promise<void> {
  try {
    const startTime = Date.now();

    // Run the migration
    const result = await createDefaultWorkspaces();

    // Print results
    console.log('\n📋 Migration Results:');
    console.log(`   Organizations processed: ${result.organizationsProcessed}`);
    console.log(`   Workspaces created: ${result.workspacesCreated}`);
    console.log(`   Members created: ${result.membersCreated}`);
    console.log(`   Integrations assigned: ${result.integrationsAssigned}`);

    if (result.errors.length > 0) {
      console.log(`\n❌ Errors (${result.errors.length}):`);
      result.errors.forEach((error) => console.log(`   - ${error}`));
    }

    // Validate migration
    await validateMigration();

    const duration = Date.now() - startTime;
    console.log(`\n⏱️  Migration completed in ${duration}ms`);

    if (result.errors.length === 0) {
      console.log('🎉 Migration successful!');
    } else {
      console.log('⚠️  Migration completed with errors');
      process.exit(1);
    }
  } catch (error) {
    console.error('💥 Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Add command line options
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');

if (isDryRun) {
  console.log('🧪 DRY RUN MODE - No changes will be made');

  // For dry run, just show what would be migrated
  prisma.organization
    .findMany({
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
          include: { user: { select: { email: true, name: true } } },
        },
        Integration: {
          where: { deletedAt: null },
          select: { id: true, name: true },
        },
      },
    })
    .then((orgs) => {
      console.log(`Would process ${orgs.length} organizations:`);
      orgs.forEach((org) => {
        console.log(
          `  - ${org.name} (${org.users.length} users, ${org.Integration.length} integrations)`
        );
      });
      process.exit(0);
    });
} else {
  // Run the actual migration
  main().catch((error) => {
    console.error('Unhandled error:', error);
    process.exit(1);
  });
}

export { createDefaultWorkspaces, validateMigration };
