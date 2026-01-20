// services/scheduler/worker.ts

import { cronManager } from './cron-manager';

async function main() {
  console.log('='.repeat(50));
  console.log('AI News Hub - Background Worker');
  console.log('='.repeat(50));
  console.log(`Started at: ${new Date().toISOString()}`);
  console.log('');

  // Handle shutdown gracefully
  process.on('SIGINT', () => {
    console.log('\n[Worker] Received SIGINT, shutting down...');
    cronManager.stopAll();
    process.exit(0);
  });

  process.on('SIGTERM', () => {
    console.log('\n[Worker] Received SIGTERM, shutting down...');
    cronManager.stopAll();
    process.exit(0);
  });

  // Start all cron jobs
  await cronManager.startAll();

  console.log('');
  console.log('[Worker] All jobs scheduled. Worker is running...');
  console.log('[Worker] Press Ctrl+C to stop');
  
  // Keep the process alive
  setInterval(() => {
    // Heartbeat - could be used for health checks
  }, 60000);
}

main().catch((error) => {
  console.error('[Worker] Fatal error:', error);
  process.exit(1);
});
