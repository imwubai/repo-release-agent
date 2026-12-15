import { tool } from 'ai';
import { z } from 'zod';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import fs from 'node:fs/promises';
import path from 'node:path';

const execFileAsync = promisify(execFile);

async function runGit(args: string[], cwd: string) {
  const { stdout } = await execFileAsync('git', args, { cwd });
  return stdout.trim();
}

export const repoTools = {
  checkGitStatus: tool({
    description:
      '检查指定本地 Git 仓库的当前分支、未提交变更文件以及最近 5 条提交记录，用于评估发版前的代码库洁净度。',
    inputSchema: z.object({
      repoPath: z
        .string()
        .default('.')
        .describe('本地仓库目录路径，默认为当前项目根目录 "."'),
    }),
    execute: async ({ repoPath }) => {
      const targetDir = path.resolve(process.cwd(), repoPath);

      const [branch, statusRaw, logRaw] = await Promise.all([
        runGit(['branch', '--show-current'], targetDir),
        runGit(['status', '--short'], targetDir),
        runGit(['log', '-n', '5', '--oneline'], targetDir),
      ]);

      const uncommittedFiles = statusRaw
        ? statusRaw.split('\n').map((line) => line.trim())
        : [];
      const recentCommits = logRaw ? logRaw.split('\n') : [];

      return {
        repoPath: targetDir,
        branch: branch || 'HEAD (detached)',
        isClean: uncommittedFiles.length === 0,
        uncommittedCount: uncommittedFiles.length,
        uncommittedFiles: uncommittedFiles.slice(0, 15),
        recentCommits,
      };
    },
  }),

  inspectPackageJson: tool({
    description:
      '读取指定本地仓库的 package.json 和包管理器锁文件信息，检查版本号、构建脚本及潜在发版配置风险。',
    inputSchema: z.object({
      repoPath: z
        .string()
        .default('.')
        .describe('本地仓库目录路径，默认为当前项目根目录 "."'),
    }),
    execute: async ({ repoPath }) => {
      const targetDir = path.resolve(process.cwd(), repoPath);
      const pkgPath = path.join(targetDir, 'package.json');

      const raw = await fs.readFile(pkgPath, 'utf-8');
      const pkg = JSON.parse(raw);

      const lockFiles = ['pnpm-lock.yaml', 'package-lock.json', 'yarn.lock'];
      const detectedLocks: string[] = [];
      for (const file of lockFiles) {
        try {
          await fs.access(path.join(targetDir, file));
          detectedLocks.push(file);
        } catch {
          // 忽略不存在的锁文件
        }
      }

      const risks: string[] = [];
      if (!pkg.scripts?.build) risks.push('缺少 build 构建脚本');
      if (!pkg.scripts?.lint && !pkg.scripts?.test) {
        risks.push('未配置 lint 或 test 质量校验脚本');
      }
      if (detectedLocks.length > 1) {
        risks.push(`存在多个锁文件 (${detectedLocks.join(', ')})，可能导致依赖不一致`);
      }

      return {
        name: pkg.name || 'unnamed-package',
        version: pkg.version || '0.0.0',
        private: Boolean(pkg.private),
        nodeVersion: process.version,
        lockFiles: detectedLocks,
        scripts: Object.keys(pkg.scripts || {}),
        dependenciesCount: Object.keys(pkg.dependencies || {}).length,
        devDependenciesCount: Object.keys(pkg.devDependencies || {}).length,
        risks,
      };
    },
  }),
};