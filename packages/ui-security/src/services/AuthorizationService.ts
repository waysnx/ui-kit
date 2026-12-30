/**
 * @file services/AuthorizationService.ts
 * Authorization, access control, and permission evaluation service
 * 
 * Provides permission, role, scope, and feature flag evaluation with caching.
 * Implements hierarchical permission checking, policy enforcement, and feature toggles.
 * 
 * @example
 * ```tsx
 * const authzService = new AuthorizationService(httpClient, {
 *   cacheTTL: 300000, // 5 minutes
 *   enableCaching: true,
 * });
 * 
 * // Check permission
 * const canCreate = await authzService.hasPermission('user123', 'user.create');
 * 
 * // Check role
 * const isAdmin = await authzService.hasRole('user123', 'admin');
 * 
 * // Evaluate access
 * const access = await authzService.evaluateAccess({
 *   userId: 'user123',
 *   permission: 'employee.view',
 *   resource: 'employees',
 *   resourceId: 'emp456',
 * });
 * 
 * // Check feature
 * const featureEnabled = await authzService.isFeatureEnabled('new_dashboard', 'user123');
 * ```
 */

import {
  PermissionDefinition,
  RoleDefinition,
  ScopeDefinition,
  FeatureFlagDefinition,
  PolicyDefinition,
  AccessEvaluationResult,
  AuthorizationContext,
  PermissionCheckRequest,
  RoleCheckRequest,
  FeatureAccessRequest,
  ScopeCheckRequest,
  PolicyCondition,
  FeatureAudience,
  FeatureCondition,
} from '../types/authorization';

/**
 * HTTP client interface
 */
interface HttpClient {
  post<T>(url: string, data: any): Promise<T>;
  get<T>(url: string): Promise<T>;
}

/**
 * Authorization service configuration
 */
interface AuthorizationConfig {
  httpClient?: HttpClient;
  cacheTTL?: number; // Time to live for cached data in ms
  enableCaching?: boolean;
  defaultCacheTTL?: number; // Default cache TTL if not specified
  maxCacheSize?: number; // Maximum number of items to cache
}

/**
 * Cache entry for authorization data
 */
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

/**
 * Authorization service
 */
export class AuthorizationService {
  private cacheTTL: number;
  private enableCaching: boolean;
  private maxCacheSize: number;

  // Cache storage
  private roleCache = new Map<string, CacheEntry<string[]>>();
  private contextCache = new Map<string, CacheEntry<AuthorizationContext>>();
  private featureFlagCache = new Map<string, CacheEntry<FeatureFlagDefinition>>();
  private policyCache = new Map<string, CacheEntry<PolicyDefinition>>();

  // In-memory data stores
  private permissions = new Map<string, PermissionDefinition>();
  private roles = new Map<string, RoleDefinition>();
  private scopes = new Map<string, ScopeDefinition>();
  private features = new Map<string, FeatureFlagDefinition>();
  private policies = new Map<string, PolicyDefinition>();

  constructor(config?: AuthorizationConfig) {
    this.cacheTTL = config?.cacheTTL || config?.defaultCacheTTL || 300000; // 5 minutes default
    this.enableCaching = config?.enableCaching !== false;
    this.maxCacheSize = config?.maxCacheSize || 500;
  }

  /**
   * Check if user has permission
   * 
   * @param userId - User ID
   * @param permission - Permission name or definition
   * @param resource - Optional resource name
   * @returns true if user has permission
   */
  async hasPermission(
    userId: string,
    permission: string | PermissionDefinition,
    resource?: string
  ): Promise<boolean> {
    try {
      const result = await this.checkPermission({
        userId,
        permission,
        resource,
      });
      return result.allowed;
    } catch (error) {
      console.error('Error checking permission:', error);
      return false;
    }
  }

