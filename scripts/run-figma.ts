import { MCPClientManager } from '../.claude/skills/vc-mcp-management/scripts/mcp-client.ts';
import * as process from 'process';

async function run() {
  const toolName = process.argv[2];
  if (!toolName) {
    console.error('Usage: npx tsx scripts/run-figma.ts <toolName> [jsonArgs]');
    process.exit(1);
  }

  const argsString = process.argv[3] || '{}';
  let args = {};
  try {
    if (argsString.endsWith('.json')) {
      const fs = await import('fs/promises');
      const fileContent = await fs.readFile(argsString, 'utf-8');
      args = JSON.parse(fileContent);
    } else {
      args = JSON.parse(argsString);
    }
  } catch (e) {
    console.error('Failed to parse JSON arguments:', e.message);
    process.exit(1);
  }

  const manager = new MCPClientManager();
  await manager.loadConfig('.claude/.mcp.json');
  await manager.connectAll();
  
  try {
    console.log(`Calling figma-mcp-go / ${toolName} with args:`, JSON.stringify(args, null, 2));
    const result = await manager.callTool('figma-mcp-go', toolName, args);
    console.log('SUCCESS_RESULT:');
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error('ERROR_RESULT:', err);
  } finally {
    await manager.cleanup();
  }
}

run();
