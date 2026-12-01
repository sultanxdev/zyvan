#!/usr/bin/env node
import { runCli } from './index';

runCli(process.argv.slice(2))
  .then((code) => {
    process.exit(code);
  })
  .catch((err) => {
    console.error('Fatal Zyvan CLI error:', err);
    process.exit(1);
  });