  /**
   * Check permission with detailed result
   */
  async checkPermission(request: PermissionCheckRequest): Promise<AccessEvaluationResult> {
    try {
      const permission = typeof request.permission === 'string' ? request.permission : request.permission.id;
      if (!request.userId || !permission) return { allowed: false, reason: 'Missing user or permission' };

      // Cache the user context, never the decision: resources and conditions vary by request.
      const context = await this.getAuthorizationContext(request.userId);
      const policy = this.evaluatePolicy(request, permission, context.roles);
      if (policy) return policy;
      if (context.permissions.includes(permission)) {
        return { allowed: true, reason: 'Direct permission granted' };
      }
      for (const roleId of context.roles) {
        if (this.roles.get(roleId)?.permissions.includes(permission)) {
          return { allowed: true, reason: 'Permission granted through role: ' + roleId };
        }
      }
      return { allowed: false, reason: 'Permission denied: insufficient privileges',
        deniedBy: ['direct_check', 'role_check', 'policy_check'] };
    } catch {
      return { allowed: false, reason: 'Permission evaluation failed' };
    }
  }

  /**
   * Check if user has role
   * 
   * @param userId - User ID
   * @param role - Role name or definition
   * @param scope - Optional scope
   * @returns true if user has role
   */
  async hasRole(
    userId: string,
    role: string | RoleDefinition,
    scope?: string
  ): Promise<boolean> {
    try {
      const result = await this.checkRole({
        userId,
        role,
        scope: scope as any,
      });
      return result.allowed;
    } catch (error) {
      console.error('Error checking role:', error);
      return false;
    }
  }

  /**
   * Check role with detailed result
   */
  async checkRole(request: RoleCheckRequest): Promise<AccessEvaluationResult> {
    const roleName = typeof request.role === 'string' ? request.role : request.role.id;

    // Check cache first
    if (this.enableCaching) {
      const cached = this.getCachedRole(request.userId);
      if (cached && cached.includes(roleName)) {
        return {
          allowed: true,
          reason: `User has role: ${roleName}`,
        };
      }
    }

    // Get user context
    const context = await this.getAuthorizationContext(request.userId);
    
    const hasRole = context.roles.includes(roleName);
    
    if (hasRole) {
      return {
        allowed: true,
        reason: `User has role: ${roleName}`,
      };
    }

    return {
      allowed: false,
      reason: `User does not have role: ${roleName}`,
    };
  }

  /**
   * Check if user has access to scope
   */
  async hasScope(
    userId: string,
    scope: string | ScopeDefinition
  ): Promise<boolean> {
    try {
      const result = await this.checkScope({
        userId,
        scope,
      });
      return result.allowed;
    } catch (error) {
      console.error('Error checking scope:', error);
      return false;
    }
  }

  /**
   * Check scope with detailed result
   */
  async checkScope(request: ScopeCheckRequest): Promise<AccessEvaluationResult> {
    const scopeName = typeof request.scope === 'string' ? request.scope : request.scope.id;

    const context = await this.getAuthorizationContext(request.userId);
    
    if (context.scopes.includes(scopeName)) {
      return {
        allowed: true,
        reason: `User has scope: ${scopeName}`,
      };
    }

    return {
      allowed: false,
      reason: `User does not have scope: ${scopeName}`,
    };
  }

  /**
   * Check if feature is enabled for user
   */
  async isFeatureEnabled(
    featureKey: string,
    userId?: string,
    organizationId?: string
  ): Promise<boolean> {
    try {
      // Check cache first
      if (this.enableCaching) {
        const cached = this.getCachedFeature(featureKey);
        if (cached) {
          return await this.evaluateFeatureFlag(cached, userId, organizationId);
        }
      }

      // Get feature from storage
      const feature = this.features.get(featureKey);
      if (!feature) {
        return false;
      }

      // Evaluate feature
      const enabled = await this.evaluateFeatureFlag(feature, userId, organizationId);
      
      if (this.enableCaching) {
        this.cacheFeature(featureKey, feature);
      }

      return enabled;
    } catch (error) {
      console.error('Error checking feature:', error);
      return false;
    }
  }

  /**
   * Check feature access with detailed result
   */
  async checkFeature(request: FeatureAccessRequest): Promise<AccessEvaluationResult> {
    const enabled = await this.isFeatureEnabled(
      request.featureId,
      request.userId,
      request.organizationId
    );

    return {
      allowed: enabled,
      reason: enabled ? 'Feature enabled' : 'Feature disabled',
    };
  }

  /**
   * Evaluate access based on permission check request
   */
  async evaluateAccess(request: PermissionCheckRequest): Promise<AccessEvaluationResult> {
    return this.checkPermission(request);
  }

