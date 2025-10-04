import { Injectable, ForbiddenException } from '@nestjs/common';
import { WorkspacePermission } from '@prisma/client';
import { PostsService } from '@gitroom/nestjs-libraries/database/prisma/posts/posts.service';
import { WorkspacePermissionService } from '@gitroom/nestjs-libraries/services/workspace';
import { CreatePostDto } from '@gitroom/nestjs-libraries/dtos/posts/create.post.dto';
import { GetPostsDto } from '@gitroom/nestjs-libraries/dtos/posts/get.posts.dto';

/**
 * Workspace-aware Posts Service
 *
 * This service wraps the existing PostsService to add workspace-level
 * permission checking and data filtering.
 *
 * Usage: Replace direct PostsService calls with this service in controllers
 * that need workspace-aware functionality.
 */
@Injectable()
export class WorkspacePostsService {
  constructor(
    private readonly postsService: PostsService,
    private readonly permissionService: WorkspacePermissionService
  ) {}

  /**
   * Get posts filtered by workspace and user permissions
   */
  async getPosts(
    userId: string,
    workspaceId: string,
    orgId: string,
    query: GetPostsDto
  ) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    // Get all posts and filter by workspace
    const posts = await this.postsService.getPosts(orgId, query);

    // Filter posts to only show those in the current workspace
    return posts.filter(
      (post) => post.workspaceId === workspaceId || !post.workspaceId
    );
  }

  /**
   * Create posts with workspace assignment and permission checking
   */
  async createPost(
    userId: string,
    workspaceId: string,
    orgId: string,
    body: CreatePostDto
  ) {
    // Check if user can create posts in this workspace
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.POST_CREATE
    );

    // Add workspace context to the post creation
    const workspaceAwareBody = {
      ...body,
      workspaceId, // Add workspace ID to the post data
    };

    return this.postsService.createPost(orgId, workspaceAwareBody);
  }

  /**
   * Get a specific post with workspace permission checking
   */
  async getPost(
    userId: string,
    workspaceId: string,
    orgId: string,
    postId: string,
    convertToJPEG = false
  ) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    const post = await this.postsService.getPost(orgId, postId, convertToJPEG);

    // Check if post belongs to the workspace
    if (
      post &&
      post.posts?.[0]?.workspaceId &&
      post.posts[0].workspaceId !== workspaceId
    ) {
      throw new ForbiddenException('Post not accessible in this workspace');
    }

    return post;
  }

  /**
   * Delete post with workspace permission checking
   */
  async deletePost(
    userId: string,
    workspaceId: string,
    orgId: string,
    group: string
  ) {
    // Check if user can delete posts in this workspace
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.POST_DELETE
    );

    // Additional check: verify the post belongs to this workspace
    // (This would require extending the PostsService to include workspace checking)

    return this.postsService.deletePost(orgId, group);
  }

  /**
   * Change post date with workspace permission checking
   */
  async changeDate(
    userId: string,
    workspaceId: string,
    orgId: string,
    postId: string,
    date: string
  ) {
    // Check if user can edit posts in this workspace
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.POST_EDIT
    );

    return this.postsService.changeDate(orgId, postId, date);
  }

  /**
   * Get post statistics with workspace filtering
   */
  async getStatistics(
    userId: string,
    workspaceId: string,
    orgId: string,
    postId: string
  ) {
    // Check analytics permission
    await this.permissionService.requirePermission(
      userId,
      workspaceId,
      WorkspacePermission.ANALYTICS_VIEW
    );

    return this.postsService.getStatistics(orgId, postId);
  }

  /**
   * Create tags with workspace assignment
   */
  async createTag(
    userId: string,
    workspaceId: string,
    orgId: string,
    body: any
  ) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    // Add workspace context to tag creation
    const workspaceAwareBody = {
      ...body,
      workspaceId,
    };

    return this.postsService.createTag(orgId, workspaceAwareBody);
  }

  /**
   * Get tags filtered by workspace
   */
  async getTags(userId: string, workspaceId: string, orgId: string) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    const tags = await this.postsService.getTags(orgId);

    // Filter tags to only show workspace-specific ones
    return tags.filter(
      (tag) => tag.workspaceId === workspaceId || !tag.workspaceId
    );
  }

  /**
   * Create comments with workspace context
   */
  async createComment(
    userId: string,
    workspaceId: string,
    orgId: string,
    postId: string,
    comment: string
  ) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    // Additional validation: ensure post belongs to workspace
    // (Implementation would depend on extending the service)

    return this.postsService.createComment(orgId, userId, postId, comment);
  }

  /**
   * Get comments filtered by workspace
   */
  async getComments(userId: string, workspaceId: string, postId: string) {
    // Check workspace access
    await this.permissionService.requireMembership(userId, workspaceId);

    const comments = await this.postsService.getComments(postId);

    // Filter comments to only show workspace-accessible ones
    return comments.filter(
      (comment) => comment.workspaceId === workspaceId || !comment.workspaceId
    );
  }
}

// Example of how to update existing controller methods:
/*
// BEFORE (in controller):
@Post()
async createPost(
  @GetOrgFromRequest() org: Organization,
  @Body() body: CreatePostDto
) {
  return this.postsService.createPost(org.id, body);
}

// AFTER (workspace-aware):
@Post()
async createPost(
  @GetUserFromRequest() user: User,
  @GetOrgFromRequest() org: Organization,
  @Query('workspaceId') workspaceId: string,
  @Body() body: CreatePostDto
) {
  return this.workspacePostsService.createPost(
    user.id, 
    workspaceId, 
    org.id, 
    body
  );
}
*/
