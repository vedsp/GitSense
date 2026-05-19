#!/usr/bin/env node

const { Command } = require('commander');
const chalk = require('chalk');
const program = new Command();

program
  .name('CodeTrail')
  .description('Git repository analysis CLI')
  .version('1.0.0');

program
  .command('analyze')
  .description('Analyze a git repository')
  .argument('<path>', 'path to the git repository')
  .action((path) => {
    console.log(chalk.blue(`Analyzing repository at: ${path}`));
    // CLI logic here
  });

program.parse();