  /**
   * Get authorization context for user
   */
  async getAuthorizationContext(userId: string): Promise<AuthorizationContext> {
    // Check cache first
    if (this.enableCaching) {
      const cached = this.getCachedContext(userId);
      if (cached) {
        return cached;
      }
    }

    // Build context from stored data
    const context: AuthorizationContext = {
      userId,
      roles: [],
      permissions: [],
      scopes: [],
      features: [],
      enabledFeatures: [],
      disabledFeatures: [],
    };

    // In a real implementation, this would fetch from backend
    // For now, return empty context
    if (this.enableCaching) {
      this.cacheContext(userId, context);
    }

    return context;
  }

  /**
   * Set user authorization context
   */
  setAuthorizationContext(context: AuthorizationContext): void {
    if (this.enableCaching) {
      this.cacheContext(context.userId, context);
    }
  }

  /**
   * Register permission
   */
  registerPermission(permission: PermissionDefinition): void {
    this.permissions.set(permission.id, permission);
  }

  /**
   * Register role
   */
  registerRole(role: RoleDefinition): void {
    this.roles.set(role.id, role);
  }

  /**
   * Register scope
   */
  registerScope(scope: ScopeDefinition): void {
    this.scopes.set(scope.id, scope);
  }

  /**
   * Register feature flag
   */
  registerFeature(feature: FeatureFlagDefinition): void {
    this.featureFlagCache.delete(feature.key);
    this.features.set(feature.key, feature);
  }

  /**
   * Register policy
   */
  registerPolicy(policy: PolicyDefinition): void {
    this.policies.set(policy.id, policy);
  }

  /**
   * Clear all caches
   */
  clearCache(): void {
    this.roleCache.clear();
    this.contextCache.clear();
    this.featureFlagCache.clear();
    this.policyCache.clear();
  }

  /**
   * Clear cache for specific user
   */
  clearUserCache(userId: string): void {
    // Clear all caches that contain this user
    this.roleCache.delete(userId);
    this.contextCache.delete(userId);
  }

  /**
   * Get cache statistics
   */
  getCacheStats() {
    return {
      permissionCache: 0,
      roleCache: this.roleCache.size,
      contextCache: this.contextCache.size,
      featureFlagCache: this.featureFlagCache.size,
      policyCache: this.policyCache.size,
      totalCacheSize:
        this.roleCache.size + 
        this.contextCache.size + 
        this.featureFlagCache.size + 
        this.policyCache.size,
    };
  }

  // Private helper methods

  /**
   * Evaluate policy for permission
   */
  private evaluatePolicy(
    request: PermissionCheckRequest, permission: string, roles: string[]
  ): AccessEvaluationResult | undefined {
    let grant: AccessEvaluationResult | undefined;
    const fields = { ...request.context, userId: request.userId, permission,
      resource: request.resource, resourceId: request.resourceId };
    for (const policy of this.policies.values()) {
      if (!policy.actions.includes(permission) && !policy.actions.includes('*')) continue;
      const principal = policy.principal;
      if (principal !== undefined && principal !== '*' && principal !== request.userId && !roles.includes(principal)) continue;
      if (!request.resource && !policy.resources.includes('*')) return { allowed: false, reason: 'Missing resource' };
      if (!policy.resources.includes('*') && (!request.resource || !policy.resources.includes(request.resource))) continue;
      const checks = policy.conditions?.map(c => this.evaluateCondition(c, fields)) ?? [];
      if (checks.includes(undefined)) return { allowed: false, reason: 'Incomplete or invalid policy condition' };
      if (checks.includes(false)) continue;
      // A matching deny overrides grants regardless of registration order.
      if (policy.effect !== 'allow') {
        return { allowed: false, reason: 'Policy denied access', deniedBy: [policy.id] };
      }
      grant = { allowed: true, reason: 'Policy granted access', matchedPolicies: [policy.id] };
    }
    return grant;
  }

  private evaluateCondition(condition: PolicyCondition | FeatureCondition, context: Record<string, unknown>): boolean | undefined {
    if (!condition.field || !Object.prototype.hasOwnProperty.call(context, condition.field) ||
        context[condition.field] == null || condition.value == null) {
      return undefined;
    }

    const value = context[condition.field];

    switch (condition.operator) {
      case 'equals':
        return value === condition.value;
      case 'notEquals':
        return value !== condition.value;
      case 'contains':
        return String(value).includes(condition.value);
      case 'in':
        return Array.isArray(condition.value) ? condition.value.includes(value) : undefined;
      case 'regex':
        try {
          return new RegExp(condition.value).test(String(value));
        } catch {
          return undefined;
        }
      default:
        return undefined;
    }
  }

