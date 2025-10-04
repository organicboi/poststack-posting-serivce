# Workspace Migration Scripts

This directory contains scripts to migrate existing Postiz data to support the new workspace system.

## Scripts

### 1. create-default-workspaces.ts

Advanced TypeScript migration script with validation and error handling.

**Features:**

- Creates default workspaces for all existing organizations
- Assigns all organization users as workspace members with appropriate roles
- Assigns all existing integrations to default workspaces
- Comprehensive error handling and validation
- Dry-run mode for testing

**Usage:**

```bash
# Dry run (shows what would be migrated)
npx tsx scripts/migrations/create-default-workspaces.ts --dry-run

# Execute migration
npx tsx scripts/migrations/create-default-workspaces.ts
```

### 2. create-default-workspaces-simple.js

Simplified Node.js script for basic migration.

**Usage:**

```bash
node scripts/migrations/create-default-workspaces-simple.js
```

## Migration Process

The migration scripts perform the following steps:

1. **Find Organizations**: Identify organizations that don't have default workspaces
2. **Create Workspaces**: Create a default workspace for each organization
3. **Assign Members**: Add all organization users as workspace members:
   - First SUPERADMIN/ADMIN becomes workspace OWNER
   - ADMINs become workspace ADMINs
   - USERs become workspace EDITORs
4. **Assign Integrations**: Move all organization integrations to the default workspace
5. **Validate**: Ensure migration completed successfully

## Pre-Migration Checklist

Before running the migration:

1. ✅ **Backup Database**: Ensure you have a recent backup
2. ✅ **Test Environment**: Run migration in a test environment first
3. ✅ **Prisma Generate**: Run `npx prisma generate` to ensure latest schema
4. ✅ **Dependencies**: Ensure all workspace services are properly set up

## Post-Migration

After successful migration:

1. **Verify Data**: Check that all organizations have default workspaces
2. **Test Features**: Test workspace functionality in the application
3. **Update Services**: Ensure existing services work with workspace filtering
4. **Monitor**: Watch for any issues in production

## Rollback

If rollback is needed:

1. Use database backup to restore pre-migration state
2. Or manually delete workspace-related records:
   ```sql
   DELETE FROM "WorkspaceIntegration";
   DELETE FROM "WorkspaceMember";
   DELETE FROM "Workspace";
   ```

## Migration Results

The scripts will output:

- Number of organizations processed
- Number of workspaces created
- Number of members added
- Number of integrations assigned
- Any errors encountered

## Support

If you encounter issues:

1. Check the error logs from the migration output
2. Verify database constraints and foreign key relationships
3. Ensure Prisma client is up to date
4. Contact the development team with specific error messages
