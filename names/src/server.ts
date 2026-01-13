import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import path from 'path';
import generateRouter from './routes/generate';

// Load environment variables from project root
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api', generateRouter);

// Health check endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', message: 'Server is running' });
});

// Serve index.html for root route
app.get('/', (_req: Request, res: Response) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  Children's Literacy Poster Generator                      ║
║                                                            ║
║  Server running at: http://localhost:${PORT}               ║
║                                                            ║
║  API Endpoints:                                            ║
║    POST /api/generate    - Generate a poster               ║
║    POST /api/preview     - Preview the prompt              ║
║    GET  /api/scenarios   - Get all scenarios               ║
║    GET  /api/health      - Health check                    ║
╚════════════════════════════════════════════════════════════╝
  `);
});

// Error handling middleware
app.use((err: Error, _req: Request, res: Response, _next: Function) => {
  console.error('Server error:', err);
  res.status(500).json({
    success: false,
    message: err.message || 'Internal server error',
  });
});
