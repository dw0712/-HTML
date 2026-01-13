import axios, { AxiosInstance } from 'axios';
import {
  CreateTaskRequest,
  CreateTaskResponse,
  CreateTaskInput,
  TaskInfoResponse,
  TaskResult,
  TaskState,
} from '../types';

// API configuration
const API_BASE_URL = 'https://api.kie.ai/api/v1/jobs';
const MODEL_NAME = 'nano-banana-pro';

export class NanoBananaService {
  private client: AxiosInstance;
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.NANO_BANANA_API_KEY || '';

    if (!this.apiKey || this.apiKey === 'your_api_key_here') {
      throw new Error(
        'NANO_BANANA_API_KEY is not configured. Please set it in your .env file.'
      );
    }

    this.client = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Create a new image generation task
   * @param input - The generation parameters
   * @param callBackUrl - Optional callback URL for task completion notification
   * @returns Task ID for tracking the generation
   */
  async createTask(
    input: CreateTaskInput,
    callBackUrl?: string
  ): Promise<string> {
    try {
      const request: CreateTaskRequest = {
        model: MODEL_NAME,
        input: {
          prompt: input.prompt,
          aspect_ratio: input.aspect_ratio || '3:4', // Portrait for A4 poster
          resolution: input.resolution || '2K',
          output_format: input.output_format || 'png',
          image_input: input.image_input || [],
        },
        callBackUrl,
      };

      const response = await this.client.post<CreateTaskResponse>(
        '/createTask',
        request
      );

      if (response.data.code !== 200) {
        throw new Error(
          `Failed to create task: ${response.data.msg}`
        );
      }

      return response.data.data.taskId;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const message = error.response?.data?.msg || error.message;

        switch (status) {
          case 401:
            throw new Error('Authentication failed. Please check your API key.');
          case 402:
            throw new Error('Insufficient account balance.');
          case 422:
            throw new Error(`Parameter validation failed: ${message}`);
          case 429:
            throw new Error('Request rate limit exceeded. Please try again later.');
          default:
            throw new Error(`API error (${status}): ${message}`);
        }
      }
      throw error;
    }
  }

  /**
   * Query task status and results
   * @param taskId - The task ID to query
   * @returns Task information including status and results
   */
  async getTaskInfo(taskId: string): Promise<TaskInfoResponse> {
    try {
      const response = await this.client.get<TaskInfoResponse>('/recordInfo', {
        params: { taskId },
      });

      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw new Error(
          `Failed to get task info: ${error.response?.data?.msg || error.message}`
        );
      }
      throw error;
    }
  }

  /**
   * Poll task status until completion or timeout
   * @param taskId - The task ID to poll
   * @param options - Polling options
   * @returns Final task result
   */
  async waitForCompletion(
    taskId: string,
    options: {
      interval?: number; // Polling interval in milliseconds (default: 3000)
      timeout?: number; // Timeout in milliseconds (default: 300000 = 5 minutes)
    } = {}
  ): Promise<TaskResult> {
    const { interval = 3000, timeout = 300000 } = options;
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const response = await this.getTaskInfo(taskId);
      const { state, resultJson, failCode, failMsg } = response.data;

      if (state === 'success') {
        let resultUrls: string[] = [];
        if (resultJson) {
          try {
            const parsed = JSON.parse(resultJson);
            resultUrls = parsed.resultUrls || [];
          } catch (e) {
            console.error('Failed to parse resultJson:', e);
          }
        }
        return {
          state: 'success',
          resultUrls,
        };
      }

      if (state === 'fail') {
        return {
          state: 'fail',
          failCode: failCode || undefined,
          failMsg: failMsg || undefined,
        };
      }

      // Still waiting, continue polling
      await new Promise(resolve => setTimeout(resolve, interval));
    }

    throw new Error(`Task timeout after ${timeout}ms`);
  }

  /**
   * Generate an image with automatic polling
   * @param input - Generation parameters
   * @param options - Options for polling
   * @returns Final task result with image URLs
   */
  async generateImage(
    input: CreateTaskInput,
    options?: {
      interval?: number;
      timeout?: number;
      callBackUrl?: string;
    }
  ): Promise<TaskResult> {
    const taskId = await this.createTask(input, options?.callBackUrl);
    return this.waitForCompletion(taskId, {
      interval: options?.interval,
      timeout: options?.timeout,
    });
  }
}
