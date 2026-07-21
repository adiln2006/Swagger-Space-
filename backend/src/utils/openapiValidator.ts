import yaml from 'js-yaml';

export interface ValidationResult {
  isValid: boolean;
  error?: string;
  endpointsCount: number;
  parsedSpec?: any;
}

const HTTP_METHODS = ['get', 'post', 'put', 'delete', 'options', 'head', 'patch', 'trace'];

export const validateOpenApiSpec = (specContent: string, specType: 'yaml' | 'json'): ValidationResult => {
  if (!specContent || !specContent.trim()) {
    return { isValid: false, error: 'Specification content is empty', endpointsCount: 0 };
  }

  let parsed: any;

  // 1. Parsing Syntax Validation
  try {
    if (specType === 'json') {
      parsed = JSON.parse(specContent);
    } else {
      parsed = yaml.load(specContent);
    }
  } catch (error: any) {
    return {
      isValid: false,
      error: `Syntax Error: ${(error as Error).message}`,
      endpointsCount: 0,
    };
  }

  // 2. Structure Validation
  if (typeof parsed !== 'object' || parsed === null) {
    return {
      isValid: false,
      error: 'Invalid structure: Root document must be a key-value object',
      endpointsCount: 0,
    };
  }

  const version = parsed.openapi || parsed.swagger;
  if (!version) {
    return {
      isValid: false,
      error: 'Invalid OpenAPI Structure: Missing version string. Specify "openapi" or "swagger" at the root level.',
      endpointsCount: 0,
    };
  }

  if (!parsed.info || typeof parsed.info !== 'object') {
    return {
      isValid: false,
      error: 'Invalid OpenAPI Structure: "info" block is required at the root level',
      endpointsCount: 0,
    };
  }

  if (!parsed.info.title || typeof parsed.info.title !== 'string' || !parsed.info.title.trim()) {
    return {
      isValid: false,
      error: 'Invalid OpenAPI Structure: "info.title" is required and must be a non-empty string',
      endpointsCount: 0,
    };
  }

  if (!parsed.info.version || typeof parsed.info.version !== 'string' || !parsed.info.version.trim()) {
    return {
      isValid: false,
      error: 'Invalid OpenAPI Structure: "info.version" is required and must be a non-empty string',
      endpointsCount: 0,
    };
  }

  if (!parsed.paths || typeof parsed.paths !== 'object') {
    return {
      isValid: false,
      error: 'Invalid OpenAPI Structure: "paths" mapping object is required at the root level',
      endpointsCount: 0,
    };
  }

  // 3. Compute total HTTP endpoints/operations count
  let count = 0;
  try {
    for (const pathKey in parsed.paths) {
      if (Object.prototype.hasOwnProperty.call(parsed.paths, pathKey)) {
        const pathObj = parsed.paths[pathKey];
        if (pathObj && typeof pathObj === 'object') {
          for (const key in pathObj) {
            if (Object.prototype.hasOwnProperty.call(pathObj, key)) {
              if (HTTP_METHODS.includes(key.toLowerCase())) {
                count++;
              }
            }
          }
        }
      }
    }
  } catch (err) {
    console.error('Error counting endpoints:', err);
  }

  return {
    isValid: true,
    endpointsCount: count,
    parsedSpec: parsed,
  };
};
