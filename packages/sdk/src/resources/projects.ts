// ─────────────────────────────────────────────────────────────
// Zyvan SDK — Projects Resource
// Exposes API-key authorized project inspection operations.
// ─────────────────────────────────────────────────────────────

import { Resource } from './base';
import type { Project, CreateProjectInput, UpdateProjectInput } from './types';

export class ProjectsResource extends Resource {
  /**
   * List all projects accessible to the authenticated API key / organization.
   *
   * @returns Array of project records
   * @throws {AuthenticationError} If the API key is invalid or expired
   * @throws {AuthorizationError} If lacking 'projects:read' scope
   * @throws {ServerError} If an internal server error occurs
   */
  public async list(): Promise<Project[]> {
    const res = await this.httpGet<{ data: Project[] }>('/v1/projects');
    return res.data;
  }

  /**
   * Retrieve details of a single project by its unique identifier.
   *
   * @param id The project ID
   * @returns The project record
   * @throws {NotFoundError} If the project does not exist in the organization
   * @throws {AuthenticationError} If the API key is invalid
   * @throws {AuthorizationError} If lacking 'projects:read' scope
   */
  public async get(id: string): Promise<Project> {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      throw new Error('Project ID is required and must be a non-empty string');
    }
    const res = await this.httpGet<{ data: Project }>(`/v1/projects/${encodeURIComponent(id.trim())}`);
    return res.data;
  }

  /**
   * Create a new project inside the organization.
   *
   * @throws {ValidationError} If input is invalid
   * @throws {AuthorizationError} If lacking 'projects:manage' scope
   */
  public async create(input: CreateProjectInput): Promise<Project> {
    if (!input?.name?.trim()) {
      throw new Error('Project name is required and must be a non-empty string');
    }
    const res = await this.httpPost<{ data: Project }>('/v1/projects', input);
    return res.data;
  }

  /**
   * Update project name or status ('active' | 'disabled').
   *
   * @throws {NotFoundError} If the project does not exist
   * @throws {AuthorizationError} If lacking 'projects:manage' scope
   */
  public async update(id: string, input: UpdateProjectInput): Promise<Project> {
    if (!id?.trim()) {
      throw new Error('Project ID is required and must be a non-empty string');
    }
    const res = await this.httpPatch<{ data: Project }>(
      `/v1/projects/${encodeURIComponent(id.trim())}`,
      input
    );
    return res.data;
  }
}
