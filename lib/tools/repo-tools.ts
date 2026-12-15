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

  prepareReleaseTag: tool({
    description:
      '当仓库巡检通过、准备执行正式发版（打 Git Tag 与发布版本）时调用。此工具会挂起并向开发者展示人工审批卡片，等待确认后才输出最终发布指令。',
    inputSchema: z.object({
      version: z
        .string()
        .describe('建议发布的语义化版本号，例如 v1.0.0 或 v0.2.0'),
      targetBranch: z
        .string()
        .default('main')
        .describe('计划打 Tag 的目标分支'),
      releaseNotes: z
        .string()
        .describe('根据近期提交记录总结的本次发版变更摘要'),
      riskLevel: z
        .enum(['low', 'medium', 'high'])
        .describe('基于当前仓库巡检结果评估的综合发版风险等级'),
    }),
    // 注意：此处故意省略 execute，触发 Human-in-the-Loop 前端人工拦截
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