  /**
   * Evaluate feature flag for user
   */
  private async evaluateFeatureFlag(
    feature: FeatureFlagDefinition,
    userId?: string,
    organizationId?: string
  ): Promise<boolean> {
    if (feature.enabled !== true) {
      return false;
    }

    // Check rollout percentage
    if (feature.rolloutPercentage !== undefined && feature.rolloutPercentage < 100) {
      const hash = this.hashUserId(userId || 'anonymous');
      if ((hash % 100) >= feature.rolloutPercentage) {
        return false;
      }
    }

    // Check audiences
    if (feature.audiences && feature.audiences.length > 0) {
      const needsRoles = feature.audiences.some(a => a.type === 'role-based');
      const roles = needsRoles && userId ? (await this.getAuthorizationContext(userId)).roles : [];
      if (!feature.audiences.some(a => this.matchesAudience(a, roles, userId, organizationId))) return false;
    }

    // Check conditions
    if (feature.conditions && feature.conditions.length > 0) {
      const context = { userId, organizationId };
      return feature.conditions.every(condition => 
        this.evaluateCondition(condition, context) === true
      );
    }

    return true;
  }

  /**
   * Check if user matches feature audience
   */
  private matchesAudience(audience: FeatureAudience, roles: string[], userId?: string, organizationId?: string): boolean {
    if (audience.condition) return false; // No expression evaluator is configured.
    if (audience.userIds && (!userId || !audience.userIds.includes(userId))) return false;
    if (audience.organizationIds && (!organizationId || !audience.organizationIds.includes(organizationId))) return false;
    switch (audience.type) {
      case 'public': return true;
      case 'authenticated': return !!userId;
      case 'role-based': return !!userId && !!audience.roles?.some(role => roles.includes(role));
      case 'custom': return !!(audience.userIds?.length || audience.organizationIds?.length);
      default: return false;
    }
  }

  /**
   * Hash user ID for rollout percentage calculation
   */
  private hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      const char = userId.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }

  // Cache helper methods

  /**
   * Get cached roles
   */
  private getCachedRole(userId: string): string[] | undefined {
    const entry = this.roleCache.get(userId);
    if (!entry) {
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.roleCache.delete(userId);
      return undefined;
    }

    return entry.data;
  }

  /**
   * Get cached context
   */
  private getCachedContext(userId: string): AuthorizationContext | undefined {
    const entry = this.contextCache.get(userId);
    if (!entry) {
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.contextCache.delete(userId);
      return undefined;
    }

    return entry.data;
  }

  /**
   * Cache context
   */
  private cacheContext(userId: string, context: AuthorizationContext): void {
    if (!this.enableCaching) {
      return;
    }

    this.contextCache.set(userId, {
      data: context,
      expiresAt: Date.now() + this.cacheTTL,
    });

    // Enforce max cache size
    if (this.contextCache.size > this.maxCacheSize) {
      const firstKey = this.contextCache.keys().next().value;
      if (firstKey) {
        this.contextCache.delete(firstKey);
      }
    }
  }

  /**
   * Get cached feature
   */
  private getCachedFeature(featureKey: string): FeatureFlagDefinition | undefined {
    const entry = this.featureFlagCache.get(featureKey);
    if (!entry) {
      return undefined;
    }

    if (Date.now() > entry.expiresAt) {
      this.featureFlagCache.delete(featureKey);
      return undefined;
    }

    return entry.data;
  }

  /**
   * Cache feature
   */
  private cacheFeature(featureKey: string, feature: FeatureFlagDefinition): void {
    if (!this.enableCaching) {
      return;
    }

    this.featureFlagCache.set(featureKey, {
      data: feature,
      expiresAt: Date.now() + this.cacheTTL,
    });

    // Enforce max cache size
    if (this.featureFlagCache.size > this.maxCacheSize) {
      const firstKey = this.featureFlagCache.keys().next().value;
      if (firstKey) {
        this.featureFlagCache.delete(firstKey);
      }
    }
  }
}

export default AuthorizationService;
