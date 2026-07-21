import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import { AuthRequest } from '../types';
import Api from '../models/Api';
import ApiVersion from '../models/ApiVersion';
import ApiTag from '../models/ApiTag';
import Workspace from '../models/Workspace';
import ActivityLog from '../models/ActivityLog';
import { validateOpenApiSpec } from '../utils/openapiValidator';

// Zod validation schemas
export const createApiSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'API name must be at least 2 characters'),
    description: z.string().optional(),
    version: z.string().min(1, 'Version is required'),
    status: z.enum(['Active', 'Draft', 'Deprecated']),
    specification: z.string().min(1, 'OpenAPI specification content is required'),
    specificationType: z.enum(['yaml', 'json']),
    tags: z.array(z.string()).default([]),
    workspaceId: z.string().refine((val) => Types.ObjectId.isValid(val), {
      message: 'Invalid workspace ID',
    }),
  }),
});

export const updateApiSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'API name must be at least 2 characters'),
    description: z.string().optional(),
    version: z.string().min(1, 'Version is required'),
    status: z.enum(['Active', 'Draft', 'Deprecated']),
    specification: z.string().min(1, 'OpenAPI specification content is required'),
    specificationType: z.enum(['yaml', 'json']),
    tags: z.array(z.string()).default([]),
  }),
});

// GET /api/apis - Fetch all workspace APIs with filters, search, and sorting
export const getApis = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const workspaceId = req.query.workspaceId as string;
    const search = req.query.search as string;
    const status = req.query.status as string;
    const createdBy = req.query.createdBy as string;
    const tag = req.query.tag as string;
    const sortBy = req.query.sortBy as string;

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const skip = (page - 1) * limit;

    // Enforce organization scoping
    const filterQuery: any = {
      organization: req.user.organization,
    };

    // Filter by Workspace
    if (workspaceId && Types.ObjectId.isValid(workspaceId)) {
      filterQuery.workspace = new Types.ObjectId(workspaceId);
    } else {
      // Fallback: search across user's organization workspace
      const defaultWorkspace = await Workspace.findOne({ organization: req.user.organization });
      if (defaultWorkspace) {
        filterQuery.workspace = defaultWorkspace._id;
      }
    }

    // Status filter
    if (status && ['Active', 'Draft', 'Deprecated'].includes(status)) {
      filterQuery.status = status;
    }

    // Creator filter
    if (createdBy && Types.ObjectId.isValid(createdBy)) {
      filterQuery.createdBy = new Types.ObjectId(createdBy);
    }

    // Tag filter
    if (tag) {
      filterQuery.tags = tag;
    }

    // Search query: check name, description, or tags
    if (search) {
      filterQuery.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } },
      ];
    }

    // Sorting parameters
    let sortOptions: any = { updatedAt: -1 }; // default: Recently Updated
    if (sortBy) {
      if (sortBy === 'name') {
        sortOptions = { name: 1 };
      } else if (sortBy === 'createdDate') {
        sortOptions = { createdAt: -1 };
      } else if (sortBy === 'updatedDate') {
        sortOptions = { updatedAt: -1 };
      }
    }

    const totalApis = await Api.countDocuments(filterQuery);
    const apis = await Api.find(filterQuery)
      .populate('createdBy', 'name email')
      .populate('lastUpdatedBy', 'name email')
      .sort(sortOptions)
      .skip(skip)
      .limit(limit);

    // Fetch tags saved inside the active workspace for user filter dropdowns
    const workspaceTags = await ApiTag.find({ workspace: filterQuery.workspace }).select('name');

    return res.status(200).json({
      apis,
      tags: workspaceTags.map((t) => t.name),
      pagination: {
        total: totalApis,
        page,
        limit,
        pages: Math.ceil(totalApis / limit),
      },
    });
  } catch (error) {
    console.error('Get APIs Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching specifications' });
  }
};

// GET /api/apis/:id - Fetch details of single API Spec
export const getApiById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    })
      .populate('createdBy', 'name email')
      .populate('lastUpdatedBy', 'name email');

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    return res.status(200).json({ api: apiItem });
  } catch (error) {
    console.error('Get API Details Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching API details' });
  }
};

