#!/usr/bin/env node

/**
 * Simple Test Runner for Machine Tags Plugin
 * 
 * Run this script to generate test files in your Obsidian vault
 */

const path = require('path');
const TestSuiteGenerator = require('./generate-test-suite.js');

// Get the vault path - default to current directory's test folder
const vaultPath = process.argv[2] || path.join(__dirname, '..', '..', '..', 'machine-tags-tests');

console.log('🧪 Machine Tags Plugin Test Runner');
console.log('==================================\n');

console.log(`Target directory: ${vaultPath}`);
console.log(`This will create test files for validating machine tag functionality.\n`);

// Generate the test suite
const generator = new TestSuiteGenerator(vaultPath);
const report = generator.generate();

console.log('📋 Quick Test Checklist:');
console.log('========================');
console.log('1. Open Obsidian and navigate to the test files');
console.log('2. Enable "Machine Tags" plugin if not already enabled');
console.log('3. Go to Settings > Machine Tags > Enable vault indexing');
console.log('4. Run "Rebuild machine tag index" command');
console.log('5. Test these commands on the generated files:');
console.log('   • "Insert machine tag" (in edit mode)');
console.log('   • "Validate machine tags in current note"');
console.log('   • "List all machine tags in current note"');
console.log('   • "Search vault by machine tags"');
console.log('\n6. Try these search patterns:');
console.log('   • event:type=conference');
console.log('   • *:creator="Terry Pratchett"');
console.log('   • music:*="The Beatles"');
console.log('   • geo:');
console.log('   • dc:subject=*');

console.log('\n📖 See TEST_SUITE_REPORT.md for detailed test instructions');
console.log('\n✨ Happy testing!');
