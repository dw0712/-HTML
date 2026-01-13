import { Router, Request, Response } from 'express';
import { GenerateRequest, GenerateResponse } from '../types';
import { generatePrompt } from '../services/promptService';
import { NanoBananaService } from '../services/nanoBananaService';

const router = Router();

/**
 * POST /api/generate
 * Generate a children's literacy poster
 *
 * Request body:
 * {
 *   "scenario": string,  // e.g., "超市", "医院", "公园"
 *   "title": string      // e.g., "走进超市", "快乐医院"
 * }
 *
 * Response:
 * {
 *   "success": boolean,
 *   "message": string,
 *   "taskId"?: string,
 *   "imageUrl"?: string,
 *   "prompt"?: string,
 *   "vocabulary"?: VocabularyCategory
 * }
 */
router.post(
  '/generate',
  async (req: Request<{}, {}, GenerateRequest>, res: Response<GenerateResponse>) => {
    const { scenario, title } = req.body;

    // Validate input
    if (!scenario || !title) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: scenario and title are required.',
      });
    }

    try {
      // Step 1: Generate the prompt with vocabulary
      const { prompt, vocabulary } = generatePrompt({ scenario, title });

      // Step 2: Call Nano Banana Pro API to generate the image
      const service = new NanoBananaService();
      const result = await service.generateImage({
        prompt,
        aspect_ratio: '3:4', // Portrait for A4 poster
        resolution: '2K',
        output_format: 'png',
      });

      if (result.state === 'fail') {
        return res.status(500).json({
          success: false,
          message: `Image generation failed: ${result.failMsg || 'Unknown error'}`,
        });
      }

      // Step 3: Return the result
      return res.json({
        success: true,
        message: 'Poster generated successfully!',
        taskId: result.resultUrls?.[0] || '', // Using URL as taskId for simplicity
        imageUrl: result.resultUrls?.[0],
        prompt,
        vocabulary,
      });
    } catch (error) {
      console.error('Error generating poster:', error);

      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : 'An unknown error occurred',
      });
    }
  }
);

/**
 * GET /api/scenarios
 * Get all available scenarios
 */
router.get('/scenarios', (_req: Request, res: Response) => {
  const { getAllScenarios } = require('../services/vocabularyService');
  const scenarios = getAllScenarios();

  res.json({
    success: true,
    scenarios,
  });
});

/**
 * POST /api/preview
 * Preview the generated prompt without creating an image
 *
 * Request body:
 * {
 *   "scenario": string,
 *   "title": string
 * }
 *
 * Response:
 * {
 *   "success": boolean,
 *   "prompt"?: string,
 *   "vocabulary"?: VocabularyCategory
 * }
 */
router.post(
  '/preview',
  async (req: Request<{}, {}, GenerateRequest>, res: Response) => {
    const { scenario, title } = req.body;

    if (!scenario || !title) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: scenario and title are required.',
      });
    }

    try {
      const { prompt, vocabulary } = generatePrompt({ scenario, title });

      return res.json({
        success: true,
        prompt,
        vocabulary,
      });
    } catch (error) {
      console.error('Error generating preview:', error);

      return res.status(500).json({
        success: false,
        message:
          error instanceof Error ? error.message : 'An unknown error occurred',
      });
    }
  }
);

export default router;