// POST /api/apis - Create and validate new API spec
export const createApi = async (req: AuthRequest, res: Response) => {
  const { name, description, version, status, specification, specificationType, tags, workspaceId } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    // Validate specification structure
    const valResult = validateOpenApiSpec(specification, specificationType);
    if (!valResult.isValid) {
      return res.status(400).json({
        message: 'Specification validation failed',
        validationError: valResult.error,
      });
    }

    // Create API document
    const newApi = await Api.create({
      name,
      description: description || '',
      version,
      status,
      specification,
      specificationType,
      tags: tags || [],
      workspace: new Types.ObjectId(workspaceId),
      organization: req.user.organization,
      createdBy: req.user._id,
      lastUpdatedBy: req.user._id,
      endpointsCount: valResult.endpointsCount,
    });

    // Upsert tags into workspace database
    if (tags && tags.length > 0) {
      for (const tag of tags) {
        const cleanTag = tag.trim();
        if (cleanTag) {
          await ApiTag.findOneAndUpdate(
            { name: cleanTag, workspace: new Types.ObjectId(workspaceId) },
            { name: cleanTag, workspace: new Types.ObjectId(workspaceId) },
            { upsert: true }
          );
        }
      }
    }

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'API_CREATED',
      details: `User '${req.user.name}' created API '${name}' (v${version}) with ${valResult.endpointsCount} endpoints.`,
    });

    return res.status(201).json({
      message: 'API specification created successfully',
      api: newApi,
    });
  } catch (error) {
    console.error('Create API Error:', error);
    return res.status(500).json({ message: 'Internal server error saving API specification' });
  }
};

// PUT /api/apis/:id - Update API spec and details
export const updateApi = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { name, description, version, status, specification, specificationType, tags } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    // Validate specification structure
    const valResult = validateOpenApiSpec(specification, specificationType);
    if (!valResult.isValid) {
      return res.status(400).json({
        message: 'Specification validation failed',
        validationError: valResult.error,
      });
    }

    // Update details
    apiItem.name = name;
    apiItem.description = description || '';
    apiItem.version = version;
    apiItem.status = status;
    apiItem.specification = specification;
    apiItem.specificationType = specificationType;
    apiItem.tags = tags || [];
    apiItem.lastUpdatedBy = req.user._id;
    apiItem.endpointsCount = valResult.endpointsCount;

    await apiItem.save();

    // Upsert tags
    if (tags && tags.length > 0) {
      for (const tag of tags) {
        const cleanTag = tag.trim();
        if (cleanTag) {
          await ApiTag.findOneAndUpdate(
            { name: cleanTag, workspace: apiItem.workspace },
            { name: cleanTag, workspace: apiItem.workspace },
            { upsert: true }
          );
        }
      }
    }

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'API_UPDATED',
      details: `User '${req.user.name}' updated API '${name}' (v${version}) with ${valResult.endpointsCount} endpoints.`,
    });

    return res.status(200).json({
      message: 'API specification updated successfully',
      api: apiItem,
    });
  } catch (error) {
    console.error('Update API Error:', error);
    return res.status(500).json({ message: 'Internal server error updating API specification' });
  }
};

// POST /api/apis/:id/duplicate - Clone metadata and specs to new Draft copy
export const duplicateApi = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const sourceApi = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!sourceApi) {
      return res.status(404).json({ message: 'Source API specification not found' });
    }

    const duplicatedApi = await Api.create({
      name: `${sourceApi.name} Copy`,
      description: sourceApi.description,
      version: sourceApi.version,
      status: 'Draft', // Set duplicated card to draft status
      specification: sourceApi.specification,
      specificationType: sourceApi.specificationType,
      tags: sourceApi.tags,
      workspace: sourceApi.workspace,
      organization: sourceApi.organization,
      createdBy: req.user._id,
      lastUpdatedBy: req.user._id,
      endpointsCount: sourceApi.endpointsCount,
    });

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'API_DUPLICATED',
      details: `User '${req.user.name}' duplicated API '${sourceApi.name}' as '${duplicatedApi.name}'.`,
    });

    return res.status(201).json({
      message: 'API specification duplicated successfully',
      api: duplicatedApi,
    });
  } catch (error) {
    console.error('Duplicate API Error:', error);
    return res.status(500).json({ message: 'Internal server error duplicating API specification' });
  }
};

