import { Injectable } from '@nestjs/common';
import { Language } from '../../generated/prisma/client';
import Docker from 'dockerode';
import * as fs from 'fs/promises';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

interface ExecutionResult {
  success: boolean;
  output?: string;
  error?: string;
  runtime?: number;
  memory?: number;
}

@Injectable()
export class ExecutionService {
  private docker: Docker;
  private readonly tempDir = '/tmp/code-execution';

  constructor() {
    this.docker = new Docker();
    this.ensureTempDir();
  }

  private async ensureTempDir() {
    try {
      await fs.mkdir(this.tempDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create temp directory:', error);
    }
  }

  async executeCode(
    code: string,
    language: Language,
    input: any,
    timeLimit = 2000,
    memoryLimit = 256,
  ): Promise<ExecutionResult> {
    const startTime = Date.now();
    const executionId = uuidv4();
    const workDir = path.join(this.tempDir, executionId);

    try {
      await fs.mkdir(workDir, { recursive: true });

      const result = await this.runInDocker(code, language, input, workDir, timeLimit, memoryLimit);

      const runtime = Date.now() - startTime;

      return {
        ...result,
        runtime,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Execution failed',
      };
    } finally {
      // Cleanup
      try {
        await fs.rm(workDir, { recursive: true, force: true });
      } catch (error) {
        console.error('Cleanup failed:', error);
      }
    }
  }

  private async runInDocker(
    code: string,
    language: Language,
    input: any,
    workDir: string,
    timeLimit: number,
    memoryLimit: number,
  ): Promise<ExecutionResult> {
    const config = this.getLanguageConfig(language);
    
    // Write code file
    const codeFile = path.join(workDir, config.filename);
    await fs.writeFile(codeFile, code);

    // Write input file
    const inputFile = path.join(workDir, 'input.json');
    await fs.writeFile(inputFile, JSON.stringify(input));

    // Create wrapper script
    const wrapperScript = this.createWrapperScript(language, config.filename);
    const wrapperFile = path.join(workDir, 'wrapper.sh');
    await fs.writeFile(wrapperFile, wrapperScript);
    await fs.chmod(wrapperFile, 0o755);

    try {
      const container = await this.docker.createContainer({
        Image: config.image,
        Cmd: ['/bin/sh', '/workspace/wrapper.sh'],
        WorkingDir: '/workspace',
        HostConfig: {
          Binds: [`${workDir}:/workspace`],
          Memory: memoryLimit * 1024 * 1024,
          NanoCpus: 1000000000, // 1 CPU
          NetworkMode: 'none',
          ReadonlyRootfs: false,
          AutoRemove: true,
        },
        Tty: false,
      });

      await container.start();

      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('Time limit exceeded')), timeLimit);
      });

      const execPromise = new Promise<ExecutionResult>(async (resolve) => {
        const stream = await container.logs({
          stdout: true,
          stderr: true,
          follow: true,
        });

        let output = '';
        let error = '';

        stream.on('data', (chunk) => {
          const str = chunk.toString();
          // Docker multiplexed stream format
          if (chunk[0] === 1) {
            output += str.substring(8);
          } else if (chunk[0] === 2) {
            error += str.substring(8);
          }
        });

        stream.on('end', async () => {
          const inspect = await container.inspect();
          const exitCode = inspect.State.ExitCode;

          resolve({
            success: exitCode === 0,
            output: output.trim(),
            error: error.trim() || undefined,
          });
        });
      });

      const result = await Promise.race([execPromise, timeoutPromise]);

      try {
        await container.stop();
      } catch (e) {
        // Container might already be stopped
      }

      return result;
    } catch (error) {
      if (error.message === 'Time limit exceeded') {
        return {
          success: false,
          error: 'Time Limit Exceeded',
        };
      }
      throw error;
    }
  }

  private getLanguageConfig(language: Language) {
    const configs = {
      [Language.PYTHON]: {
        image: 'python:3.11-slim',
        filename: 'solution.py',
      },
      [Language.JAVASCRIPT]: {
        image: 'node:18-slim',
        filename: 'solution.js',
      },
      [Language.TYPESCRIPT]: {
        image: 'node:18-slim',
        filename: 'solution.ts',
      },
      [Language.JAVA]: {
        image: 'openjdk:17-slim',
        filename: 'Solution.java',
      },
      [Language.CPP]: {
        image: 'gcc:11',
        filename: 'solution.cpp',
      },
    };

    return configs[language];
  }

  private createWrapperScript(language: Language, filename: string): string {
    const scripts = {
      [Language.PYTHON]: `#!/bin/sh
python3 /workspace/${filename} < /workspace/input.json
`,
      [Language.JAVASCRIPT]: `#!/bin/sh
node /workspace/${filename} < /workspace/input.json
`,
      [Language.TYPESCRIPT]: `#!/bin/sh
npm install -g typescript ts-node 2>/dev/null
ts-node /workspace/${filename} < /workspace/input.json
`,
      [Language.JAVA]: `#!/bin/sh
cd /workspace
javac ${filename}
java Solution < /workspace/input.json
`,
      [Language.CPP]: `#!/bin/sh
cd /workspace
g++ -o solution ${filename}
./solution < /workspace/input.json
`,
    };

    return scripts[language];
  }
}