// DELETE /api/apis/:id - Delete spec card
export const deleteApi = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    await Api.deleteOne({ _id: apiItem._id });

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'API_DELETED',
      details: `Admin '${req.user.name}' deleted API '${apiItem.name}' (v${apiItem.version}).`,
    });

    return res.status(200).json({ message: 'API specification deleted successfully' });
  } catch (error) {
    console.error('Delete API Error:', error);
    return res.status(500).json({ message: 'Internal server error deleting API specification' });
  }
};

// POST /api/apis/:id/versions - Create a new immutable version and set it active
export const createApiVersion = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { version, changelog, specification, specificationType } = req.body;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    if (!version || !specification || !specificationType) {
      return res.status(400).json({ message: 'Version, specification content, and type are required' });
    }

    // Validate specification structure
    const valResult = validateOpenApiSpec(specification, specificationType);
    if (!valResult.isValid) {
      return res.status(400).json({
        message: 'OpenAPI specification validation failed',
        errors: valResult.error ? [valResult.error] : ['Invalid OpenAPI structure'],
      });
    }

    // Create new ApiVersion history document
    const newVersion = await ApiVersion.create({
      api: apiItem._id,
      version: version.trim(),
      changelog: changelog?.trim() || `Saved version ${version.trim()}`,
      specification,
      specificationType,
      endpointsCount: valResult.endpointsCount,
      createdBy: req.user._id,
    });

    // Update active API record
    apiItem.specification = specification;
    apiItem.specificationType = specificationType;
    apiItem.version = version.trim();
    apiItem.endpointsCount = valResult.endpointsCount;
    apiItem.lastUpdatedBy = req.user._id;
    await apiItem.save();

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'API_VERSION_CREATED',
      details: `User '${req.user.name}' saved new version 'v${version.trim()}' for API '${apiItem.name}'.`,
    });

    return res.status(201).json({
      message: 'New version created successfully',
      version: newVersion,
      api: apiItem,
    });
  } catch (error) {
    console.error('Create Version Error:', error);
    return res.status(500).json({ message: 'Internal server error saving version' });
  }
};

// GET /api/apis/:id/versions - Get list of saved versions for an API
export const getApiVersions = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    const versions = await ApiVersion.find({ api: id })
      .populate('createdBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({ versions });
  } catch (error) {
    console.error('Get Versions Error:', error);
    return res.status(500).json({ message: 'Internal server error fetching versions' });
  }
};

// POST /api/apis/:id/versions/:versionId/rollback - Admin-only rollback to a historic version
export const rollbackApiVersion = async (req: AuthRequest, res: Response) => {
  const { id, versionId } = req.params;

  try {
    if (!req.user) return res.status(401).json({ message: 'Unauthorized' });

    if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only Workspace Administrators can perform a version rollback' });
    }

    const apiItem = await Api.findOne({
      _id: id,
      organization: req.user.organization,
    });

    if (!apiItem) {
      return res.status(404).json({ message: 'API specification not found' });
    }

    const targetVersion = await ApiVersion.findOne({
      _id: versionId,
      api: apiItem._id,
    });

    if (!targetVersion) {
      return res.status(404).json({ message: 'Target version history record not found' });
    }

    // Reinstate target version specification on active API
    apiItem.specification = targetVersion.specification;
    apiItem.specificationType = targetVersion.specificationType;
    apiItem.version = targetVersion.version;
    apiItem.endpointsCount = targetVersion.endpointsCount;
    apiItem.lastUpdatedBy = req.user._id;
    await apiItem.save();

    // Log Activity
    await ActivityLog.create({
      user: req.user._id,
      action: 'VERSION_ROLLBACK',
      details: `Admin '${req.user.name}' rolled back API '${apiItem.name}' to version 'v${targetVersion.version}'.`,
    });

    return res.status(200).json({
      message: `Successfully rolled back to version v${targetVersion.version}`,
      api: apiItem,
    });
  } catch (error) {
    console.error('Rollback Version Error:', error);
    return res.status(500).json({ message: 'Internal server error rolling back version' });
  }
};


